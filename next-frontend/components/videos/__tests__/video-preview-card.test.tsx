// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { VideoPreviewCard } from "@/components/videos/video-preview-card"

describe("VideoPreviewCard", () => {
  it("shows the file name when there is one", () => {
    render(<VideoPreviewCard fileName="clip.mp4" thumbnailUrl="http://storage.test/a.jpg" />)

    expect(screen.getByText("Filename")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Thumbnail of clip.mp4" })).toBeInTheDocument()
  })

  it("leaves Filename out without one", () => {
    render(
      <VideoPreviewCard
        thumbnailUrl="http://storage.test/a.jpg"
        duration="1:05"
        quality="1080p HD"
        link="http://app.test/v/abc"
      />
    )

    expect(screen.queryByText("Filename")).toBeNull()
    expect(screen.getByRole("img", { name: "Video thumbnail" })).toBeInTheDocument()
    expect(screen.getByText("http://app.test/v/abc")).toBeInTheDocument()
    expect(screen.getByText("1:05")).toBeInTheDocument()
    expect(screen.getByText("1080p HD")).toBeInTheDocument()
  })
})
