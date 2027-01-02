import Link from "next/link"

import { Button } from "@/components/ui/button"
import { ChannelVideoList } from "@/components/videos/channel-video-list"
import { pageParam } from "@/lib/video/page-param"

export const metadata = { title: "Channel content · StreamTube" }

export default async function MyVideosPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>
}) {
  const page = pageParam((await searchParams).page)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-h1">Channel content</h1>
          <p className="text-body-md text-muted-foreground">
            Manage your videos and content
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">Upload video</Link>
        </Button>
      </header>
      <ChannelVideoList page={page} />
    </>
  )
}
