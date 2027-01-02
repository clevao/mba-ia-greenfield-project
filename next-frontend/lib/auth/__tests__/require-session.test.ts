import { beforeEach, describe, expect, it, vi } from "vitest"

import { requireSession } from "@/lib/auth/require-session"

const getSession = vi.fn()

vi.mock("@/lib/auth/session", () => ({ getSession: () => getSession() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`)
  },
}))

beforeEach(() => getSession.mockReset())

describe("requireSession", () => {
  it("returns the session of a signed-in user", async () => {
    const session = { isLoggedIn: true, email: "a@b.co" }
    getSession.mockResolvedValue(session)

    await expect(requireSession("/my-videos")).resolves.toBe(session)
  })

  it.each([
    ["/my-videos", "/login?returnTo=/my-videos"],
    ["/videos/abc/edit", "/login?returnTo=/videos/abc/edit"],
    ["/upload", "/login?returnTo=/upload"],
  ])("sends a visitor of %s to the login", async (path, target) => {
    getSession.mockResolvedValue({ isLoggedIn: false })

    await expect(requireSession(path)).rejects.toThrow(`redirect:${target}`)
  })
})
