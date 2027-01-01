/** Sends a file in parts straight to storage. No React here (TD-01). */
import type { CreateVideoResponse } from "@/lib/api/contracts";

import { uploadApi, UploadApiError, type UploadApi } from "./api";
import { putPart as defaultPutPart, PutPartError } from "./put-part";
import { resumeStore, type ResumeStore } from "./resume-store";

export const PARALLEL_PARTS = 3;
export const RETRIES_PER_PART = 3;
const URL_BATCH = 100;
const BACKOFF_MS = 1000;
// A URL this close to expiring is renewed before being used.
const EXPIRY_MARGIN_MS = 30_000;

export class PartUploadError extends Error {
  constructor(
    readonly partNumber: number,
    options?: ErrorOptions
  ) {
    super(`Part ${partNumber} failed`, options);
    this.name = "PartUploadError";
  }
}

export type UploadTarget = {
  publicId: string;
  partSize: number;
  partCount: number;
};

export type UploaderOptions = {
  file: File;
  target: UploadTarget;
  /** URLs received when the draft was created. */
  initialUrls?: Pick<CreateVideoResponse, "parts" | "expires_at">;
  /** Ask storage which parts it already has before sending. */
  resume?: boolean;
  onProgress?: (percent: number) => void;
  api?: UploadApi;
  putPart?: typeof defaultPutPart;
  store?: ResumeStore;
  sleep?: (ms: number) => Promise<void>;
};

export function createUploader({
  file,
  target,
  initialUrls,
  resume = false,
  onProgress,
  api = uploadApi,
  putPart = defaultPutPart,
  store = resumeStore,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: UploaderOptions) {
  const { publicId, partSize, partCount } = target;
  const etags = new Map<number, string>();
  const loaded = new Map<number, number>();
  const urls = new Map<number, { url: string; expiresAt: number }>();
  let controller = new AbortController();
  let renewal: Promise<void> | null = null;
  let mustReadStored = resume;

  const sizeOf = (part: number) =>
    Math.min(partSize, file.size - (part - 1) * partSize);
  const allParts = () =>
    Array.from({ length: partCount }, (_, index) => index + 1);
  const pendingParts = () => allParts().filter((part) => !etags.has(part));

  function rememberUrls(list: { part_number: number; url: string }[], expires: string) {
    const expiresAt = Date.parse(expires);
    for (const { part_number, url } of list) {
      urls.set(part_number, { url, expiresAt });
    }
  }
  if (initialUrls) rememberUrls(initialUrls.parts, initialUrls.expires_at);

  const usableUrl = (part: number) => {
    const entry = urls.get(part);
    return entry && entry.expiresAt - Date.now() > EXPIRY_MARGIN_MS
      ? entry.url
      : null;
  };

  async function urlFor(part: number): Promise<string> {
    for (let round = 0; round < 2; round++) {
      const url = usableUrl(part);
      if (url) return url;

      // Parts in flight at the same time share one renewal request.
      renewal ??= (async () => {
        const wanted = pendingParts()
          .filter((p) => p >= part && !usableUrl(p))
          .slice(0, URL_BATCH);
        const fresh = await api.partUrls(publicId, wanted);
        rememberUrls(fresh.parts, fresh.expires_at);
      })().finally(() => {
        renewal = null;
      });
      await renewal;
    }
    // The server clock and ours disagree: use what was just issued.
    const entry = urls.get(part);
    if (!entry) throw new PartUploadError(part);
    return entry.url;
  }

  function report() {
    let bytes = 0;
    for (const part of allParts()) {
      bytes += etags.has(part) ? sizeOf(part) : (loaded.get(part) ?? 0);
    }
    onProgress?.(Math.min(100, Math.floor((bytes / file.size) * 100)));
  }

  async function sendPart(part: number, signal: AbortSignal) {
    for (let attempt = 0; ; attempt++) {
      signal.throwIfAborted();
      const url = await urlFor(part);
      const start = (part - 1) * partSize;

      try {
        const etag = await putPart(url, file.slice(start, start + partSize), {
          signal,
          onProgress: (bytes) => {
            loaded.set(part, bytes);
            report();
          },
        });
        etags.set(part, etag);
        report();
        return;
      } catch (error) {
        loaded.delete(part);
        report();
        if (signal.aborted) throw error;
        // Storage refuses an expired signature with 403.
        if (error instanceof PutPartError && error.status === 403) {
          urls.delete(part);
        }
        if (attempt >= RETRIES_PER_PART) {
          throw new PartUploadError(part, { cause: error });
        }
        await sleep(BACKOFF_MS * 2 ** attempt);
      }
    }
  }

  async function sendPending() {
    const queue = pendingParts();
    const attempt = controller;
    let failure: unknown;

    const worker = async () => {
      for (let part = queue.shift(); part; part = queue.shift()) {
        try {
          await sendPart(part, attempt.signal);
        } catch (error) {
          failure ??= error;
          // One lost part stops the others: the upload cannot complete.
          attempt.abort();
          return;
        }
      }
    };

    await Promise.all(
      Array.from({ length: PARALLEL_PARTS }, () => worker())
    );
    if (failure) throw failure;
    attempt.signal.throwIfAborted();
  }

  async function readStoredParts() {
    const { parts } = await api.storedParts(publicId);
    etags.clear();
    for (const part of parts) {
      // A truncated part is sent again.
      if (part.size_bytes === sizeOf(part.part_number)) {
        etags.set(part.part_number, part.etag);
      }
    }
    report();
  }

  const complete = () =>
    api.complete(
      publicId,
      allParts().map((part) => ({
        part_number: part,
        etag: etags.get(part)!,
      }))
    );

  async function run() {
    if (mustReadStored) {
      await readStoredParts();
      mustReadStored = false;
    }
    await sendPending();
    try {
      await complete();
    } catch (error) {
      if (!(error instanceof UploadApiError && error.code === "UPLOAD_INCOMPLETE")) {
        throw error;
      }
      // Storage disagrees about what it holds: trust it and send the rest once.
      await readStoredParts();
      await sendPending();
      await complete();
    }
  }

  return {
    /** Sends what is missing and completes. Calling it again retries. */
    async start(): Promise<void> {
      controller = new AbortController();
      store.save({
        publicId,
        fileName: file.name,
        size: file.size,
        lastModified: file.lastModified,
        partSize,
        partCount,
      });
      try {
        await run();
        store.clear();
      } catch (error) {
        if (
          error instanceof UploadApiError &&
          (error.code === "VIDEO_NOT_FOUND" ||
            error.code === "INVALID_UPLOAD_STATE")
        ) {
          store.clear();
        }
        // After a failure, what storage holds is the reference.
        mustReadStored ||= error instanceof UploadApiError;
        throw error;
      }
    },
    /** Stops sending. The stored upload and its record are left as they are. */
    abort(): void {
      controller.abort();
    },
  };
}
