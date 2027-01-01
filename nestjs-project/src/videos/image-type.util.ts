export interface ImageType {
  extension: string;
  contentType: string;
}

/**
 * Reads the type from the signature of an image already known to be JPEG, PNG
 * or WebP; the type declared by the client is not trustworthy.
 */
export function imageType(image: Buffer): ImageType {
  if (image[0] === 0xff) return { extension: 'jpg', contentType: 'image/jpeg' };
  if (image[0] === 0x89) return { extension: 'png', contentType: 'image/png' };
  return { extension: 'webp', contentType: 'image/webp' };
}
