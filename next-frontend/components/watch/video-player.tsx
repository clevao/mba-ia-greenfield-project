"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import {
  MediaControlBar,
  MediaController,
  MediaFullscreenButton,
  MediaLoadingIndicator,
  MediaMuteButton,
  MediaPlayButton,
  MediaTimeDisplay,
  MediaTimeRange,
  MediaVolumeRange,
} from "media-chrome/react"

import { Button } from "@/components/ui/button"

// Light controls over a dim strip in both color modes, as the video is behind them.
const THEME = {
  "--media-primary-color": "var(--color-neutral-100, white)",
  "--media-secondary-color": "var(--overlay)",
} as CSSProperties

type VideoPlayerProps = {
  publicId: string
  src: string
  title: string
  poster?: string | null
}

function VideoPlayer({ publicId, src, title, poster }: VideoPlayerProps) {
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const counted = useRef(false)

  // One view per video, on its first play; a failure changes nothing (TD-02).
  function countView() {
    if (counted.current) return
    counted.current = true
    fetch(`/api/watch/${publicId}/views`, { method: "POST" }).catch(() => {})
  }

  // The file can fail before hydration, when no `onError` is listening yet.
  useEffect(() => {
    if (video.current?.error) setFailed(true)
  }, [])

  return (
    <div
      data-slot="video-player"
      className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-3)] bg-input-background"
    >
      <MediaController className="size-full" style={THEME}>
        <video
          ref={video}
          slot="media"
          src={src}
          poster={poster ?? undefined}
          aria-label={title}
          preload="metadata"
          playsInline
          onPlay={countView}
          onError={() => setFailed(true)}
        />
        <MediaLoadingIndicator slot="centered-chrome" />
        <MediaControlBar className="w-full">
          <MediaPlayButton />
          <MediaMuteButton />
          <MediaVolumeRange />
          <MediaTimeRange className="grow" />
          <MediaTimeDisplay showDuration />
          <MediaFullscreenButton />
        </MediaControlBar>
      </MediaController>
      {failed && (
        <div
          role="alert"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-background px-4 text-center"
        >
          <p className="text-body-lg">
            This video can&apos;t be played. Reload the page.
          </p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      )}
    </div>
  )
}

export { VideoPlayer }
