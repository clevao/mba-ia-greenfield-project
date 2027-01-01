import { describe, expect, it } from "vitest";

import { MAX_SIZE_BYTES, validateFile } from "@/lib/upload/validate-file";

describe("validateFile", () => {
  it.each([
    ["a.mp4", "video/mp4"],
    ["a.MOV", "video/quicktime"],
    ["a.mkv", "video/x-matroska"],
    ["a.b.webm", "video/webm"],
  ])("accepts %s as %s", (name, contentType) => {
    expect(validateFile({ name, size: 1 })).toEqual({ ok: true, contentType });
  });

  it.each([
    ["notes.txt", 10, "UNSUPPORTED_VIDEO_FORMAT"],
    ["mp4", 10, "UNSUPPORTED_VIDEO_FORMAT"],
    ["a.constructor", 10, "UNSUPPORTED_VIDEO_FORMAT"],
    [`${"a".repeat(252)}.mp4`, 10, "FILENAME_TOO_LONG"],
    ["empty.mp4", 0, "EMPTY_FILE"],
    ["huge.mp4", MAX_SIZE_BYTES + 1, "VIDEO_TOO_LARGE"],
  ])("rejects %s (%i bytes) with %s", (name, size, error) => {
    expect(validateFile({ name, size })).toEqual({ ok: false, error });
  });

  it("accepts exactly 10 GiB", () => {
    expect(validateFile({ name: "a.mp4", size: 10 * 1024 ** 3 }).ok).toBe(true);
  });
});
