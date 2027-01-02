export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

export const THUMBNAIL_ERROR = "Use a JPEG, PNG or WebP image of up to 2 MB.";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export const isAcceptedThumbnail = (file: File) =>
  ACCEPTED.includes(file.type) && file.size <= THUMBNAIL_MAX_BYTES;
