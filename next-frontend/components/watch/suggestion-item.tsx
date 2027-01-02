import Image from "next/image"
import Link from "next/link"

import { PlayIcon } from "@/components/icons/play-icon"
import type { WatchSuggestion } from "@/lib/api/contracts"
import { formatDuration, formatTimeAgo } from "@/lib/video/format"
import { formatViews } from "@/lib/video/views"

function SuggestionItem({ video }: { video: WatchSuggestion }) {
  const duration = formatDuration(video.duration_seconds)

  return (
    <Link
      data-slot="suggestion-item"
      href={`/v/${video.public_id}`}
      className="flex gap-2 rounded-[var(--radius-3)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative flex aspect-video w-40 shrink-0 items-center justify-center self-start overflow-hidden rounded-[var(--radius-3)] bg-input-background">
        {video.thumbnail_url ? (
          // Presigned storage URL: expires, so it bypasses the image optimizer.
          <Image
            src={video.thumbnail_url}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <PlayIcon className="size-6 opacity-50" />
        )}
        {duration && (
          <span className="absolute top-1 left-1 rounded-[var(--radius-3)] bg-background/80 px-1 text-label-md">
            {duration}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <h3 className="line-clamp-2 text-label-lg">{video.title}</h3>
        <p className="truncate text-label-md text-muted-foreground">
          {video.channel.name}
        </p>
        <p className="text-label-md text-muted-foreground">
          {formatViews(video.views_count)} • {formatTimeAgo(video.published_at)}
        </p>
      </div>
    </Link>
  )
}

export { SuggestionItem }
