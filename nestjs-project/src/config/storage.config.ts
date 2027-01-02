import { registerAs } from '@nestjs/config';

export default registerAs('storage', () => ({
  endpoint: process.env.STORAGE_ENDPOINT || 'http://storage:8333',
  publicEndpoint:
    process.env.STORAGE_PUBLIC_ENDPOINT || 'http://localhost:8333',
  accessKey: process.env.STORAGE_ACCESS_KEY!,
  secretKey: process.env.STORAGE_SECRET_KEY!,
  bucket: process.env.STORAGE_BUCKET || 'streamtube',
  partSize: parseInt(process.env.STORAGE_PART_SIZE || '104857600', 10),
  playbackUrlExpirationSeconds: parseInt(
    process.env.STORAGE_PLAYBACK_URL_EXPIRATION_SECONDS || '21600',
    10,
  ),
  urlExpirationSeconds: parseInt(
    process.env.STORAGE_URL_EXPIRATION_SECONDS || '3600',
    10,
  ),
}));
