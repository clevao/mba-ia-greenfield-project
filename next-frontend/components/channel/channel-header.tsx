type ChannelHeaderProps = {
  name: string
  nickname: string
  description: string | null
  videoCount: number
}

function ChannelHeader({
  name,
  nickname,
  description,
  videoCount,
}: ChannelHeaderProps) {
  return (
    <header
      data-slot="channel-header"
      className="flex flex-col gap-2 border-b border-border pb-6"
    >
      <h1 className="text-h1">{name}</h1>
      <p className="text-body-lg text-muted-foreground">
        <span>@{nickname}</span>
        <span aria-hidden="true"> • </span>
        <span>
          {videoCount} {videoCount === 1 ? "video" : "videos"}
        </span>
      </p>
      {description ? (
        <p className="max-w-2xl whitespace-pre-line text-body-md">
          {description}
        </p>
      ) : null}
    </header>
  )
}

export { ChannelHeader }
