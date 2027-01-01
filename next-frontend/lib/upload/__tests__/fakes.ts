import { vi } from "vitest";

import type { UploadApi } from "@/lib/upload/api";
import type { ResumeStore } from "@/lib/upload/resume-store";

export const LATER = "2099-01-01T00:00:00.000Z";

export const urls = (numbers: number[], prefix = "fresh") => ({
  parts: numbers.map((n) => ({ part_number: n, url: `${prefix}/${n}` })),
  expires_at: LATER,
});

export const fakeApi = (overrides: Partial<UploadApi> = {}): UploadApi => ({
  create: vi.fn(),
  video: vi.fn(),
  abort: vi.fn(),
  storedParts: vi.fn(async () => ({ parts: [] })),
  partUrls: vi.fn(async (_id: string, numbers: number[]) => urls(numbers)),
  complete: vi.fn(async (id: string) => ({ public_id: id, status: "processing" })),
  ...overrides,
});

export const fakeStore = (): ResumeStore => ({
  load: vi.fn(() => null),
  save: vi.fn(),
  clear: vi.fn(),
  matches: vi.fn(() => false),
});

/** 10 bytes per part. */
export const fileOfParts = (parts: number) =>
  new File(["x".repeat(parts * 10)], "video.mp4", { lastModified: 1 });

export const targetOfParts = (parts: number) => ({
  publicId: "video",
  partSize: 10,
  partCount: parts,
});
