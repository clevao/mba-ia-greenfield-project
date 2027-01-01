export const VIDEO_PROCESSING_QUEUE = 'video-processing';
export const VIDEO_PROCESS_JOB = 'video.process';
export const VIDEO_PROCESS_ATTEMPTS = 3;

export const MAX_VIDEO_SIZE_BYTES = 10 * 1024 ** 3;
export const MAX_PART_URLS_PER_REQUEST = 100;

export const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.mkv', '.webm'];
export const VIDEO_CONTENT_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-matroska',
  'video/webm',
];

export interface VideoProcessJobData {
  videoId: string;
}

export const UPLOADS_CLEANUP_QUEUE = 'uploads-cleanup';
export const UPLOADS_CLEANUP_JOB = 'uploads.cleanup';
export const UPLOADS_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
export const ABANDONED_UPLOAD_AGE_MS = 24 * 60 * 60 * 1000;

export const MAX_THUMBNAIL_SIZE_BYTES = 2 * 1024 * 1024;
export const THUMBNAIL_CONTENT_TYPES = /^image\/(jpeg|png|webp)$/;
