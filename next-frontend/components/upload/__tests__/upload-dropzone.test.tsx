// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { UploadDropzone } from "@/components/upload/upload-dropzone"

afterEach(cleanup)

const file = new File(["a"], "video.mp4")
const other = new File(["b"], "other.mp4")

function setup(props: Partial<React.ComponentProps<typeof UploadDropzone>> = {}) {
  const onFile = vi.fn()
  const onDiscard = vi.fn()
  render(<UploadDropzone onFile={onFile} onDiscard={onDiscard} {...props} />)
  return { onFile, onDiscard }
}

const zone = () => document.querySelector('[data-slot="card"]')!

describe("UploadDropzone", () => {
  it("highlights on drag over and takes only the first dropped file", () => {
    const { onFile } = setup()

    fireEvent.dragOver(zone())
    expect(zone().getAttribute("data-dragging")).toBe("true")

    fireEvent.drop(zone(), { dataTransfer: { files: [file, other] } })
    expect(zone().getAttribute("data-dragging")).toBe("false")
    expect(onFile).toHaveBeenCalledExactlyOnceWith(file)
  })

  it("opens the file dialog from the button and takes the chosen file", () => {
    const { onFile } = setup()
    const input = screen.getByLabelText<HTMLInputElement>("Video file")
    const click = vi.spyOn(input, "click")

    fireEvent.click(screen.getByRole("button", { name: "Select files" }))
    expect(click).toHaveBeenCalled()

    fireEvent.change(input, { target: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
  })

  it("ignores files and disables the button while busy", () => {
    const { onFile } = setup({ busy: true })

    fireEvent.drop(zone(), { dataTransfer: { files: [file] } })

    expect(onFile).not.toHaveBeenCalled()
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Select files" })
        .disabled
    ).toBe(true)
  })

  it.each([
    ["UNSUPPORTED_VIDEO_FORMAT", "not supported"],
    ["VIDEO_TOO_LARGE", "larger than 10 GB"],
    ["EMPTY_FILE", "empty"],
  ])("explains %s without offering a retry", (errorCode, text) => {
    setup({ errorCode })

    expect(screen.getByRole("alert").textContent).toContain(text)
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull()
  })

  it("offers Try again for other errors, with the same file", () => {
    const onFile = vi.fn()
    const { rerender } = render(
      <UploadDropzone onFile={onFile} onDiscard={vi.fn()} />
    )
    fireEvent.drop(zone(), { dataTransfer: { files: [file] } })
    rerender(
      <UploadDropzone onFile={onFile} onDiscard={vi.fn()} errorCode="UNKNOWN" />
    )

    fireEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect(onFile).toHaveBeenCalledTimes(2)
    expect(onFile).toHaveBeenLastCalledWith(file)
  })

  it("asks for the same file of an interrupted upload, or discards it", () => {
    const { onDiscard } = setup({
      interrupted: {
        publicId: "abc",
        fileName: "video.mp4",
        size: 1,
        lastModified: 1,
        partSize: 1,
        partCount: 1,
      },
    })

    expect(screen.getByText(/upload of video.mp4 was interrupted/)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Discard" }))
    expect(onDiscard).toHaveBeenCalled()
  })
})
