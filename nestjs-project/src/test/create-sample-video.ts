import { execFile } from 'child_process';
import { promisify } from 'util';

const CODECS = {
  mp4: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'],
  webm: ['-c:v', 'libvpx', '-c:a', 'libvorbis'],
};

/** Generates a 2 second 320x240 video with a tone. */
export async function createSampleVideo(
  outputPath: string,
  format: keyof typeof CODECS,
): Promise<void> {
  await promisify(execFile)('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    'testsrc=size=320x240:rate=25:duration=2',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:duration=2',
    ...CODECS[format],
    '-shortest',
    '-f',
    format,
    outputPath,
  ]);
}
