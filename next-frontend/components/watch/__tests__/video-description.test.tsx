// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { VideoDescription } from "@/components/watch/video-description"

// jsdom does no layout: the heights say whether the clamped text overflows.
function layout(scrollHeight: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60)
}

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private report: () => void) {}
      observe() {
        this.report()
      }
      disconnect() {}
    }
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("VideoDescription", () => {
  it("expands and collapses a long text", async () => {
    layout(200)
    render(<VideoDescription description={"one\ntwo\nthree\nfour"} />)
    const text = screen.getByText(/one/)
    expect(text).toHaveClass("line-clamp-3")

    const button = screen.getByRole("button", { name: "Show more" })
    expect(button).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(button)

    expect(text).not.toHaveClass("line-clamp-3")
    expect(button).toHaveAccessibleName("Show less")
    expect(button).toHaveAttribute("aria-expanded", "true")

    await userEvent.click(button)
    expect(text).toHaveClass("line-clamp-3")
  })

  it("has no button for a short text", () => {
    layout(60)
    render(<VideoDescription description="short" />)

    expect(screen.getByText("short")).toBeInTheDocument()
    expect(screen.queryByRole("button")).toBeNull()
  })

  it.each([null, ""])("renders nothing without a description (%j)", (value) => {
    const { container } = render(<VideoDescription description={value} />)

    expect(container).toBeEmptyDOMElement()
  })
})
