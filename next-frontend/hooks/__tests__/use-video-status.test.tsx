// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useVideoStatus } from "@/hooks/use-video-status"
import { uploadApi, UploadApiError } from "@/lib/upload/api"
import { buildVideo } from "@/mocks/factories/videos"

const video = vi.spyOn(uploadApi, "video")

beforeEach(() => {
  vi.useFakeTimers()
  video.mockReset()
  video.mockResolvedValue(buildVideo())
})
afterEach(() => vi.useRealTimers())

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

describe("useVideoStatus", () => {
  it.each(["ready", "failed"])("stops polling on %s", async (status) => {
    video.mockResolvedValueOnce(buildVideo())
    video.mockResolvedValue(buildVideo({ status }))
    const { result } = renderHook(() => useVideoStatus("abc"))

    await advance(0)
    await advance(3000)
    expect(result.current.video?.status).toBe(status)

    await advance(30_000)
    expect(video).toHaveBeenCalledTimes(2)
  })

  it("flags a long processing after 10 minutes, stops, and checks on demand", async () => {
    const { result } = renderHook(() => useVideoStatus("abc"))

    await advance(10 * 60 * 1000 + 3000)
    expect(result.current.takingLong).toBe(true)
    const calls = video.mock.calls.length
    await advance(30_000)
    expect(video).toHaveBeenCalledTimes(calls)

    video.mockResolvedValue(buildVideo({ status: "ready" }))
    await act(() => result.current.checkNow())
    expect(result.current.video?.status).toBe("ready")
    expect(result.current.takingLong).toBe(false)
  })

  it("keeps trying after a passing error and stops on 404", async () => {
    video.mockRejectedValueOnce(new Error("network"))
    video.mockRejectedValue(new UploadApiError("VIDEO_NOT_FOUND", 404))
    const { result } = renderHook(() => useVideoStatus("abc"))

    await advance(0)
    await advance(3000)
    expect(result.current.errorCode).toBe("VIDEO_NOT_FOUND")

    await advance(30_000)
    expect(video).toHaveBeenCalledTimes(2)
  })

  it("stops on unmount and does nothing without a video", async () => {
    const idle = renderHook(() => useVideoStatus(null))
    await advance(10_000)
    expect(video).not.toHaveBeenCalled()
    idle.unmount()

    const { unmount } = renderHook(() => useVideoStatus("abc"))
    await advance(0)
    unmount()
    await advance(30_000)
    expect(video).toHaveBeenCalledTimes(1)
  })
})
