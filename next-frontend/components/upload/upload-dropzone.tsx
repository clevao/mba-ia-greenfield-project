"use client"

import * as React from "react"

import { UploadIcon } from "@/components/icons/upload-icon"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { ResumeRecord } from "@/lib/upload/resume-store"
import { cn } from "@/lib/utils"

const FILE_ERRORS: Record<string, string> = {
  UNSUPPORTED_VIDEO_FORMAT:
    "This format is not supported. Choose an MP4, MOV, MKV or WebM file.",
  VIDEO_TOO_LARGE: "This file is larger than 10 GB.",
  EMPTY_FILE: "This file is empty.",
  FILENAME_TOO_LONG: "This file name is longer than 255 characters.",
}

const ACCEPT = ".mp4,.mov,.mkv,.webm"

type UploadDropzoneProps = {
  /** The draft is being created. */
  busy?: boolean
  errorCode?: string | null
  interrupted?: ResumeRecord | null
  onFile: (file: File) => void
  onDiscard: () => void
}

function UploadDropzone({
  busy = false,
  errorCode,
  interrupted,
  onFile,
  onDiscard,
}: UploadDropzoneProps) {
  const input = React.useRef<HTMLInputElement>(null)
  // Kept so "Try again" does not ask for the file a second time.
  const lastFile = React.useRef<File | null>(null)
  const [dragging, setDragging] = React.useState(false)

  const fileError = errorCode ? FILE_ERRORS[errorCode] : undefined

  function take(files: FileList | null) {
    // One upload at a time: other files are ignored.
    const file = files?.[0]
    if (!file || busy) return
    lastFile.current = file
    onFile(file)
  }

  return (
    <Card
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        take(event.dataTransfer.files)
      }}
      className={cn(
        "items-center justify-center gap-6 px-6 pt-16 pb-10 text-center",
        dragging && "border-primary bg-muted"
      )}
    >
      <span className="flex size-32 items-center justify-center rounded-full bg-background">
        <UploadIcon className="size-12" />
      </span>
      <div className="flex flex-col gap-2">
        <p className="text-h2">Drag and drop video files to upload</p>
        <p className="text-body-md text-muted-foreground">
          Your videos will be private until you publish them.
        </p>
      </div>

      {interrupted ? (
        <p className="text-body-md">
          The upload of {interrupted.fileName} was interrupted. Choose the same
          file to continue.
        </p>
      ) : null}

      {errorCode && errorCode !== "UNAUTHORIZED" ? (
        <p role="alert" className="text-body-md text-destructive">
          {fileError ?? "Something went wrong while starting the upload."}
        </p>
      ) : null}

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        aria-label="Video file"
        tabIndex={-1}
        className="hidden"
        onChange={(event) => {
          take(event.target.files)
          // Choosing the same file again must fire another change.
          event.target.value = ""
        }}
      />
      <div className="flex gap-4">
        <Button disabled={busy} onClick={() => input.current?.click()}>
          Select files
        </Button>
        {errorCode && !fileError && errorCode !== "UNAUTHORIZED" ? (
          <Button
            variant="outline"
            onClick={() => lastFile.current && onFile(lastFile.current)}
          >
            Try again
          </Button>
        ) : null}
        {interrupted ? (
          <Button variant="outline" onClick={onDiscard}>
            Discard
          </Button>
        ) : null}
      </div>
    </Card>
  )
}

export { UploadDropzone }
