// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { VideoCard } from "@/components/videos/video-card"

const video = {
  public_id: "abc",
  title: "My video",
  thumbnail_url: null,
  duration_seconds: 3661,
  published_at: "2020-01-01T00:00:00.000Z",
}

describe("VideoCard", () => {
  it("shows title, channel, duration and age, and links to the watch page", () => {
    render(<VideoCard video={video} channelName="My channel" />)

    expect(screen.getByRole("link")).toHaveAttribute("href", "/v/abc")
    expect(screen.getByRole("heading", { name: "My video" })).toBeInTheDocument()
    expect(screen.getByText("My channel")).toBeInTheDocument()
    expect(screen.getByText("1:01:01")).toBeInTheDocument()
    expect(screen.getByText(/years ago/)).toBeInTheDocument()
  })
})
