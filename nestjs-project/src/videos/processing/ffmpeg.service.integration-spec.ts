import { mkdtemp, readFile, rm, stat, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { createSampleVideo } from '../../test/create-sample-video';
import { FfmpegService, InvalidVideoError } from './ffmpeg.service';

describe('FfmpegService (integration)', () => {
  const ffmpeg = new FfmpegService();
  let directory: string;
  let mp4: string;
  let webm: string;

  const path = (name: string) => join(directory, name);

  const indexComesFirst = async (file: string): Promise<boolean> => {
    const content = await readFile(file);
    return content.indexOf('moov') < content.indexOf('mdat');
  };

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'ffmpeg-spec-'));
    mp4 = path('sample.mp4');
    webm = path('sample.webm');
    await createSampleVideo(mp4, 'mp4');
    await createSampleVideo(webm, 'webm');
  });

  afterAll(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('should read duration, dimensions and codecs', async () => {
    const metadata = await ffmpeg.probe(mp4);

    expect(metadata).toMatchObject({
      width: 320,
      height: 240,
      videoCodec: 'h264',
      audioCodec: 'aac',
    });
    expect(metadata.durationSeconds).toBeCloseTo(2, 0);
  });

  it.each([
    ['not a video', 'just some text'],
    [
      'a playlist pointing elsewhere',
      '#EXTM3U\n#EXTINF:10,\nfile:///etc/passwd\n#EXT-X-ENDLIST\n',
    ],
  ])('should reject %s', async (_label, content) => {
    await writeFile(path('invalid'), content);

    await expect(ffmpeg.probe(path('invalid'))).rejects.toThrow(
      InvalidVideoError,
    );
  });

  it('should remux an MP4 with the index at the start', async () => {
    await ffmpeg.createPlayback(mp4, path('remux.mp4'), { remux: true });

    expect(await indexComesFirst(path('remux.mp4'))).toBe(true);
    expect(await ffmpeg.probe(path('remux.mp4'))).toMatchObject({
      videoCodec: 'h264',
      audioCodec: 'aac',
    });
  });

  it('should transcode a WebM into an H.264/AAC MP4', async () => {
    await ffmpeg.createPlayback(webm, path('transcoded.mp4'), {
      remux: false,
    });

    expect(await indexComesFirst(path('transcoded.mp4'))).toBe(true);
    expect(await ffmpeg.probe(path('transcoded.mp4'))).toMatchObject({
      videoCodec: 'h264',
      audioCodec: 'aac',
    });
  });

  it('should extract a JPEG frame', async () => {
    await ffmpeg.createThumbnail(mp4, path('thumbnail.jpg'), 0.2);

    expect((await stat(path('thumbnail.jpg'))).size).toBeGreaterThan(0);
    const header = (await readFile(path('thumbnail.jpg'))).subarray(0, 2);
    expect([...header]).toEqual([0xff, 0xd8]);
  });
});
