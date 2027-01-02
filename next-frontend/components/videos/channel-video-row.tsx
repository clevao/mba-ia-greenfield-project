import Image from "next/image"
import Link from "next/link"

import { VideoFileIcon } from "@/components/icons/video-file-icon"
import { formatDuration, formatTimeAgo } from "@/lib/video/format"
import { cn } from "@/lib/utils"

type ChannelVideoItem = {
  public_id: string
  title: string
  description: string | null
  thumbnail_url: string | null
  duration_seconds: number | null
  status: string
  visibility: string
  published_at: string | null
  views_count: number
  likes_count: number
  comments_count: number
}

function statusLabel(video: ChannelVideoItem) {
  if (video.status === "failed") return "Failed"
  if (video.status === "processing") return "Processing"
  return video.published_at ? "Published" : "Draft"
}

const count = (value: number, noun: string) =>
  `${value} ${noun}${value === 1 ? "" : "s"}`

function ChannelVideoRow({ video }: { video: ChannelVideoItem }) {
  const href = `/videos/${video.public_id}/edit`
  const duration = formatDuration(video.duration_seconds)
  const isPublic = video.visibility === "public"

  return (
    <li
      data-slot="channel-video-row"
      className="flex gap-4 border-b border-border py-4"
    >
      <Link
        href={href}
        aria-label={`Edit ${video.title}`}
        className="relative flex aspect-video w-40 shrink-0 self-start overflow-hidden rounded-[var(--radius-2)] bg-input-background"
      >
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
          <span
            data-slot="thumbnail-placeholder"
            className="flex size-full items-center justify-center"
          >
            <VideoFileIcon className="size-8 text-muted-foreground" />
          </span>
        )}
        {duration ? (
          <span className="absolute right-1 bottom-1 rounded-[var(--radius-1)] bg-neutral-1000/80 px-1 text-caption text-neutral-100">
            {duration}
          </span>
        ) : null}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link href={href} className="truncate text-label-lg hover:underline">
          {video.title}
        </Link>
        {video.description ? (
          <p className="line-clamp-2 text-body-md text-muted-foreground">
            {video.description}
          </p>
        ) : null}
        <p className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
          <span>{count(video.views_count, "view")}</span>
          <span>{count(video.likes_count, "like")}</span>
          <span>{count(video.comments_count, "comment")}</span>
          {video.published_at ? (
            <span>{formatTimeAgo(video.published_at)}</span>
          ) : null}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-caption">
        <span className={cn(isPublic && "text-success-dark")}>
          {isPublic ? "Public" : "Unlisted"}
        </span>
        <span data-slot="video-status" className="text-muted-foreground">
          {statusLabel(video)}
        </span>
      </div>
    </li>
  )
}

export { ChannelVideoRow, type ChannelVideoItem }
