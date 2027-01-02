import { requireSession } from "@/lib/auth/require-session"

export default async function EditVideoLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ publicId: string }>
}>) {
  const { publicId } = await params
  await requireSession(`/videos/${publicId}/edit`)
  return children
}
