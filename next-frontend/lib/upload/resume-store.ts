/** Remembers the upload in progress across reloads. No URLs or tokens. */
export type ResumeRecord = {
  publicId: string;
  fileName: string;
  size: number;
  lastModified: number;
  partSize: number;
  partCount: number;
};

const KEY = "streamtube:upload";

function isRecord(value: unknown): value is ResumeRecord {
  const record = value as Partial<ResumeRecord> | null;
  return (
    typeof record?.publicId === "string" &&
    typeof record.fileName === "string" &&
    typeof record.size === "number" &&
    typeof record.lastModified === "number" &&
    typeof record.partSize === "number" &&
    record.partSize > 0 &&
    typeof record.partCount === "number"
  );
}

// Storage may be unavailable (private mode, quota): resuming is then lost, the
// upload itself is not.
export const resumeStore = {
  load(): ResumeRecord | null {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
      return isRecord(value) ? value : null;
    } catch {
      return null;
    }
  },
  save(record: ResumeRecord): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(record));
    } catch {}
  },
  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {}
  },
  matches(record: ResumeRecord, file: File): boolean {
    return (
      record.fileName === file.name &&
      record.size === file.size &&
      record.lastModified === file.lastModified
    );
  },
};

export type ResumeStore = typeof resumeStore;
