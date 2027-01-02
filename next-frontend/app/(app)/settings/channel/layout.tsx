import { requireSession } from "@/lib/auth/require-session"

export default async function ChannelSettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession("/settings/channel")
  return children
}
