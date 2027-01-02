// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { AccountMenu } from "@/components/layout/account-menu"

const setup = async (channel?: { name: string; nickname: string }) => {
  const user = userEvent.setup()
  const onSignOut = vi.fn()
  render(
    <AccountMenu email="ana@example.com" channel={channel} onSignOut={onSignOut} />
  )
  await user.click(
    screen.getByRole("button", { name: "Signed in as ana@example.com" })
  )
  return { user, onSignOut }
}

describe("AccountMenu", () => {
  it("shows the channel with links to its page and settings", async () => {
    await setup({ name: "Ana", nickname: "ana" })

    expect(screen.getByRole("dialog", { name: "Account" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ana" })).toHaveAttribute("href", "/c/ana")
    expect(screen.getByText("@ana")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Edit Channel" })).toHaveAttribute(
      "href",
      "/settings/channel"
    )
  })

  it("shows the e-mail while the channel is unknown and signs out", async () => {
    const { user, onSignOut } = await setup()
    await user.click(screen.getByRole("button", { name: "Sign Out" }))

    expect(screen.getByText("ana@example.com")).toBeInTheDocument()
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it("keeps the focus inside and closes with Escape", async () => {
    const { user } = await setup()
    const dialog = screen.getByRole("dialog")
    for (let i = 0; i < 5; i++) {
      await user.tab()
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
    }
    await user.keyboard("{Escape}")

    expect(screen.queryByRole("dialog")).toBeNull()
  })
})
