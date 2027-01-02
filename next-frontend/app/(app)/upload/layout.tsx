import { requireSession } from "@/lib/auth/require-session"

export default async function UploadLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession("/upload")
  return children
}
