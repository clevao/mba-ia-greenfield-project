"use client"

import * as React from "react"

import { VideoEditor } from "@/components/videos/video-editor"
import { VideoPreviewCard } from "@/components/videos/video-preview-card"
import type { Video } from "@/lib/api/contracts"
import { formatDuration, qualityLabel, videoLink } from "@/lib/video/format"

const COPIED_MS = 2000

/** The editor of an existing video, with its preview beside it. */
function VideoEditScreen({ publicId }: { publicId: string }) {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const aside = (video: Video) => {
    // The editor renders this only after loading, which happens in the browser.
    const link = videoLink(window.location.origin, publicId)

    return (
      <VideoPreviewCard
        thumbnailUrl={video.thumbnail_url}
        duration={formatDuration(video.duration_seconds)}
        quality={qualityLabel(video.width, video.height)}
        link={link}
        copied={copied}
        onCopyLink={async () => {
          try {
            await navigator.clipboard.writeText(link)
            setCopied(true)
          } catch {
            // No clipboard permission: the link stays on screen to be selected.
          }
        }}
      />
    )
  }

  return <VideoEditor publicId={publicId} aside={aside} />
}

export { VideoEditScreen }
