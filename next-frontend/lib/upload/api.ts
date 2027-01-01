/** Browser calls to the same-origin video routes. */
import type {
  ApiErrorEnvelope,
  CompleteUploadDto,
  CompleteUploadResponse,
  CreateVideoDto,
  CreateVideoResponse,
  PartUrls,
  StoredParts,
  Video,
} from "@/lib/api/contracts";

export class UploadApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
    this.name = "UploadApiError";
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);

  if (!res.ok) {
    const envelope = (await res
      .json()
      .catch(() => null)) as ApiErrorEnvelope | null;
    throw new UploadApiError(envelope?.error ?? "UNKNOWN", res.status);
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const videoUrl = (publicId: string) =>
  `/api/videos/${encodeURIComponent(publicId)}`;

export const uploadApi = {
  create: (dto: CreateVideoDto) =>
    request<CreateVideoResponse>("/api/videos", post(dto)),
  storedParts: (publicId: string) =>
    request<StoredParts>(`${videoUrl(publicId)}/upload/parts`),
  partUrls: (publicId: string, partNumbers: number[]) =>
    request<PartUrls>(
      `${videoUrl(publicId)}/upload/part-urls`,
      post({ part_numbers: partNumbers })
    ),
  complete: (publicId: string, parts: CompleteUploadDto["parts"]) =>
    request<CompleteUploadResponse>(
      `${videoUrl(publicId)}/upload/complete`,
      post({ parts })
    ),
  abort: (publicId: string) =>
    request<void>(`${videoUrl(publicId)}/upload`, { method: "DELETE" }),
  video: (publicId: string) => request<Video>(videoUrl(publicId)),
};

export type UploadApi = typeof uploadApi;
