import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { randomBytes, randomUUID } from 'crypto';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import storageConfig from '../config/storage.config';
import { StorageModule } from './storage.module';
import { StorageService } from './storage.service';

const PART_SIZE = 5 * 1024 * 1024;

describe('StorageService (integration)', () => {
  let module: TestingModule;
  let storage: StorageService;
  let directory: string;
  const keys: string[] = [];

  const newKey = (): string => {
    const key = `storage-spec/${randomUUID()}`;
    keys.push(key);
    return key;
  };

  const uploadPart = async (url: string, body: Buffer): Promise<string> => {
    const response = await fetch(url, {
      method: 'PUT',
      body: new Uint8Array(body),
    });
    expect(response.status).toBe(200);
    return response.headers.get('etag')!;
  };

  const readUrl = async (url: string): Promise<Buffer> => {
    const response = await fetch(url);
    return Buffer.from(await response.arrayBuffer());
  };

  beforeAll(async () => {
    process.env.STORAGE_PART_SIZE = String(PART_SIZE);
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [storageConfig] }),
        StorageModule,
      ],
    }).compile();
    await module.init();
    storage = module.get(StorageService);
    directory = await mkdtemp(join(tmpdir(), 'storage-spec-'));
  });

  afterAll(async () => {
    await Promise.all(keys.map((key) => storage.deleteObject(key)));
    await rm(directory, { recursive: true, force: true });
    await module.close();
  });

  it('should assemble a file uploaded in 3 parts through presigned URLs', async () => {
    const key = newKey();
    const content = randomBytes(2 * PART_SIZE + 1024 * 1024);
    const uploadId = await storage.createMultipartUpload(key, 'video/mp4');

    const parts: { partNumber: number; etag: string }[] = [];
    for (let partNumber = 1; partNumber <= 3; partNumber++) {
      const url = await storage.getPartUploadUrl(key, uploadId, partNumber);
      const start = (partNumber - 1) * PART_SIZE;
      const etag = await uploadPart(
        url,
        content.subarray(start, start + PART_SIZE),
      );
      parts.push({ partNumber, etag });
    }

    const listed = await storage.listParts(key, uploadId);
    expect(listed.map((part) => part.size)).toEqual([
      PART_SIZE,
      PART_SIZE,
      1024 * 1024,
    ]);

    await storage.completeMultipartUpload(key, uploadId, parts);

    expect(await storage.getObjectSize(key)).toBe(content.length);
    const downloaded = await readUrl(await storage.getDownloadUrl(key));
    expect(downloaded.equals(content)).toBe(true);
  });

  it('should send a large local file in parts and download it back', async () => {
    const key = newKey();
    const content = randomBytes(PART_SIZE + 1024);
    const source = join(directory, 'source.bin');
    const target = join(directory, 'target.bin');
    await writeFile(source, content);

    await storage.uploadFile(key, source, 'video/mp4');
    await storage.downloadToFile(key, target);

    expect((await readFile(target)).equals(content)).toBe(true);
  });

  it('should answer a Range request with 206 and the requested slice', async () => {
    const key = newKey();
    const source = join(directory, 'range.txt');
    await writeFile(source, '0123456789');
    await storage.uploadFile(key, source, 'text/plain');

    const response = await fetch(await storage.getDownloadUrl(key), {
      headers: { Range: 'bytes=2-5' },
    });

    expect(response.status).toBe(206);
    expect(await response.text()).toBe('2345');
  });

  it('should serve the file as an attachment when a file name is given', async () => {
    const key = newKey();
    const source = join(directory, 'named.txt');
    await writeFile(source, 'content');
    await storage.uploadFile(key, source, 'text/plain');

    const response = await fetch(
      await storage.getDownloadUrl(key, { filename: 'meu vídeo.mp4' }),
    );

    expect(response.headers.get('content-disposition')).toBe(
      `attachment; filename="meu v_deo.mp4"; filename*=UTF-8''meu%20v%C3%ADdeo.mp4`,
    );
  });

  it('should refuse an expired URL', async () => {
    const key = newKey();
    const source = join(directory, 'expired.txt');
    await writeFile(source, 'content');
    await storage.uploadFile(key, source, 'text/plain');
    const url = await storage.getDownloadUrl(key, { expiresInSeconds: 1 });

    await new Promise((resolve) => setTimeout(resolve, 2500));

    expect((await fetch(url)).status).toBe(403);
  });

  it('should not accept completion after an abort', async () => {
    const key = newKey();
    const uploadId = await storage.createMultipartUpload(key, 'video/mp4');
    const url = await storage.getPartUploadUrl(key, uploadId, 1);
    const etag = await uploadPart(url, randomBytes(1024));

    await storage.abortMultipartUpload(key, uploadId);

    await expect(
      storage.completeMultipartUpload(key, uploadId, [{ partNumber: 1, etag }]),
    ).rejects.toThrow();
    expect(await storage.getObjectSize(key)).toBeNull();
  });

  it('should expose the ETag header to browsers through CORS', async () => {
    const uploadId = await storage.createMultipartUpload(newKey(), 'video/mp4');
    const url = await storage.getPartUploadUrl(keys.at(-1)!, uploadId, 1);

    const response = await fetch(url, {
      method: 'PUT',
      headers: { Origin: 'http://localhost:3001' },
      body: 'part',
    });

    expect(response.headers.get('access-control-expose-headers')).toMatch(
      /etag/i,
    );
    await storage.abortMultipartUpload(keys.at(-1)!, uploadId);
  });

  it('should store a buffer with its content type', async () => {
    const key = newKey();

    await storage.putObject(key, Buffer.from('image bytes'), 'image/png');

    const response = await fetch(await storage.getDownloadUrl(key));
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(await response.text()).toBe('image bytes');
  });
});
