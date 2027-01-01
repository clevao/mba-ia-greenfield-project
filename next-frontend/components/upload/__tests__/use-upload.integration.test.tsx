// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useUpload } from "@/components/upload/use-upload"
import { resumeStore } from "@/lib/upload/resume-store"
import { server } from "@/mocks/server"

const { putPart } = vi.hoisted(() => ({ putPart: vi.fn() }))

// jsdom has no storage to PUT to; the BFF routes are faked with MSW below.
vi.mock("@/lib/upload/put-part", async (original) => ({
  ...(await original<typeof import("@/lib/upload/put-part")>()),
  putPart,
}))

const file = () => new File(["abc"], "video.mp4", { lastModified: 1 })
const aborted: string[] = []

beforeEach(() => {
  localStorage.clear()
  aborted.length = 0
  putPart.mockReset().mockResolvedValue('"e1"')
  server.use(
    http.post("*/api/videos", () =>
      HttpResponse.json(
        {
          public_id: "video",
          status: "draft",
          part_size: 10,
          part_count: 1,
          parts: [{ part_number: 1, url: "http://storage.test/1" }],
          expires_at: "2099-01-01T00:00:00.000Z",
        },
        { status: 201 }
      )
    ),
    http.post("*/api/videos/video/upload/complete", () =>
      HttpResponse.json({ public_id: "video", status: "processing" }, { status: 202 })
    ),
    http.delete("*/api/videos/video/upload", () => {
      aborted.push("video")
      return new HttpResponse(null, { status: 204 })
    })
  )
})

const leaveIsBlocked = () => {
  const event = new Event("beforeunload", { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe("useUpload", () => {
  it("goes from idle to uploaded, warning only while sending", async () => {
    let finish!: (etag: string) => void
    putPart.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { result } = renderHook(() => useUpload())
    expect(result.current.phase).toBe("idle")
    expect(leaveIsBlocked()).toBe(false)

    act(() => void result.current.start(file()))
    await waitFor(() => expect(result.current.phase).toBe("uploading"))
    expect(leaveIsBlocked()).toBe(true)
    expect(resumeStore.load()?.publicId).toBe("video")

    await act(async () => finish('"e1"'))
    await waitFor(() => expect(result.current.phase).toBe("uploaded"))
    expect(result.current.percent).toBe(100)
    expect(leaveIsBlocked()).toBe(false)
    expect(resumeStore.load()).toBeNull()
  })

  it("keeps an invalid file in idle and creates no draft", async () => {
    const { result } = renderHook(() => useUpload())

    await act(() => result.current.start(new File(["a"], "notes.txt")))

    expect(result.current.phase).toBe("idle")
    expect(result.current.errorCode).toBe("UNSUPPORTED_VIDEO_FORMAT")
    expect(putPart).not.toHaveBeenCalled()
  })

  it("reports a draft creation error in idle", async () => {
    server.use(
      http.post("*/api/videos", () =>
        HttpResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      )
    )
    const { result } = renderHook(() => useUpload())

    await act(() => result.current.start(file()))

    expect(result.current.phase).toBe("idle")
    expect(result.current.errorCode).toBe("UNAUTHORIZED")
  })

  it("cancel aborts the upload on the server and returns to idle", async () => {
    putPart.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useUpload())
    act(() => void result.current.start(file()))
    await waitFor(() => expect(result.current.phase).toBe("uploading"))

    await act(() => result.current.cancel())

    expect(result.current.phase).toBe("idle")
    expect(result.current.interrupted).toBeNull()
    expect(aborted).toEqual(["video"])
  })

  it("offers an interrupted upload and resumes it with the same file", async () => {
    resumeStore.save({
      publicId: "video",
      fileName: "video.mp4",
      size: 3,
      lastModified: 1,
      partSize: 10,
      partCount: 1,
    })
    server.use(
      http.get("*/api/videos/video/upload/parts", () =>
        HttpResponse.json({
          parts: [{ part_number: 1, etag: '"e1"', size_bytes: 3 }],
        })
      )
    )
    const { result } = renderHook(() => useUpload())
    expect(result.current.interrupted?.fileName).toBe("video.mp4")

    await act(() => result.current.start(file()))

    expect(result.current.phase).toBe("uploaded")
    expect(putPart).not.toHaveBeenCalled()
  })
})
