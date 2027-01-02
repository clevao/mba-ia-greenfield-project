// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AccountMenuContainer } from "@/components/layout/account-menu-container"

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/my-videos",
}))

const channel = { name: "Ana", nickname: "ana", description: null }

const stubFetch = (logoutStatus = 204) => {
  const fetchMock = vi.fn(async (path: string) =>
    path === "/api/auth/logout"
      ? new Response(null, { status: logoutStatus })
      : Response.json(channel)
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const openAndSignOut = async () => {
  const user = userEvent.setup()
  render(<AccountMenuContainer email="ana@example.com" />)
  await user.click(
    screen.getByRole("button", { name: "Signed in as ana@example.com" })
  )
  expect(await screen.findByText("@ana")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Sign Out" }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe("AccountMenuContainer", () => {
  it("shows the own channel, signs out and goes to login", async () => {
    const fetchMock = stubFetch()

    await openAndSignOut()

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
      method: "POST",
    })
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login"))
    expect(router.refresh).toHaveBeenCalled()
  })

  it("stays on the page when sign out fails", async () => {
    stubFetch(500)

    await openAndSignOut()

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign Out" })).toBeEnabled()
    )
    expect(router.push).not.toHaveBeenCalled()
  })
})
