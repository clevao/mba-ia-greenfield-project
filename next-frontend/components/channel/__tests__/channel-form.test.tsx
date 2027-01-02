// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ChannelForm } from "@/components/channel/channel-form"

const RULE = "Use 1–50 lowercase letters, numbers or _"

const setup = (props: Partial<React.ComponentProps<typeof ChannelForm>> = {}) => {
  const onSave = vi.fn().mockResolvedValue(true)
  render(
    <ChannelForm
      defaultValues={{ nickname: "ana", name: "Ana", description: "" }}
      onSave={onSave}
      {...props}
    />
  )
  return { user: userEvent.setup(), onSave }
}

const handle = () => screen.getByRole("textbox", { name: "Channel handle" })
const save = () => screen.getByRole("button", { name: "Save Changes" })

describe("ChannelForm", () => {
  it("saves the edited values", async () => {
    const { user, onSave } = setup()
    await user.type(screen.getByRole("textbox", { name: "Description" }), "Hi")
    await user.click(save())

    expect(onSave).toHaveBeenCalledWith({
      nickname: "ana",
      name: "Ana",
      description: "Hi",
    })
  })

  it.each(["Bad Handle", "me"])("does not send the handle %s", async (value) => {
    const { user, onSave } = setup()
    await user.clear(handle())
    await user.type(handle(), value)
    await user.click(save())

    expect(screen.getByText(RULE)).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it("shows the server messages and warns about old links", () => {
    setup({
      errors: { nickname: "This handle is already taken" },
      notice: "Changes saved",
    })

    expect(screen.getByText("This handle is already taken")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("Changes saved")
    expect(screen.getByText(/breaks old links/)).toBeInTheDocument()
  })

  it("discards the changes on Cancel", async () => {
    const { user } = setup()
    await user.type(handle(), "x")
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(handle()).toHaveValue("ana")
  })
})
