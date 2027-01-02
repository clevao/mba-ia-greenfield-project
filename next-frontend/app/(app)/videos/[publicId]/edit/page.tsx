import { VideoEditScreen } from "@/components/videos/video-edit-screen"

export const metadata = { title: "Edit Video · StreamTube" }

export default async function EditVideoPage({
  params,
}: {
  params: Promise<{ publicId: string }>
}) {
  const { publicId } = await params

  return (
    <>
      <h1 className="text-h1">Edit Video</h1>
      <VideoEditScreen publicId={publicId} />
    </>
  )
}
