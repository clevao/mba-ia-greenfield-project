"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { LoadError } from "@/components/layout/load-error"
import { Skeleton } from "@/components/layout/skeleton"
import { ThumbnailField } from "@/components/videos/thumbnail-field"
import { VideoForm, type VideoFormValues } from "@/components/videos/video-form"
import { useApiResource, type ApiPath } from "@/hooks/use-api-resource"
import type { ApiErrorEnvelope, Categories, Video } from "@/lib/api/contracts"
import { loginPath } from "@/lib/auth/return-to"
import { categoryLabel } from "@/lib/video/categories"
import { isAcceptedThumbnail, THUMBNAIL_ERROR } from "@/lib/video/thumbnail"

const SAVE_FAILED = "Could not save your changes. Try again."

type FieldErrors = { title?: string; description?: string; category?: string }

type Outcome =
  | { ok: true; video: Video }
  | { ok: false; code: string; messages: string[] }

type VideoEditorProps = {
  publicId: string
  /** What the status polling knows; newer than what the editor loaded. */
  liveVideo?: Video | null
  onThumbnailChange?: (url: string | null) => void
  /** Shown beside the form, with the video as it is now. */
  aside?: (video: Video) => React.ReactNode
}

/** Loads one own video and wires the form to the BFF (TD-04, TD-05). */
function VideoEditor({
  publicId,
  liveVideo,
  onThumbnailChange,
  aside,
}: VideoEditorProps) {
  const router = useRouter()
  const pathname = usePathname()
  const path: ApiPath = `/api/videos/${encodeURIComponent(publicId)}`
  const loaded = useApiResource<Video>(path)
  const categories = useApiResource<Categories>("/api/categories")

  // Answers of the writes: newer than what was loaded.
  const [saved, setSaved] = React.useState<Video | null>(null)
  const [thumbnail, setThumbnail] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)
  const [thumbnailError, setThumbnailError] = React.useState<string>()
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [formError, setFormError] = React.useState<string>()
  const [notice, setNotice] = React.useState<string>()

  if (loaded.errorCode === "VIDEO_NOT_FOUND") {
    return (
      <div className="flex flex-col items-start gap-3">
        <h2 className="text-h2">Video not found</h2>
        <Link href="/my-videos" className="text-body-md text-link underline">
          Your videos
        </Link>
      </div>
    )
  }

  if (loaded.status === "error" || categories.status === "error") {
    return (
      <LoadError
        onRetry={() => {
          loaded.reload()
          categories.reload()
        }}
      />
    )
  }

  if (!loaded.data || !categories.data) {
    return <Skeleton className="h-96 w-full" />
  }

  const own = saved ?? loaded.data
  const video: Video = {
    ...own,
    status: liveVideo?.status ?? own.status,
    duration_seconds: liveVideo?.duration_seconds ?? own.duration_seconds,
    width: liveVideo?.width ?? own.width,
    height: liveVideo?.height ?? own.height,
    thumbnail_url:
      thumbnail ?? liveVideo?.thumbnail_url ?? own.thumbnail_url,
  }

  const send = async (url: string, init: RequestInit): Promise<Outcome> => {
    try {
      const response = await fetch(url, init)
      if (response.ok) {
        return { ok: true, video: (await response.json()) as Video }
      }
      if (response.status === 401) {
        router.push(loginPath(pathname + window.location.search))
      }
      const body = (await response
        .json()
        .catch(() => null)) as ApiErrorEnvelope | null
      return {
        ok: false,
        code: body?.error ?? "UNKNOWN",
        messages: [body?.message ?? []].flat(),
      }
    } catch {
      return { ok: false, code: "NETWORK_ERROR", messages: [] }
    }
  }

  const clearMessages = () => {
    setFieldErrors({})
    setFormError(undefined)
    setNotice(undefined)
  }

  const showFailure = (code: string, messages: string[], fallback: string) => {
    if (code === "CATEGORY_NOT_FOUND") {
      setFieldErrors({ category: "This category is not available anymore." })
      return
    }
    if (code === "VIDEO_NOT_PUBLISHABLE") {
      setFormError("This video can't be published yet.")
      return
    }
    if (code === "VIDEO_NOT_FOUND") {
      setFormError("This video no longer exists.")
      return
    }
    if (code === "VALIDATION_ERROR") {
      const about = (field: string) =>
        messages.find((message) => message.startsWith(field))
      setFieldErrors({
        title: about("title"),
        description: about("description"),
        category: about("category_id"),
      })
    }
    setFormError(fallback)
  }

  const save = async (values: VideoFormValues) => {
    clearMessages()
    const result = await send(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: values.title,
        description: values.description || null,
        category_id: values.categoryId || null,
        visibility: values.visibility,
      }),
    })
    if (!result.ok) {
      showFailure(result.code, result.messages, SAVE_FAILED)
      return false
    }
    setSaved(result.video)
    setNotice("Changes saved")
    return true
  }

  const setPublication = async (method: "PUT" | "DELETE") => {
    clearMessages()
    const result = await send(`${path}/publication`, { method })
    if (!result.ok) {
      showFailure(
        result.code,
        result.messages,
        method === "PUT"
          ? "Could not publish your video. Try again."
          : "Could not unpublish your video. Try again."
      )
      return
    }
    setSaved(result.video)
    setNotice(method === "PUT" ? "Video published" : "Video moved to draft")
  }

  const sendThumbnail = async (file: File) => {
    setThumbnailError(undefined)
    if (!isAcceptedThumbnail(file)) {
      setThumbnailError(THUMBNAIL_ERROR)
      return
    }
    const body = new FormData()
    body.append("file", file)
    setUploading(true)
    const result = await send(`${path}/thumbnail`, { method: "PUT", body })
    setUploading(false)
    if (!result.ok) {
      setThumbnailError(
        result.code === "VALIDATION_ERROR" ||
          result.code === "THUMBNAIL_TOO_LARGE"
          ? THUMBNAIL_ERROR
          : "Could not change the thumbnail. Try again."
      )
      return
    }
    setThumbnail(result.video.thumbnail_url)
    onThumbnailChange?.(result.video.thumbnail_url)
  }

  const form = (
    <VideoForm
      key={publicId}
      defaultValues={{
        title: loaded.data.title,
        description: loaded.data.description ?? "",
        categoryId: loaded.data.category?.id ?? "",
        visibility:
          loaded.data.visibility === "unlisted" ? "unlisted" : "public",
      }}
      categories={categories.data.map((category) => ({
        id: category.id,
        label: categoryLabel(category.name),
      }))}
      videoStatus={video.status}
      published={Boolean(video.published_at)}
      onSave={save}
      onPublish={() => setPublication("PUT")}
      onUnpublish={() => setPublication("DELETE")}
      thumbnail={
        <ThumbnailField
          url={video.thumbnail_url}
          error={thumbnailError}
          uploading={uploading}
          onSelect={sendThumbnail}
        />
      }
      errors={fieldErrors}
      notice={notice}
      formError={formError}
    />
  )

  if (!aside) return form

  return (
    <div className="flex flex-wrap items-start gap-16">
      <div className="min-w-0 flex-1">{form}</div>
      {aside(video)}
    </div>
  )
}

export { VideoEditor }
