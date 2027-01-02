// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { VideoPlayer } from "@/components/watch/video-player"

const SRC = "http://storage.test/watch/abc/video"

// Media Chrome listens to the track lists and iterates them; jsdom has neither.
beforeEach(() => {
  for (const list of ["textTracks", "audioTracks"]) {
    const tracks = Object.assign([], {
      addEventListener() {},
      removeEventListener() {},
    })
    Object.defineProperty(HTMLMediaElement.prototype, list, {
      configurable: true,
      get: () => tracks,
    })
  }
})

const renderPlayer = () =>
  render(<VideoPlayer publicId="abc" src={SRC} title="My video" />)

describe("VideoPlayer", () => {
  it("offers the approved controls and no other", () => {
    const { container } = renderPlayer()

    const bar = container.querySelector("media-control-bar")!
    expect(Array.from(bar.children, (control) => control.localName)).toEqual([
      "media-play-button",
      "media-mute-button",
      "media-volume-range",
      "media-time-range",
      "media-time-display",
      "media-fullscreen-button",
    ])
    expect(container.querySelector("media-loading-indicator")).not.toBeNull()
  })

  it("plays the received file", () => {
    renderPlayer()

    expect(screen.getByLabelText("My video")).toHaveAttribute("src", SRC)
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("says so and offers a reload when the file cannot be played", () => {
    renderPlayer()

    fireEvent.error(screen.getByLabelText("My video"))

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This video can't be played. Reload the page."
    )
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument()
  })

  it("counts a single view, on the first play", () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal("fetch", fetch)
    renderPlayer()
    const video = screen.getByLabelText("My video")
    expect(fetch).not.toHaveBeenCalled()

    fireEvent.play(video)
    fireEvent.pause(video)
    fireEvent.play(video)

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith("/api/watch/abc/views", {
      method: "POST",
    })
    vi.unstubAllGlobals()
  })

  it("keeps playing when the view cannot be counted", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("offline"))
    vi.stubGlobal("fetch", fetch)
    renderPlayer()

    fireEvent.play(screen.getByLabelText("My video"))
    await Promise.resolve()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("alert")).toBeNull()
    vi.unstubAllGlobals()
  })
})
