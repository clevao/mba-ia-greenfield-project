import { beforeEach, describe, expect, it, vi } from "vitest";

import { resumeStore, type ResumeRecord } from "@/lib/upload/resume-store";

const data = new Map<string, string>();
beforeEach(() => {
  data.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  });
});

const record: ResumeRecord = {
  publicId: "abc",
  fileName: "video.mp4",
  size: 3,
  lastModified: 7,
  partSize: 10,
  partCount: 1,
};
const file = (name = "video.mp4", lastModified = 7, body = "abc") =>
  new File([body], name, { lastModified });

describe("resumeStore", () => {
  it("saves, loads and clears the record", () => {
    resumeStore.save(record);
    expect(resumeStore.load()).toEqual(record);

    resumeStore.clear();
    expect(resumeStore.load()).toBeNull();
  });

  it("matches only the same name, size and modification date", () => {
    expect(resumeStore.matches(record, file())).toBe(true);
    expect(resumeStore.matches(record, file("other.mp4"))).toBe(false);
    expect(resumeStore.matches(record, file("video.mp4", 8))).toBe(false);
    expect(resumeStore.matches(record, file("video.mp4", 7, "abcd"))).toBe(false);
  });

  it.each(["not json", '{"publicId":"x"}', "null"])(
    "ignores the corrupt value %s",
    (value) => {
      data.set("streamtube:upload", value);
      expect(resumeStore.load()).toBeNull();
    }
  );

  it("does not throw when storage is unavailable", () => {
    const denied = () => {
      throw new DOMException("denied", "SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: denied,
      setItem: denied,
      removeItem: denied,
    });

    expect(() => resumeStore.save(record)).not.toThrow();
    expect(() => resumeStore.clear()).not.toThrow();
    expect(resumeStore.load()).toBeNull();
  });
});
