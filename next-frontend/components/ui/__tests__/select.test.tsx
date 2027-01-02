// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, describe, expect, it, vi } from "vitest"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../select"

// jsdom lacks the pointer and scroll APIs Radix Select calls when it opens.
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
})

const select = (onValueChange?: (value: string) => void, size?: "sm") => (
  <Select onValueChange={onValueChange}>
    <SelectTrigger aria-label="Category" size={size}>
      <SelectValue placeholder="Choose one" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="music">Music</SelectItem>
      <SelectItem value="games">Games</SelectItem>
    </SelectContent>
  </Select>
)

describe("Select", () => {
  it("renders a closed combobox with the placeholder, data-slot and size", () => {
    render(select())
    const trigger = screen.getByRole("combobox", { name: "Category" })

    expect(trigger).toHaveAttribute("data-slot", "select-trigger")
    expect(trigger).toHaveAttribute("data-size", "default")
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger).toHaveTextContent("Choose one")
  })

  it("accepts the small size", () => {
    render(select(undefined, "sm"))

    expect(screen.getByRole("combobox")).toHaveAttribute("data-size", "sm")
  })

  it("opens the options and reports the chosen value", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(select(onValueChange))
    await user.click(screen.getByRole("combobox"))
    await user.click(screen.getByRole("option", { name: "Games" }))

    expect(onValueChange).toHaveBeenCalledWith("games")
    expect(screen.getByRole("combobox")).toHaveTextContent("Games")
  })
})
