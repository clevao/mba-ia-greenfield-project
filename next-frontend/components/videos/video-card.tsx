import Image from "next/image"
import Link from "next/link"

import { PlayIcon } from "@/components/icons/play-icon"
import { formatTimeAgo } from "@/lib/video/format"

type VideoCardProps = {
  video: {
    public_id: string
    title: string
    thumbnail_url: string | null
    published_at: string
  }
  channelName: string
}

function VideoCard({ video, channelName }: VideoCardProps) {
  return (
    <Link
      data-slot="video-card"
      href={`/v/${video.public_id}`}
      className="flex flex-col gap-2 rounded-[var(--radius-3)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[var(--radius-3)] bg-input-background">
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
          <PlayIcon className="size-9 opacity-50" />
        )}
      </div>
      <div className="flex flex-col">
        <h3 className="line-clamp-2 text-body-lg">{video.title}</h3>
        <p className="text-body-lg text-muted-foreground">{channelName}</p>
        <p className="text-body-lg text-muted-foreground">
          {formatTimeAgo(video.published_at)}
        </p>
      </div>
    </Link>
  )
}

export { VideoCard }
