// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useApiResource } from "@/hooks/use-api-resource"
import { server } from "@/mocks/server"

const router = { push: vi.fn() }

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/my-videos",
}))

const answer = (...responses: Response[]) => {
  let call = 0
  server.use(
    http.get("*/api/things", () => responses[call++] ?? responses.at(-1)!.clone())
  )
}

const load = () => renderHook(() => useApiResource<{ name: string }>("/api/things"))

beforeEach(() => router.push.mockReset())

describe("useApiResource", () => {
  it("goes from loading to ready with the data", async () => {
    answer(HttpResponse.json({ name: "first" }))
    const { result } = load()

    expect(result.current.status).toBe("loading")
    await waitFor(() => expect(result.current.status).toBe("ready"))
    expect(result.current.data).toEqual({ name: "first" })
  })

  it("reports the error code and loads again on reload", async () => {
    answer(
      HttpResponse.json({ error: "CHANNEL_NOT_FOUND" }, { status: 404 }),
      HttpResponse.json({ name: "again" })
    )
    const { result } = load()

    await waitFor(() => expect(result.current.status).toBe("error"))
    expect(result.current.errorCode).toBe("CHANNEL_NOT_FOUND")

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.status).toBe("ready"))
    expect(result.current.data).toEqual({ name: "again" })
  })

  it("reports a network failure", async () => {
    answer(HttpResponse.error())
    const { result } = load()

    await waitFor(() => expect(result.current.errorCode).toBe("NETWORK_ERROR"))
  })

  it("sends a 401 to the login with the current page as returnTo", async () => {
    answer(HttpResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }))
    const { result } = load()

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/login?returnTo=/my-videos")
    )
    expect(result.current.status).toBe("loading")
  })
})
