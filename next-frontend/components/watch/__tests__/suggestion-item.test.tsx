// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { SuggestionItem } from "@/components/watch/suggestion-item"
import { SuggestionList } from "@/components/watch/suggestion-list"
import { buildWatchSuggestion } from "@/mocks/factories/videos"

const video = buildWatchSuggestion({
  public_id: "abc",
  title: "Next one",
  duration_seconds: 3661,
  views_count: 1,
  published_at: "2020-01-01T00:00:00.000Z",
})

describe("SuggestionItem", () => {
  it("shows title, channel, duration, views and age, and links to the video", () => {
    render(<SuggestionItem video={video} />)

    expect(screen.getByRole("link")).toHaveAttribute("href", "/v/abc")
    expect(screen.getByRole("heading", { name: "Next one" })).toBeInTheDocument()
    expect(screen.getByText("Mock Channel")).toBeInTheDocument()
    expect(screen.getByText("1:01:01")).toBeInTheDocument()
    expect(screen.getByText(/^1 view • .* years ago$/)).toBeInTheDocument()
  })

  it("renders without a thumbnail", () => {
    const { container } = render(
      <SuggestionItem video={{ ...video, thumbnail_url: null }} />
    )

    expect(container.querySelector("img")).toBeNull()
    expect(screen.getByRole("link")).toHaveAttribute("href", "/v/abc")
  })

  it("renders nothing for an empty list", () => {
    const { container } = render(<SuggestionList videos={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
