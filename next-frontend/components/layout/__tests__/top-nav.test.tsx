// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TopNav } from "@/components/layout/top-nav"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
}))

describe("TopNav", () => {
  it("offers upload and shows the initial to a signed-in user", () => {
    render(<TopNav email="ana@example.com" />)

    expect(screen.getByRole("link", { name: "Upload video" })).toHaveAttribute(
      "href",
      "/upload"
    )
    expect(
      screen.getByRole("button", { name: "Signed in as ana@example.com" })
    ).toHaveTextContent("a")
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull()
  })

  it("offers only sign in to a visitor", () => {
    render(<TopNav />)

    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login"
    )
    expect(screen.queryByRole("link", { name: "Upload video" })).toBeNull()
    expect(screen.queryByRole("button", { name: /Signed in as/ })).toBeNull()
  })
})
