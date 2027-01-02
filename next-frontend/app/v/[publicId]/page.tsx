import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { DownloadIcon } from "@/components/icons/download-icon"
import { Button } from "@/components/ui/button"
import { SuggestionList } from "@/components/watch/suggestion-list"
import { VideoDescription } from "@/components/watch/video-description"
import { VideoPlayer } from "@/components/watch/video-player"
import { formatTimeAgo } from "@/lib/video/format"
import { formatViews } from "@/lib/video/views"
import { getWatchPage, getWatchVideo } from "@/lib/watch/public"

type Props = { params: Promise<{ publicId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { publicId } = await params
  const video = await getWatchVideo(publicId)

  return video ? { title: video.title } : {}
}

export default async function WatchPage({ params }: Props) {
  const { publicId } = await params
  const result = await getWatchPage(publicId)
  if (!result.found) notFound()

  const { video, suggestions } = result

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <article className="flex min-w-0 flex-col gap-3">
        {/* Keyed: moving to a suggestion must start a fresh player and text. */}
        <VideoPlayer
          key={video.public_id}
          publicId={video.public_id}
          src={video.playback_url}
          title={video.title}
          poster={video.thumbnail_url}
        />
        <h1 className="text-h1 break-words">{video.title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/c/${video.channel.nickname}`}
            className="rounded-[var(--radius-3)] text-label-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {video.channel.name}
          </Link>
          <Button asChild variant="secondary" size="md">
            {/* A plain link: the route redirects to the file. */}
            <a href={`/api/watch/${video.public_id}/download`}>
              <DownloadIcon />
              Download
            </a>
          </Button>
        </div>
        <div className="flex flex-col gap-2 rounded-[var(--radius-3)] border border-border p-3">
          <p className="text-label-md">
            {formatViews(video.views_count)} •{" "}
            {formatTimeAgo(video.published_at)}
          </p>
          <VideoDescription
            key={video.public_id}
            description={video.description}
          />
        </div>
      </article>
      <aside aria-label="Suggested videos" className="min-w-0">
        <SuggestionList videos={suggestions} />
      </aside>
    </div>
  )
}
