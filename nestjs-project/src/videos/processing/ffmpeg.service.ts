import { Injectable } from '@nestjs/common';
import { spawn } from 'child_process';

export interface VideoMetadata {
  durationSeconds: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string | null;
}

export class InvalidVideoError extends Error {}

class ProcessExitError extends Error {}

interface ProbeOutput {
  format?: { duration?: string };
  streams?: {
    codec_type: string;
    codec_name: string;
    width?: number;
    height?: number;
    disposition?: { attached_pic?: number };
  }[];
}

// Uploaded files are untrusted: some formats (playlists, for instance) can make
// ffmpeg read other files or fetch URLs.
const INPUT_RESTRICTIONS = [
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'mov,mp4,matroska,webm',
];
const STDERR_TAIL = 4000;

@Injectable()
export class FfmpegService {
  /** Throws `InvalidVideoError` when the file is not a readable video. */
  async probe(inputPath: string): Promise<VideoMetadata> {
    let output: string;
    try {
      output = await run('ffprobe', [
        '-v',
        'error',
        ...INPUT_RESTRICTIONS,
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        inputPath,
      ]);
    } catch (error) {
      if (error instanceof ProcessExitError) {
        throw new InvalidVideoError(error.message);
      }
      throw error;
    }

    const { format, streams = [] } = JSON.parse(output) as ProbeOutput;
    const video = streams.find(
      (s) => s.codec_type === 'video' && !s.disposition?.attached_pic,
    );
    const audio = streams.find((s) => s.codec_type === 'audio');
    const durationSeconds = Number(format?.duration);

    if (!video?.width || !video.height || !(durationSeconds > 0)) {
      throw new InvalidVideoError('No playable video stream');
    }

    return {
      durationSeconds,
      width: video.width,
      height: video.height,
      videoCodec: video.codec_name,
      audioCodec: audio?.codec_name ?? null,
    };
  }

  /** Writes an MP4 with the index at the start, re-encoding only if needed. */
  async createPlayback(
    inputPath: string,
    outputPath: string,
    { remux }: { remux: boolean },
  ): Promise<void> {
    const codecs = remux
      ? ['-c', 'copy']
      : [
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '23',
          '-pix_fmt',
          'yuv420p',
          // H.264 with 4:2:0 needs even dimensions.
          '-vf',
          'scale=trunc(iw/2)*2:trunc(ih/2)*2',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
        ];

    await run('ffmpeg', [
      '-v',
      'error',
      '-y',
      ...INPUT_RESTRICTIONS,
      '-i',
      inputPath,
      '-map',
      '0:V:0',
      '-map',
      '0:a:0?',
      ...codecs,
      '-movflags',
      '+faststart',
      '-f',
      'mp4',
      outputPath,
    ]);
  }

  async createThumbnail(
    inputPath: string,
    outputPath: string,
    atSeconds: number,
  ): Promise<void> {
    await run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-ss',
      atSeconds.toFixed(3),
      ...INPUT_RESTRICTIONS,
      '-i',
      inputPath,
      '-map',
      '0:V:0',
      '-frames:v',
      '1',
      '-q:v',
      '3',
      outputPath,
    ]);
  }
}

/** Runs a binary without a shell and resolves with its standard output. */
function run(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString()).slice(-STDERR_TAIL);
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) return resolve(stdout);
      const message = `${command} failed: ${stderr.trim()}`;
      // A signal means the process was killed, not that the input is bad.
      reject(
        signal
          ? new Error(`${command} killed by ${signal}`)
          : new ProcessExitError(message),
      );
    });
  });
}
