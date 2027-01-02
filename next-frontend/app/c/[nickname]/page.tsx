import { notFound } from "next/navigation"

import { ChannelHeader } from "@/components/channel/channel-header"
import { PageLinks } from "@/components/videos/page-links"
import { VideoCard } from "@/components/videos/video-card"
import { getPublicChannel } from "@/lib/channels/public"
import { pageParam } from "@/lib/video/page-param"

export default async function PublicChannelPage({
  params,
  searchParams,
}: {
  params: Promise<{ nickname: string }>
  searchParams: Promise<{ page?: string | string[] }>
}) {
  const { nickname } = await params
  const page = pageParam((await searchParams).page)
  const result = await getPublicChannel(nickname, page)
  if (!result.found) notFound()

  const { channel, videos } = result

  return (
    <>
      <ChannelHeader
        name={channel.name}
        nickname={channel.nickname}
        description={channel.description}
        videoCount={videos.total}
      />
      {videos.total === 0 ? (
        <p className="py-12 text-center text-body-lg text-muted-foreground">
          This channel has no videos yet
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {videos.items.map((video) => (
            <li key={video.public_id}>
              <VideoCard video={video} channelName={channel.name} />
            </li>
          ))}
        </ul>
      )}
      <PageLinks
        page={page}
        total={videos.total}
        limit={videos.limit}
        path={`/c/${channel.nickname}`}
      />
    </>
  )
}
