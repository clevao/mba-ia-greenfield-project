export const MAX_SIZE_BYTES = 10 * 1024 ** 3;
const MAX_FILENAME_LENGTH = 255;

// The type comes from the extension: browsers may leave `File.type` empty.
const CONTENT_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  webm: "video/webm",
};

export type FileError =
  | "UNSUPPORTED_VIDEO_FORMAT"
  | "VIDEO_TOO_LARGE"
  | "EMPTY_FILE"
  | "FILENAME_TOO_LONG";

export type FileValidation =
  | { ok: true; contentType: string }
  | { ok: false; error: FileError };

export function validateFile(file: {
  name: string;
  size: number;
}): FileValidation {
  const dot = file.name.lastIndexOf(".");
  const extension = dot < 0 ? "" : file.name.slice(dot + 1).toLowerCase();

  if (!Object.hasOwn(CONTENT_TYPES, extension)) {
    return { ok: false, error: "UNSUPPORTED_VIDEO_FORMAT" };
  }
  if (file.name.length > MAX_FILENAME_LENGTH) {
    return { ok: false, error: "FILENAME_TOO_LONG" };
  }
  if (file.size < 1) {
    return { ok: false, error: "EMPTY_FILE" };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { ok: false, error: "VIDEO_TOO_LARGE" };
  }
  return { ok: true, contentType: CONTENT_TYPES[extension] };
}
