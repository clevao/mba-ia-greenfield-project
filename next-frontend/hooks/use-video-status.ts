"use client"

import * as React from "react"

import type { Video } from "@/lib/api/contracts"
import { uploadApi, UploadApiError } from "@/lib/upload/api"

export const POLL_INTERVAL_MS = 3000
export const POLL_TIMEOUT_MS = 10 * 60 * 1000

type State = {
  publicId: string | null
  video: Video | null
  errorCode: string | null
  takingLong: boolean
}

const initial = (publicId: string | null): State => ({
  publicId,
  video: null,
  errorCode: null,
  takingLong: false,
})

const isFinal = (video: Video) =>
  video.status === "ready" || video.status === "failed"

/** Follows a video until it is ready or failed (TD-04). */
function useVideoStatus(publicId: string | null) {
  const [state, setState] = React.useState<State>(() => initial(publicId))

  // Another video: drop what was known about the previous one during render.
  if (state.publicId !== publicId) {
    setState(initial(publicId))
  }

  React.useEffect(() => {
    if (!publicId) return

    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    const deadline = Date.now() + POLL_TIMEOUT_MS

    const poll = async () => {
      try {
        const video = await uploadApi.video(publicId)
        if (stopped) return
        setState((current) => ({ ...current, video }))
        if (isFinal(video)) return
      } catch (error) {
        if (stopped) return
        // Anything else is taken as passing and tried again.
        if (
          error instanceof UploadApiError &&
          (error.status === 401 || error.status === 404)
        ) {
          setState((current) => ({ ...current, errorCode: error.code }))
          return
        }
      }

      if (Date.now() >= deadline) {
        setState((current) => ({ ...current, takingLong: true }))
        return
      }
      timer = setTimeout(poll, POLL_INTERVAL_MS)
    }

    void poll()

    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [publicId])

  const checkNow = React.useCallback(async () => {
    if (!publicId) return
    try {
      const video = await uploadApi.video(publicId)
      setState((current) =>
        current.publicId === publicId
          ? { ...current, video, takingLong: !isFinal(video) }
          : current
      )
    } catch (error) {
      if (error instanceof UploadApiError) {
        setState((current) => ({ ...current, errorCode: error.code }))
      }
    }
  }, [publicId])

  const current = state.publicId === publicId ? state : initial(publicId)

  return {
    video: current.video,
    errorCode: current.errorCode,
    takingLong: current.takingLong,
    checkNow,
  }
}

export { useVideoStatus }
