// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ChannelVideoList } from "@/components/videos/channel-video-list"
import { buildChannelVideo } from "@/mocks/factories/videos"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/my-videos",
}))

afterEach(() => vi.unstubAllGlobals())

const items = [
  buildChannelVideo({ public_id: "newer", title: "Newer" }),
  buildChannelVideo({ public_id: "older", title: "Older" }),
]

const stubPage = (page: object, status = 200) => {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () =>
    Response.json(page, { status })
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("ChannelVideoList", () => {
  it("shows the total and the rows in the API order, linking to the edit screen", async () => {
    const fetchMock = stubPage({ items, page: 1, limit: 20, total: 2 })
    render(<ChannelVideoList page={1} />)

    expect(await screen.findByText("2 videos")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Newer" })).toHaveAttribute("href", "/videos/newer/edit")
    expect(screen.getByRole("link", { name: "Edit Older" })).toHaveAttribute("href", "/videos/older/edit")
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Newer")
    expect(screen.queryByRole("navigation", { name: "pagination" })).toBeNull()
    expect(fetchMock.mock.calls[0][0]).toBe("/api/channels/me/videos?page=1")
  })

  it("asks for the page it shows and links the others", async () => {
    const fetchMock = stubPage({ items, page: 2, limit: 20, total: 24 })
    render(<ChannelVideoList page={2} />)

    expect(await screen.findByRole("link", { name: "2" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute("href", "/my-videos")
    expect(fetchMock.mock.calls[0][0]).toBe("/api/channels/me/videos?page=2")
  })

  it("offers the upload when there are no videos", async () => {
    stubPage({ items: [], page: 1, limit: 20, total: 0 })
    render(<ChannelVideoList page={1} />)

    expect(await screen.findByText("No videos yet")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Upload video" })).toHaveAttribute("href", "/upload")
  })

  it("tries again after a failure", async () => {
    stubPage({ error: "VALIDATION_ERROR" }, 400)
    render(<ChannelVideoList page={1} />)
    const retry = await screen.findByRole("button", { name: "Try again" })
    stubPage({ items, page: 1, limit: 20, total: 2 })
    await userEvent.setup().click(retry)

    expect(await screen.findByText("2 videos")).toBeInTheDocument()
  })
})
