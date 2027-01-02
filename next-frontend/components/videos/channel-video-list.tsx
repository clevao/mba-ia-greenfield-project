"use client"

import Link from "next/link"

import { LoadError } from "@/components/layout/load-error"
import { Skeleton } from "@/components/layout/skeleton"
import { Button } from "@/components/ui/button"
import { ChannelVideoRow } from "@/components/videos/channel-video-row"
import { PageLinks } from "@/components/videos/page-links"
import { useApiResource } from "@/hooks/use-api-resource"
import type { ChannelVideoPage } from "@/lib/api/contracts"

/** The videos of the own channel, one page at a time (TD-01). */
function ChannelVideoList({ page }: { page: number }) {
  const videos = useApiResource<ChannelVideoPage>(
    `/api/channels/me/videos?page=${page}`
  )

  if (videos.status === "error") return <LoadError onRetry={videos.reload} />

  if (!videos.data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    )
  }

  const { items, total, limit } = videos.data

  if (total === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-body-lg text-muted-foreground">No videos yet</p>
        <Button asChild variant="outline">
          <Link href="/upload">Upload video</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-caption text-muted-foreground">
        {total} {total === 1 ? "video" : "videos"}
      </p>
      <ul>
        {items.map((video) => (
          <ChannelVideoRow key={video.public_id} video={video} />
        ))}
      </ul>
      <PageLinks page={page} total={total} limit={limit} path="/my-videos" />
    </div>
  )
}

export { ChannelVideoList }
