// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ThumbnailField } from "@/components/videos/thumbnail-field"

const png = new File(["x"], "cover.png", { type: "image/png" })

describe("ThumbnailField", () => {
  it("shows the current thumbnail", () => {
    render(<ThumbnailField url="http://storage.test/t.jpg" onSelect={vi.fn()} />)

    expect(screen.getByRole("img", { name: "Current thumbnail" })).toHaveAttribute(
      "src",
      "http://storage.test/t.jpg"
    )
    expect(screen.getByRole("button", { name: "Change Thumbnail" })).toBeEnabled()
  })

  it("shows the error and no image when there is no thumbnail", () => {
    render(<ThumbnailField url={null} error="Too large" onSelect={vi.fn()} />)

    expect(screen.queryByRole("img")).toBeNull()
    expect(screen.getByRole("alert")).toHaveTextContent("Too large")
  })

  it("hands over the chosen file, also when chosen twice", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<ThumbnailField url={null} onSelect={onSelect} />)
    const input = screen.getByLabelText("Thumbnail file")
    await user.upload(input, png)
    await user.upload(input, png)

    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenCalledWith(png)
  })

  it("blocks the button while uploading", () => {
    render(<ThumbnailField url={null} uploading onSelect={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Uploading..." })).toBeDisabled()
  })
})
