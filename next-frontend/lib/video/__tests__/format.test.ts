import { describe, expect, it } from "vitest";

import {
  formatDuration,
  formatTimeAgo,
  qualityLabel,
  videoLink,
} from "@/lib/video/format";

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

describe("formatTimeAgo", () => {
  const now = Date.parse("2027-01-31T12:00:00.000Z")

  it.each([
    ["2027-01-31T11:59:30.000Z", "just now"],
    ["2027-01-31T11:59:00.000Z", "1 minute ago"],
    ["2027-01-31T09:00:00.000Z", "3 hours ago"],
    ["2027-01-29T12:00:00.000Z", "2 days ago"],
    ["2027-01-17T12:00:00.000Z", "2 weeks ago"],
    ["2026-11-01T12:00:00.000Z", "3 months ago"],
    ["2025-01-01T12:00:00.000Z", "2 years ago"],
    ["2027-02-01T12:00:00.000Z", "just now"],
  ])("describes %s as %s", (date, expected) => {
    expect(formatTimeAgo(date, now)).toBe(expected)
  })
})
