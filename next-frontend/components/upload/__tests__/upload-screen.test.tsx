// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { UploadScreen } from "@/components/upload/upload-screen"
import { useUpload } from "@/components/upload/use-upload"
import { buildVideo, CATEGORIES } from "@/mocks/factories/videos"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/upload",
}))
// The upload itself has its own integration test; here only its state matters.
vi.mock("@/components/upload/use-upload", () => ({ useUpload: vi.fn() }))

const state = (values: Partial<ReturnType<typeof useUpload>>) =>
  vi.mocked(useUpload).mockReturnValue({
    phase: "uploading",
    fileName: "clip.mp4",
    percent: 40,
    publicId: "abc",
    errorCode: null,
    interrupted: null,
    start: vi.fn(),
    retry: vi.fn(),
    cancel: vi.fn(),
    discard: vi.fn(),
    reset: vi.fn(),
    ...values,
  })

const stubFetch = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      Response.json(url === "/api/categories" ? CATEGORIES : buildVideo({ title: "clip" }))
    )
  )

afterEach(() => vi.unstubAllGlobals())

describe("UploadScreen", () => {
  it("shows the editor beside the progress once the video exists", async () => {
    stubFetch()
    state({})
    render(<UploadScreen />)

    expect(await screen.findByRole("textbox", { name: "Title" })).toHaveValue("clip")
    expect(screen.getByText("Uploading... 40%")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })

  it("shows only the drop zone before there is a video", () => {
    stubFetch()
    state({ phase: "idle", publicId: null })
    render(<UploadScreen />)

    expect(screen.getByRole("button", { name: "Select files" })).toBeInTheDocument()
    expect(screen.queryByRole("textbox", { name: "Title" })).toBeNull()
  })
})
