import { describe, expect, it } from "vitest";

import { formatDuration, qualityLabel, videoLink } from "@/lib/video/format";

describe("video formatting", () => {
  it.each([
    [0, "0:00"],
    [65, "1:05"],
    [3661, "1:01:01"],
  ])("formats %i seconds as %s", (seconds, label) => {
    expect(formatDuration(seconds)).toBe(label);
  });

  it.each([
    [3840, 2160, "4K"],
    [1920, 1080, "1080p HD"],
    [1080, 1920, "1080p HD"],
    [1280, 720, "720p HD"],
    [1278, 719, "719p"],
  ])("labels %ix%i as %s", (width, height, label) => {
    expect(qualityLabel(width, height)).toBe(label);
  });

  it("returns null while the metadata is unknown", () => {
    expect(formatDuration(null)).toBeNull();
    expect(qualityLabel(null, 1080)).toBeNull();
    expect(qualityLabel(1920, null)).toBeNull();
  });

  it("builds the link from the current origin", () => {
    expect(videoLink("http://localhost:3001", "abc")).toBe(
      "http://localhost:3001/v/abc"
    );
  });
});
