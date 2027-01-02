// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Textarea } from "../textarea"

describe("Textarea", () => {
  it("renders a multiline textbox with data-slot", () => {
    render(<Textarea aria-label="Description" />)
    const el = screen.getByRole("textbox", { name: "Description" })

    expect(el.tagName).toBe("TEXTAREA")
    expect(el).toHaveAttribute("data-slot", "textarea")
  })

  it("keeps the invalid and disabled states", () => {
    render(<Textarea aria-label="Description" aria-invalid disabled />)
    const el = screen.getByRole("textbox")

    expect(el).toHaveAttribute("aria-invalid", "true")
    expect(el).toBeDisabled()
  })

  it("reports what is typed, line breaks included", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Textarea aria-label="Description" onChange={onChange} />)
    await user.type(screen.getByRole("textbox"), "a{Enter}b")

    expect(screen.getByRole("textbox")).toHaveValue("a\nb")
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})
