/** Keeps only a plain file name: no path and no control characters. */
export function sanitizeFilename(filename: string): string {
  return filename.replace(/[\p{Cc}/\\]/gu, '_');
}
