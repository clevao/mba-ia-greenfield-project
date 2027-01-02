import { requireSession } from "@/lib/auth/require-session"

export default async function MyVideosLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession("/my-videos")
  return children
}
