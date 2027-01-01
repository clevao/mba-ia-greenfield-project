"use client"

import * as React from "react"

import { uploadApi, UploadApiError } from "@/lib/upload/api"
import { resumeStore, type ResumeRecord } from "@/lib/upload/resume-store"
import { createUploader, PartUploadError } from "@/lib/upload/uploader"
import { validateFile } from "@/lib/upload/validate-file"

export type UploadPhase =
  /** Drop zone. */
  | "idle"
  /** Drop zone, waiting for the draft. */
  | "creating"
  /** Parts are being sent. */
  | "uploading"
  /** Sending stopped; retry or cancel. */
  | "failed"
  /** Sending is over: the video status is what matters now. */
  | "uploaded"

export type UploadState = {
  phase: UploadPhase
  fileName: string
  percent: number
  publicId: string | null
  errorCode: string | null
}

const IDLE: UploadState = {
  phase: "idle",
  fileName: "",
  percent: 0,
  publicId: null,
  errorCode: null,
}

const codeOf = (error: unknown) =>
  error instanceof UploadApiError
    ? error.code
    : error instanceof PartUploadError
      ? "PART_FAILED"
      : "UNKNOWN"

// The record only changes through this hook or a reload, so nothing to listen to.
const subscribe = () => () => {}
const readRecord = () => JSON.stringify(resumeStore.load())
const noRecord = () => "null"

/** The page's single upload (TD-03). */
function useUpload() {
  const [state, setState] = React.useState<UploadState>(IDLE)
  const uploader = React.useRef<ReturnType<typeof createUploader> | null>(null)
  // Bumped whenever the running upload is given up, to ignore its late events.
  const generation = React.useRef(0)

  const storedRecord = React.useSyncExternalStore(subscribe, readRecord, noRecord)
  const interrupted =
    state.phase === "idle"
      ? (JSON.parse(storedRecord) as ResumeRecord | null)
      : null

  const patch = React.useCallback(
    (values: Partial<UploadState>) =>
      setState((current) => ({ ...current, ...values })),
    []
  )

  const run = React.useCallback(async () => {
    const current = generation.current
    const active = uploader.current
    if (!active) return

    patch({ phase: "uploading", errorCode: null })
    try {
      await active.start()
      if (current !== generation.current) return
      patch({ phase: "uploaded", percent: 100 })
    } catch (error) {
      if (current !== generation.current) return
      const code = codeOf(error)
      // Already past uploading (completed elsewhere): show the video instead.
      patch(
        code === "INVALID_UPLOAD_STATE" || code === "VIDEO_NOT_FOUND"
          ? { phase: "uploaded", errorCode: code }
          : { phase: "failed", errorCode: code }
      )
    }
  }, [patch])

  const start = React.useCallback(
    async (file: File) => {
      const current = ++generation.current
      uploader.current?.abort()

      const validation = validateFile(file)
      if (!validation.ok) {
        setState({ ...IDLE, errorCode: validation.error })
        return
      }

      const record = resumeStore.load()
      const onProgress = (percent: number) => {
        if (current === generation.current) patch({ percent })
      }

      if (record && resumeStore.matches(record, file)) {
        setState({ ...IDLE, fileName: file.name, publicId: record.publicId })
        uploader.current = createUploader({
          file,
          target: record,
          resume: true,
          onProgress,
        })
        await run()
        return
      }

      setState({ ...IDLE, phase: "creating", fileName: file.name })
      try {
        const draft = await uploadApi.create({
          filename: file.name,
          content_type: validation.contentType,
          size_bytes: file.size,
        })
        if (current !== generation.current) return
        uploader.current = createUploader({
          file,
          target: {
            publicId: draft.public_id,
            partSize: draft.part_size,
            partCount: draft.part_count,
          },
          initialUrls: draft,
          onProgress,
        })
        patch({ publicId: draft.public_id })
        await run()
      } catch (error) {
        if (current !== generation.current) return
        setState({ ...IDLE, errorCode: codeOf(error) })
      }
    },
    [patch, run]
  )

  /** Gives up an upload (running or interrupted) and returns to the drop zone. */
  const discard = React.useCallback(async () => {
    const publicId = state.publicId ?? resumeStore.load()?.publicId
    generation.current++
    uploader.current?.abort()
    uploader.current = null
    resumeStore.clear()
    setState(IDLE)
    // Best effort: the draft may already be gone.
    if (publicId) await uploadApi.abort(publicId).catch(() => {})
  }, [state.publicId])

  /** Back to the drop zone without touching the video. */
  const reset = React.useCallback(() => {
    generation.current++
    uploader.current?.abort()
    uploader.current = null
    setState(IDLE)
  }, [])

  React.useEffect(() => {
    if (state.phase !== "uploading") return

    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [state.phase])

  // Leaving the page stops sending; the record allows resuming later.
  React.useEffect(
    () => () => {
      generation.current++
      uploader.current?.abort()
    },
    []
  )

  return { ...state, interrupted, start, retry: run, cancel: discard, discard, reset }
}

export { useUpload }
