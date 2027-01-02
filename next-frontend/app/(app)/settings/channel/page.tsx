import { ChannelSettings } from "@/components/channel/channel-settings"

export const metadata = { title: "Channel Settings · StreamTube" }

export default function ChannelSettingsPage() {
  return (
    <>
      <h1 className="text-h1">Channel Settings</h1>
      <ChannelSettings />
    </>
  )
}
