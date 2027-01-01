export class PutPartError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = "PutPartError";
  }
}

export type PutPartOptions = {
  signal?: AbortSignal;
  onProgress?: (loadedBytes: number) => void;
};

/**
 * Sends one slice to its presigned URL and resolves with the ETag.
 * XMLHttpRequest because `fetch` does not report upload progress.
 */
export function putPart(
  url: string,
  body: Blob,
  { signal, onProgress }: PutPartOptions = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    const done = () => signal?.removeEventListener("abort", onAbort);

    xhr.open("PUT", url);
    xhr.upload.onprogress = (event) => onProgress?.(event.loaded);
    xhr.onload = () => {
      done();
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new PutPartError(`Storage answered ${xhr.status}`, xhr.status));
        return;
      }
      const etag = xhr.getResponseHeader("ETag");
      if (!etag) {
        reject(new PutPartError("Storage answered without an ETag", xhr.status));
        return;
      }
      resolve(etag);
    };
    xhr.onerror = () => {
      done();
      reject(new PutPartError("Network error"));
    };
    xhr.onabort = () => {
      done();
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort);
    xhr.send(body);
  });
}
