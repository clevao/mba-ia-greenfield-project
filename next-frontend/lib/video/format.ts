export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null) return null;

  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");

  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${minutes}:${rest}`;
}

/** Judged by the shorter side, so vertical videos get the same label. */
export function qualityLabel(
  width: number | null | undefined,
  height: number | null | undefined
): string | null {
  if (!width || !height) return null;

  const side = Math.min(width, height);
  if (side >= 2160) return "4K";
  if (side >= 1080) return "1080p HD";
  if (side >= 720) return "720p HD";
  return `${side}p`;
}

export function videoLink(origin: string, publicId: string): string {
  return `${origin}/v/${publicId}`;
}
