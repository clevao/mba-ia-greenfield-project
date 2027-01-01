import Image from "next/image"

import { CopyIcon } from "@/components/icons/copy-icon"
import { ImageIcon } from "@/components/icons/image-icon"
import { PlayIcon } from "@/components/icons/play-icon"
import { Card } from "@/components/ui/card"
import { IconButton } from "@/components/ui/icon-button"

type VideoPreviewCardProps = {
  fileName: string
  thumbnailUrl?: string | null
  duration?: string | null
  quality?: string | null
  link?: string | null
  copied?: boolean
  onCopyLink?: () => void
}

function VideoPreviewCard({
  fileName,
  thumbnailUrl,
  duration,
  quality,
  link,
  copied = false,
  onCopyLink,
}: VideoPreviewCardProps) {
  return (
    <Card className="w-82 shrink-0 rounded-[var(--radius-3)] px-4">
      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-neutral-1000 text-neutral-100">
        {thumbnailUrl ? (
          // Presigned storage URL: expires, so it bypasses the image optimizer.
          <Image
            src={thumbnailUrl}
            alt={`Thumbnail of ${fileName}`}
            fill
            unoptimized
            className="object-contain"
          />
        ) : (
          <ImageIcon className="absolute top-3 left-3 size-4" />
        )}
        <PlayIcon className="relative size-9 opacity-50" />
        {duration ? (
          <span className="absolute right-2 bottom-2 text-caption">{duration}</span>
        ) : null}
      </div>
      {link ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-caption text-muted-foreground">Video link</p>
            <p className="truncate text-body-md text-link">{link}</p>
          </div>
          <span aria-live="polite" className="text-caption">
            {copied ? "Copied" : ""}
          </span>
          <IconButton size="sm" aria-label="Copy video link" onClick={onCopyLink}>
            <CopyIcon />
          </IconButton>
        </div>
      ) : null}
      <div className="border-t border-border">
        <p className="text-caption text-muted-foreground">Filename</p>
        <p className="truncate text-body-md">{fileName}</p>
      </div>
      {quality ? (
        <div className="flex justify-between border-t border-border text-caption">
          <p className="text-muted-foreground">Video Quality</p>
          <p>{quality}</p>
        </div>
      ) : null}
    </Card>
  )
}

export { VideoPreviewCard }
