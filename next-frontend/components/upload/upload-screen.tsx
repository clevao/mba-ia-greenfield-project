"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { UploadDropzone } from "@/components/upload/upload-dropzone"
import { UploadProgressView } from "@/components/upload/upload-progress-view"
import { useUpload } from "@/components/upload/use-upload"
import { useVideoStatus } from "@/hooks/use-video-status"

/** Owns the page's upload and switches between the two views. */
function UploadScreen() {
  const router = useRouter()
  const upload = useUpload()
  const uploaded = upload.phase === "uploaded"
  const status = useVideoStatus(uploaded ? upload.publicId : null)
  const errorCode = status.errorCode ?? upload.errorCode
  const unauthorized = errorCode === "UNAUTHORIZED"

  React.useEffect(() => {
    if (unauthorized) router.push("/login?returnTo=/upload")
  }, [unauthorized, router])

  if (upload.phase === "idle" || upload.phase === "creating") {
    return (
      <UploadDropzone
        busy={upload.phase === "creating"}
        errorCode={upload.errorCode}
        interrupted={upload.interrupted}
        onFile={upload.start}
        onDiscard={upload.discard}
      />
    )
  }

  return (
    <UploadProgressView
      phase={upload.phase}
      fileName={upload.fileName}
      percent={upload.percent}
      publicId={upload.publicId ?? ""}
      video={status.video}
      errorCode={errorCode}
      takingLong={status.takingLong}
      onRetry={upload.retry}
      onCancel={upload.cancel}
      onCheckNow={status.checkNow}
      onUploadAnother={upload.reset}
    />
  )
}

export { UploadScreen }
