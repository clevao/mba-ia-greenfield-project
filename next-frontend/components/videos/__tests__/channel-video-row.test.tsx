// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import {
  ChannelVideoRow,
  type ChannelVideoItem,
} from "@/components/videos/channel-video-row"

const video: ChannelVideoItem = {
  public_id: "abc",
  title: "My video",
  description: "About it",
  thumbnail_url: "http://storage.test/t.jpg",
  duration_seconds: 65,
  status: "ready",
  visibility: "public",
  published_at: "2020-01-01T00:00:00.000Z",
  views_count: 1,
  likes_count: 0,
  comments_count: 2,
}

const row = (overrides: Partial<ChannelVideoItem> = {}) =>
  render(
    <ul>
      <ChannelVideoRow video={{ ...video, ...overrides }} />
    </ul>
  )

describe("ChannelVideoRow", () => {
  it("shows the data of a published video and links to the edit page", () => {
    row()

    for (const name of ["Edit My video", "My video"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        "/videos/abc/edit"
      )
    }
    for (const text of ["About it", "1:05", "1 view", "0 likes", "2 comments", "Public", "Published"]) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByText(/years ago/)).toBeInTheDocument()
  })

  it.each([
    ["draft", "Draft"],
    ["ready", "Draft"],
    ["processing", "Processing"],
    ["failed", "Failed"],
  ])("labels an unpublished %s video as %s", (status, label) => {
    row({ status, published_at: null, visibility: "unlisted" })

    expect(screen.getByText(label)).toBeInTheDocument()
    expect(screen.getByText("Unlisted")).toBeInTheDocument()
    expect(screen.queryByText(/ago/)).toBeNull()
  })

  it("shows a placeholder when there is no thumbnail", () => {
    const { container } = row({ thumbnail_url: null })

    expect(
      container.querySelector('[data-slot="thumbnail-placeholder"] svg')
    ).not.toBeNull()
  })
})
