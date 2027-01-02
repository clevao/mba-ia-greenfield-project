// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { VideoEditor } from "@/components/videos/video-editor"
import { buildVideo, CATEGORIES } from "@/mocks/factories/videos"

const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/videos/abc/edit",
}))

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const draft = buildVideo({
  public_id: "abc",
  title: "My video",
  status: "ready",
  thumbnail_url: "http://storage.test/old.jpg",
})
const complete = { ...draft, category: CATEGORIES[0] }

type Answer = () => Response
const failure = (status: number, error: string, message: string | string[] = error): Answer =>
  () => Response.json({ statusCode: status, error, message }, { status })

/** Answers by "METHOD path"; reads succeed unless overridden. */
const stubFetch = (answers: Record<string, Answer> = {}, video = complete) => {
  const routes: Record<string, Answer> = {
    "GET /api/videos/abc": () => Response.json(video),
    "GET /api/categories": () => Response.json(CATEGORIES),
    "PATCH /api/videos/abc": () => Response.json(video),
    ...answers,
  }
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
    routes[`${init?.method ?? "GET"} ${url}`]()
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const button = (name: string) => screen.getByRole("button", { name })
const title = () => screen.getByRole("textbox", { name: "Title" })

const open = async (props: Partial<React.ComponentProps<typeof VideoEditor>> = {}) => {
  render(<VideoEditor publicId="abc" {...props} />)
  await screen.findByRole("textbox", { name: "Title" })
  // Lets a file outside `accept` through, as "All files" does in a browser.
  return userEvent.setup({ applyAccept: false })
}

const upload = (user: ReturnType<typeof userEvent.setup>, file: File) =>
  user.upload(screen.getByLabelText("Thumbnail file"), file)

const png = new File(["x"], "cover.png", { type: "image/png" })

describe("VideoEditor", () => {
  it("opens with the current data and English category names", async () => {
    stubFetch()
    await open()

    expect(title()).toHaveValue("My video")
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveTextContent("Music")
  })

  it("saves title, description, category and visibility", async () => {
    const fetchMock = stubFetch()
    const user = await open()
    await user.type(screen.getByRole("textbox", { name: "Description" }), "About")
    await user.click(screen.getByRole("radio", { name: "Unlisted" }))
    await user.click(button("Save Changes"))

    expect(await screen.findByText("Changes saved")).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === "PATCH")!
    expect(JSON.parse(init!.body as string)).toEqual({
      title: "My video",
      description: "About",
      category_id: CATEGORIES[0].id,
      visibility: "unlisted",
    })
  })

  it("publishes and unpublishes, switching the button", async () => {
    stubFetch({
      "PUT /api/videos/abc/publication": () =>
        Response.json({ ...complete, published_at: "2026-12-01T00:00:00.000Z" }),
      "DELETE /api/videos/abc/publication": () => Response.json(complete),
    })
    const user = await open()

    await user.click(button("Publish"))
    expect(await screen.findByText("Video published")).toBeInTheDocument()

    await user.click(button("Unpublish"))
    expect(await screen.findByText("Video moved to draft")).toBeInTheDocument()
    expect(button("Publish")).toBeEnabled()
  })

  it("follows the polled status without losing what was typed", async () => {
    stubFetch({}, { ...complete, status: "draft" })
    const { rerender } = render(<VideoEditor publicId="abc" />)
    const user = userEvent.setup()
    await user.type(await screen.findByRole("textbox", { name: "Title" }), " edited")
    expect(button("Publish")).toBeDisabled()

    rerender(<VideoEditor publicId="abc" liveVideo={{ ...draft, status: "ready" }} />)

    expect(button("Publish")).toBeEnabled()
    expect(title()).toHaveValue("My video edited")
  })

  it("sends a valid thumbnail at once and reports the new one", async () => {
    stubFetch({
      "PUT /api/videos/abc/thumbnail": () =>
        Response.json({ ...complete, thumbnail_url: "http://storage.test/new.jpg" }),
    })
    const onThumbnailChange = vi.fn()
    const user = await open({ onThumbnailChange })
    await upload(user, png)

    await waitFor(() =>
      expect(onThumbnailChange).toHaveBeenCalledWith("http://storage.test/new.jpg")
    )
    expect(screen.getByRole("img", { name: "Current thumbnail" })).toHaveAttribute(
      "src",
      "http://storage.test/new.jpg"
    )
  })

  it("does not send an invalid thumbnail and keeps the current one", async () => {
    const fetchMock = stubFetch()
    const user = await open()
    await upload(user, new File(["x"], "notes.txt", { type: "text/plain" }))

    expect(screen.getByText(/JPEG, PNG or WebP/)).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Current thumbnail" })).toHaveAttribute(
      "src",
      "http://storage.test/old.jpg"
    )
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith("/thumbnail"))).toBe(false)
  })

  it.each(["VALIDATION_ERROR", "THUMBNAIL_TOO_LARGE"])(
    "shows %s of the thumbnail below it",
    async (code) => {
      stubFetch({ "PUT /api/videos/abc/thumbnail": failure(413, code) })
      const user = await open()
      await upload(user, png)

      expect(await screen.findByText(/JPEG, PNG or WebP/)).toBeInTheDocument()
    }
  )

  it.each([
    ["CATEGORY_NOT_FOUND", 400, "CATEGORY_NOT_FOUND", "This category is not available anymore."],
    ["VALIDATION_ERROR", 400, ["title must be shorter"], "title must be shorter"],
    ["INTERNAL_ERROR", 500, "boom", "Could not save your changes. Try again."],
  ])("maps %s on save and keeps the typed text", async (code, status, message, shown) => {
    stubFetch({ "PATCH /api/videos/abc": failure(status, code, message) })
    const user = await open()
    await user.type(title(), " edited")
    await user.click(button("Save Changes"))

    expect(await screen.findByText(shown)).toBeInTheDocument()
    expect(title()).toHaveValue("My video edited")
  })

  it("shows VIDEO_NOT_PUBLISHABLE near the buttons", async () => {
    stubFetch({
      "PUT /api/videos/abc/publication": failure(409, "VIDEO_NOT_PUBLISHABLE"),
    })
    const user = await open()
    await user.click(button("Publish"))

    expect(await screen.findByText("This video can't be published yet.")).toBeInTheDocument()
  })

  it("goes to login when the session is gone", async () => {
    stubFetch({ "PATCH /api/videos/abc": failure(401, "UNAUTHORIZED") })
    const user = await open()
    await user.click(button("Save Changes"))

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/login?returnTo=/videos/abc/edit")
    )
  })

  it("says when the video does not exist", async () => {
    stubFetch({ "GET /api/videos/abc": failure(404, "VIDEO_NOT_FOUND") })
    render(<VideoEditor publicId="abc" />)

    expect(await screen.findByText("Video not found")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Your videos" })).toHaveAttribute("href", "/my-videos")
  })

  it("offers to try again when loading fails", async () => {
    let fail = true
    stubFetch({
      "GET /api/categories": () =>
        fail ? Response.json({ error: "X" }, { status: 500 }) : Response.json(CATEGORIES),
    })
    render(<VideoEditor publicId="abc" />)
    const retry = await screen.findByRole("button", { name: "Try again" })
    fail = false
    await userEvent.setup().click(retry)

    expect(await screen.findByRole("textbox", { name: "Title" })).toBeInTheDocument()
  })
})
