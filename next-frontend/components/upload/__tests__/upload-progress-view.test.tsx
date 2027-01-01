// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { UploadProgressView } from "@/components/upload/upload-progress-view"
import { buildVideo } from "@/mocks/factories/videos"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function setup(props: Partial<React.ComponentProps<typeof UploadProgressView>> = {}) {
  const handlers = {
    onRetry: vi.fn(),
    onCancel: vi.fn(),
    onCheckNow: vi.fn(),
    onUploadAnother: vi.fn(),
  }
  render(
    <UploadProgressView
      phase="uploading"
      fileName="video.mp4"
      percent={42}
      publicId="abc"
      {...handlers}
      {...props}
    />
  )
  return handlers
}

const button = (name: string) => screen.getByRole("button", { name })
const queryButton = (name: string) => screen.queryByRole("button", { name })

describe("UploadProgressView", () => {
  it("shows the percentage while uploading", () => {
    setup()

    expect(screen.getByText("Uploading... 42%")).toBeTruthy()
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("42")
  })

  it("asks for confirmation before cancelling", () => {
    const { onCancel } = setup()

    fireEvent.click(button("Cancel"))
    fireEvent.click(button("Keep uploading"))
    expect(onCancel).not.toHaveBeenCalled()

    fireEvent.click(button("Cancel"))
    fireEvent.click(button("Cancel upload"))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it("offers Retry and Cancel after a part failure", () => {
    const { onRetry } = setup({ phase: "failed", errorCode: "PART_FAILED" })

    fireEvent.click(button("Retry"))

    expect(onRetry).toHaveBeenCalledOnce()
    expect(button("Cancel")).toBeTruthy()
  })

  it("shows processing, and Check again when it takes long", () => {
    const { onCheckNow } = setup({
      phase: "uploaded",
      video: buildVideo(),
      takingLong: true,
    })

    expect(screen.getByText(/taking longer than expected/)).toBeTruthy()
    fireEvent.click(button("Check again"))
    expect(onCheckNow).toHaveBeenCalled()
  })

  it("shows duration and quality when ready", () => {
    const { onUploadAnother } = setup({
      phase: "uploaded",
      video: buildVideo({
        status: "ready",
        duration_seconds: 65,
        width: 1920,
        height: 1080,
      }),
    })

    expect(screen.getByText("1:05")).toBeTruthy()
    expect(screen.getByText("1080p HD")).toBeTruthy()
    fireEvent.click(button("Upload another"))
    expect(onUploadAnother).toHaveBeenCalled()
  })

  it("shows the failure reason", () => {
    setup({
      phase: "uploaded",
      video: buildVideo({
        status: "failed",
        failure_reason: "Unreadable video stream",
      }),
    })

    expect(screen.getByRole("alert").textContent).toContain("Unreadable video stream")
    expect(button("Upload another")).toBeTruthy()
  })

  it("offers only Upload another when the video is gone", () => {
    setup({ phase: "uploaded", errorCode: "VIDEO_NOT_FOUND" })

    expect(screen.getByRole("alert").textContent).toContain("no longer exists")
    expect(queryButton("Cancel")).toBeNull()
    expect(button("Upload another")).toBeTruthy()
  })

  it("copies the link and says Copied for 2 seconds", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    })
    setup()

    await act(async () => void fireEvent.click(button("Copy video link")))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/v/abc`)
    expect(screen.getByText("Copied")).toBeTruthy()

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.queryByText("Copied")).toBeNull()
  })
})
