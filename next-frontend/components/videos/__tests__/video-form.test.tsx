// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, describe, expect, it, vi } from "vitest"

import { VideoForm } from "@/components/videos/video-form"

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
})

type Props = React.ComponentProps<typeof VideoForm>

const setup = (props: Partial<Props> = {}) => {
  const handlers = {
    onSave: vi.fn().mockResolvedValue(true),
    onPublish: vi.fn().mockResolvedValue(undefined),
    onUnpublish: vi.fn().mockResolvedValue(undefined),
  }
  render(
    <VideoForm
      defaultValues={{
        title: "My video",
        description: "",
        categoryId: "",
        visibility: "public",
      }}
      categories={[{ id: "c1", label: "Music" }]}
      videoStatus="ready"
      published={false}
      thumbnail={<p>thumbnail</p>}
      {...handlers}
      {...props}
    />
  )
  return { user: userEvent.setup(), ...handlers }
}

const button = (name: string) => screen.getByRole("button", { name })

const chooseMusic = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("combobox", { name: "Category" }))
  await user.click(screen.getByRole("option", { name: "Music" }))
}

describe("VideoForm", () => {
  it("shows the current values", () => {
    setup()

    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("My video")
    expect(screen.getByRole("radio", { name: "Public" })).toBeChecked()
    expect(screen.getByText("thumbnail")).toBeInTheDocument()
    expect(button("Discard changes")).toBeDisabled()
  })

  it.each([
    ["ready", "To publish, choose a category."],
    ["processing", "Processing is not finished yet."],
    ["failed", "Processing failed"],
  ])("blocks Publish and says why (%s)", (videoStatus, reason) => {
    setup({ videoStatus })

    expect(button("Publish")).toBeDisabled()
    expect(screen.getByText(reason, { exact: false })).toBeInTheDocument()
  })

  it("saves what was typed and chosen", async () => {
    const { user, onSave } = setup()
    await user.type(screen.getByRole("textbox", { name: "Description" }), "About")
    await chooseMusic(user)
    await user.click(screen.getByRole("radio", { name: "Unlisted" }))
    await user.click(button("Save Changes"))

    expect(onSave).toHaveBeenCalledWith({
      title: "My video",
      description: "About",
      categoryId: "c1",
      visibility: "unlisted",
    })
  })

  it("saves the pending changes before publishing", async () => {
    const { user, onSave, onPublish } = setup()
    await chooseMusic(user)
    await user.click(button("Publish"))

    expect(onSave).toHaveBeenCalledOnce()
    expect(onPublish).toHaveBeenCalledOnce()
    expect(onSave.mock.invocationCallOrder[0]).toBeLessThan(
      onPublish.mock.invocationCallOrder[0]
    )
  })

  it("does not publish when saving fails", async () => {
    const onSave = vi.fn().mockResolvedValue(false)
    const { user, onPublish } = setup({ onSave })
    await chooseMusic(user)
    await user.click(button("Publish"))

    expect(onPublish).not.toHaveBeenCalled()
  })

  it("does not send an empty title", async () => {
    const { user, onSave } = setup()
    await user.clear(screen.getByRole("textbox", { name: "Title" }))
    await user.click(button("Save Changes"))

    expect(screen.getByText("Enter a title")).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it("discards unsaved changes", async () => {
    const { user } = setup()
    const title = screen.getByRole("textbox", { name: "Title" })
    await user.type(title, " edited")
    await user.click(button("Discard changes"))

    expect(title).toHaveValue("My video")
  })

  it("offers Unpublish on a published video and shows the messages", async () => {
    const { user, onUnpublish } = setup({
      published: true,
      notice: "Video published",
      errors: { category: "Unknown category" },
      formError: "Could not save",
    })
    await user.click(button("Unpublish"))

    expect(onUnpublish).toHaveBeenCalledOnce()
    expect(screen.getByRole("status")).toHaveTextContent("Video published")
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save")
    expect(screen.getByText("Unknown category")).toBeInTheDocument()
  })
})
