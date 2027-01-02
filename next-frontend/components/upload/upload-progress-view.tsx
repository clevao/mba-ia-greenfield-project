"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { UploadInfoRow } from "@/components/videos/upload-info-row"
import { VideoPreviewCard } from "@/components/videos/video-preview-card"
import type { Video } from "@/lib/api/contracts"
import { formatDuration, qualityLabel, videoLink } from "@/lib/video/format"

const COPIED_MS = 2000

type UploadProgressViewProps = {
  /** "uploaded" means sending is over and the video status is what matters. */
  phase: "uploading" | "failed" | "uploaded"
  fileName: string
  percent: number
  publicId: string
  video?: Video | null
  errorCode?: string | null
  takingLong?: boolean
  onRetry: () => void
  onCancel: () => void
  onCheckNow: () => void
  onUploadAnother: () => void
  /** The details form, shown while the file is still being sent. */
  children?: React.ReactNode
}

function UploadProgressView({
  phase,
  fileName,
  percent,
  publicId,
  video,
  errorCode,
  takingLong = false,
  onRetry,
  onCancel,
  onCheckNow,
  onUploadAnother,
  children,
}: UploadProgressViewProps) {
  const [confirming, setConfirming] = React.useState(false)
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const ready = video?.status === "ready"
  const failed = video?.status === "failed"
  const missing = errorCode === "VIDEO_NOT_FOUND"
  const sending = phase !== "uploaded"
  // No upload in progress and nothing being processed: nothing left to follow.
  const stale = errorCode === "INVALID_UPLOAD_STATE" && video?.status === "draft"

  const status = missing
    ? "Not found"
    : phase === "failed"
      ? "Upload failed"
      : phase === "uploading"
        ? "Uploading"
        : ready
          ? "Ready"
          : failed
            ? "Failed"
            : "Processing"

  const link =
    publicId && typeof window !== "undefined"
      ? videoLink(window.location.origin, publicId)
      : null

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // No clipboard permission: the link stays on screen to be selected.
    }
  }

  return (
    <Card className="gap-6 px-8 py-8">
      <UploadInfoRow
        fileName={fileName}
        percent={sending ? percent : 100}
        progressText={
          missing
            ? "Upload discarded"
            : sending
              ? `Uploading... ${percent}%`
              : "Upload complete"
        }
        statusLabel={status}
      />

      <div className="flex flex-wrap items-start gap-16">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
          {phase === "failed" && !missing ? (
            <p role="alert" className="text-body-md text-destructive">
              The upload stopped before finishing. Retry sends only what is
              missing.
            </p>
          ) : null}
          {missing ? (
            <p role="alert" className="text-body-md text-destructive">
              This video no longer exists.
            </p>
          ) : null}
          {failed ? (
            <p role="alert" className="text-body-md text-destructive">
              Processing failed: {video.failure_reason}
            </p>
          ) : null}
          {!sending && !ready && !failed && !missing ? (
            <p className="text-body-md text-muted-foreground">
              {takingLong
                ? "Processing is taking longer than expected."
                : "Your video is being processed."}
            </p>
          ) : null}

          {confirming ? (
            <div role="group" aria-label="Cancel upload" className="flex flex-col gap-2">
              <p className="text-body-md">
                Cancel this upload? What was already sent will be deleted.
              </p>
              <div className="flex gap-4">
                <Button
                  variant="destructive"
                  onClick={() => {
                    setConfirming(false)
                    onCancel()
                  }}
                >
                  Cancel upload
                </Button>
                <Button variant="outline" onClick={() => setConfirming(false)}>
                  Keep uploading
                </Button>
              </div>
            </div>
          ) : sending ? (
            <div className="flex gap-4">
              {phase === "failed" ? <Button onClick={onRetry}>Retry</Button> : null}
              <Button variant="outline" onClick={() => setConfirming(true)}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex gap-4">
              {takingLong && !ready && !failed ? (
                <Button variant="outline" onClick={onCheckNow}>
                  Check again
                </Button>
              ) : null}
              {ready || failed || missing || stale || takingLong ? (
                <Button onClick={onUploadAnother}>Upload another</Button>
              ) : null}
            </div>
          )}

          {children ? <div className="w-full">{children}</div> : null}
        </div>

        <VideoPreviewCard
          fileName={fileName}
          thumbnailUrl={video?.thumbnail_url}
          duration={formatDuration(video?.duration_seconds)}
          quality={qualityLabel(video?.width, video?.height)}
          link={link}
          copied={copied}
          onCopyLink={copy}
        />
      </div>
    </Card>
  )
}

export { UploadProgressView }
