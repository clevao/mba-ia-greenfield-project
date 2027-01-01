import { describe, expect, it, vi } from "vitest";

import { PutPartError } from "@/lib/upload/put-part";
import { createUploader } from "@/lib/upload/uploader";

import { fakeApi, fakeStore, fileOfParts, targetOfParts, urls } from "./fakes";

const noSleep = async () => {};

describe("createUploader", () => {
  it("keeps at most 3 parts in flight, slices the file and completes", async () => {
    let inFlight = 0;
    let peak = 0;
    const sizes: number[] = [];
    const api = fakeApi();
    const store = fakeStore();
    const progress: number[] = [];

    await createUploader({
      file: fileOfParts(7),
      target: targetOfParts(7),
      api,
      store,
      onProgress: (p) => progress.push(p),
      putPart: async (url, blob) => {
        peak = Math.max(peak, ++inFlight);
        sizes.push(blob.size);
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight--;
        return `etag-${url}`;
      },
    }).start();

    expect(peak).toBe(3);
    expect(sizes).toEqual(Array(7).fill(10));
    expect(progress.at(-1)).toBe(100);
    expect(api.complete).toHaveBeenCalledWith(
      "video",
      [1, 2, 3, 4, 5, 6, 7].map((n) => ({ part_number: n, etag: `etag-fresh/${n}` }))
    );
    expect(store.clear).toHaveBeenCalled();
  });

  it("stops with a retriable error after 3 retries, and start() retries", async () => {
    const putPart = vi.fn().mockRejectedValue(new PutPartError("down"));
    const api = fakeApi();
    const store = fakeStore();
    const sleep = vi.fn(noSleep);
    const uploader = createUploader({
      file: fileOfParts(1),
      target: targetOfParts(1),
      api,
      store,
      putPart,
      sleep,
    });

    await expect(uploader.start()).rejects.toMatchObject({
      name: "PartUploadError",
      partNumber: 1,
    });
    expect(putPart).toHaveBeenCalledTimes(4);
    expect(sleep.mock.calls).toEqual([[1000], [2000], [4000]]);
    expect(api.complete).not.toHaveBeenCalled();
    expect(store.clear).not.toHaveBeenCalled();

    putPart.mockResolvedValue("ok");
    await uploader.start();
    expect(api.complete).toHaveBeenCalledTimes(1);
  });

  it("renews expired URLs and sends the part with the new one", async () => {
    const api = fakeApi();
    const putPart = vi.fn(async (...args: [string, ...unknown[]]) => (args.length ? "ok" : ""));

    await createUploader({
      file: fileOfParts(2),
      target: targetOfParts(2),
      initialUrls: { ...urls([1, 2], "old"), expires_at: "2000-01-01T00:00:00.000Z" },
      api,
      store: fakeStore(),
      putPart,
    }).start();

    expect(api.partUrls).toHaveBeenCalledTimes(1);
    expect(api.partUrls).toHaveBeenCalledWith("video", [1, 2]);
    expect(putPart.mock.calls.map((call) => call[0])).toEqual(["fresh/1", "fresh/2"]);
  });

  it("renews a URL that storage refuses with 403", async () => {
    const api = fakeApi();
    const putPart = vi
      .fn()
      .mockRejectedValueOnce(new PutPartError("expired", 403))
      .mockResolvedValue("ok");

    await createUploader({
      file: fileOfParts(1),
      target: targetOfParts(1),
      initialUrls: urls([1], "old"),
      api,
      store: fakeStore(),
      putPart,
      sleep: noSleep,
    }).start();

    expect(putPart.mock.calls.map((call) => call[0])).toEqual(["old/1", "fresh/1"]);
  });

  it("asks for missing URLs in batches of at most 100", async () => {
    const api = fakeApi();

    await createUploader({
      file: fileOfParts(150),
      target: targetOfParts(150),
      api,
      store: fakeStore(),
      putPart: async () => "ok",
    }).start();

    const batches = vi.mocked(api.partUrls).mock.calls.map((call) => call[1].length);
    expect(Math.max(...batches)).toBe(100);
    expect(batches.reduce((a, b) => a + b)).toBe(150);
  });

  it("abort() stops sending, does not complete and keeps the record", async () => {
    const api = fakeApi();
    const store = fakeStore();
    const uploader = createUploader({
      file: fileOfParts(5),
      target: targetOfParts(5),
      api,
      store,
      putPart: (_url, _blob, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        }),
    });

    const running = uploader.start();
    await new Promise((resolve) => setTimeout(resolve, 5));
    uploader.abort();

    await expect(running).rejects.toMatchObject({ name: "AbortError" });
    expect(api.complete).not.toHaveBeenCalled();
    expect(store.clear).not.toHaveBeenCalled();
  });
});
