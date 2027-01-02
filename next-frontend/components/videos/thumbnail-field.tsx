"use client"

import * as React from "react"
import Image from "next/image"

import { FieldError } from "@/components/auth/field-error"
import { ImageIcon } from "@/components/icons/image-icon"
import { UploadIcon } from "@/components/icons/upload-icon"
import { Button } from "@/components/ui/button"

type ThumbnailFieldProps = {
  url: string | null
  error?: string
  uploading?: boolean
  onSelect: (file: File) => void
}

function ThumbnailField({
  url,
  error,
  uploading = false,
  onSelect,
}: ThumbnailFieldProps) {
  const input = React.useRef<HTMLInputElement>(null)

  return (
    <div data-slot="thumbnail-field" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-6">
      <div className="relative flex aspect-video w-66 items-center justify-center overflow-hidden rounded-[var(--radius-3)] bg-input-background">
        {url ? (
          // Presigned storage URL: expires, so it bypasses the image optimizer.
          <Image
            src={url}
            alt="Current thumbnail"
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <ImageIcon className="size-8 text-muted-foreground" />
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Thumbnail file"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Cleared so that choosing the same file again fires a new change.
          event.target.value = ""
          if (file) onSelect(file)
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={uploading}
        onClick={() => input.current?.click()}
      >
        <UploadIcon />
        {uploading ? "Uploading..." : "Change Thumbnail"}
      </Button>
      </div>
      <div role="alert">
        <FieldError message={error} />
      </div>
    </div>
  )
}

export { ThumbnailField }
