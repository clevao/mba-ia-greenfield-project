// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { RadioGroup, RadioGroupItem } from "../radio-group"

const group = (onValueChange?: (value: string) => void) => (
  <RadioGroup
    aria-label="Visibility"
    defaultValue="public"
    onValueChange={onValueChange}
  >
    <RadioGroupItem value="public" aria-label="Public" />
    <RadioGroupItem value="unlisted" aria-label="Unlisted" />
  </RadioGroup>
)

describe("RadioGroup", () => {
  it("renders the group and its items with roles and data-slot", () => {
    render(group())

    expect(
      screen.getByRole("radiogroup", { name: "Visibility" })
    ).toHaveAttribute("data-slot", "radio-group")
    expect(screen.getByRole("radio", { name: "Public" })).toHaveAttribute(
      "data-slot",
      "radio-group-item"
    )
    expect(screen.getByRole("radio", { name: "Public" })).toBeChecked()
    expect(screen.getByRole("radio", { name: "Unlisted" })).not.toBeChecked()
  })

  it("moves the selection on click and reports the value", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(group(onValueChange))
    await user.click(screen.getByRole("radio", { name: "Unlisted" }))

    expect(onValueChange).toHaveBeenCalledWith("unlisted")
    expect(screen.getByRole("radio", { name: "Unlisted" })).toBeChecked()
  })
})
