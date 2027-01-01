import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { putPart } from "@/lib/upload/put-part";

class FakeXhr {
  static last: FakeXhr;
  upload: { onprogress?: (e: { loaded: number }) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  onabort?: () => void;
  status = 0;
  etag: string | null = null;
  method = "";
  url = "";
  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send() {}
  abort() {
    this.onabort?.();
  }
  getResponseHeader() {
    return this.etag;
  }
  respond(status: number, etag: string | null) {
    this.status = status;
    this.etag = etag;
    this.onload?.();
  }
}

beforeEach(() => vi.stubGlobal("XMLHttpRequest", FakeXhr));
afterEach(() => vi.unstubAllGlobals());

const blob = new Blob(["abc"]);

describe("putPart", () => {
  it("PUTs the slice, reports progress and resolves with the ETag", async () => {
    const onProgress = vi.fn();
    const result = putPart("http://storage.test/1", blob, { onProgress });

    FakeXhr.last.upload.onprogress?.({ loaded: 2 });
    FakeXhr.last.respond(200, '"e1"');

    await expect(result).resolves.toBe('"e1"');
    expect(FakeXhr.last.method).toBe("PUT");
    expect(onProgress).toHaveBeenCalledWith(2);
  });

  it("rejects when the ETag is not exposed", async () => {
    const result = putPart("u", blob);
    FakeXhr.last.respond(200, null);

    await expect(result).rejects.toThrow("ETag");
  });

  it("rejects with the status on an error answer", async () => {
    const result = putPart("u", blob);
    FakeXhr.last.respond(403, null);

    await expect(result).rejects.toMatchObject({ status: 403 });
  });

  it("rejects on a network error", async () => {
    const result = putPart("u", blob);
    FakeXhr.last.onerror?.();

    await expect(result).rejects.toThrow("Network error");
  });

  it("aborts the request through the signal", async () => {
    const controller = new AbortController();
    const result = putPart("u", blob, { signal: controller.signal });
    controller.abort();

    await expect(result).rejects.toMatchObject({ name: "AbortError" });
  });
});
