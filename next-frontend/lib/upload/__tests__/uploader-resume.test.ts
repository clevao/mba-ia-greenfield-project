import { describe, expect, it, vi } from "vitest";

import { UploadApiError } from "@/lib/upload/api";
import { createUploader } from "@/lib/upload/uploader";

import { fakeApi, fakeStore, fileOfParts, targetOfParts } from "./fakes";

const stored = (n: number, size = 10) => ({
  part_number: n,
  etag: `stored-${n}`,
  size_bytes: size,
});

describe("createUploader resume", () => {
  it("sends only the parts storage does not have", async () => {
    const api = fakeApi({
      // Part 2 is truncated, so it goes again.
      storedParts: vi.fn(async () => ({ parts: [stored(1), stored(2, 4)] })),
    });
    const putPart = vi.fn(async (url: string) => `sent-${url}`);

    await createUploader({
      file: fileOfParts(3),
      target: targetOfParts(3),
      resume: true,
      api,
      store: fakeStore(),
      putPart,
    }).start();

    expect(putPart.mock.calls.map((call) => call[0])).toEqual(["fresh/2", "fresh/3"]);
    expect(api.complete).toHaveBeenCalledWith("video", [
      { part_number: 1, etag: "stored-1" },
      { part_number: 2, etag: "sent-fresh/2" },
      { part_number: 3, etag: "sent-fresh/3" },
    ]);
  });

  it("forgets the record when there is no upload in progress (409)", async () => {
    const store = fakeStore();
    const uploader = createUploader({
      file: fileOfParts(1),
      target: targetOfParts(1),
      resume: true,
      api: fakeApi({
        storedParts: vi.fn().mockRejectedValue(
          new UploadApiError("INVALID_UPLOAD_STATE", 409)
        ),
      }),
      store,
      putPart: vi.fn(),
    });

    await expect(uploader.start()).rejects.toMatchObject({
      code: "INVALID_UPLOAD_STATE",
    });
    expect(store.clear).toHaveBeenCalled();
  });

  it("re-reads the stored parts after UPLOAD_INCOMPLETE and completes again", async () => {
    const complete = vi
      .fn()
      .mockRejectedValueOnce(new UploadApiError("UPLOAD_INCOMPLETE", 409))
      .mockResolvedValue({ public_id: "video", status: "processing" });
    const putPart = vi.fn(async () => "sent");

    await createUploader({
      file: fileOfParts(2),
      target: targetOfParts(2),
      api: fakeApi({
        complete,
        storedParts: vi.fn(async () => ({ parts: [stored(1)] })),
      }),
      store: fakeStore(),
      putPart,
    }).start();

    expect(putPart).toHaveBeenCalledTimes(3);
    expect(complete).toHaveBeenCalledTimes(2);
  });
});
