// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ChannelSettings } from "@/components/channel/channel-settings"
import { CHANNEL_UPDATED_EVENT } from "@/lib/channels/events"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/settings/channel",
}))

afterEach(() => vi.unstubAllGlobals())

const channel = { name: "Mock Channel", nickname: "mock_channel", description: "About" }

const stubFetch = (patch?: (body: object) => Response) => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      const body = JSON.parse(init.body as string)
      return patch ? patch(body) : Response.json(body)
    }
    return Response.json(
      url === "/api/channels/me" ? channel : { items: [], page: 1, limit: 1, total: 24 }
    )
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const field = (name: string) => screen.getByRole("textbox", { name })
const button = (name: string) => screen.getByRole("button", { name })
const sentPatch = (fetchMock: ReturnType<typeof stubFetch>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === "PATCH")

const open = async () => {
  render(<ChannelSettings />)
  await screen.findByRole("textbox", { name: "Channel handle" })
  return userEvent.setup()
}

const retype = async (user: ReturnType<typeof userEvent.setup>, name: string, value: string) => {
  await user.clear(field(name))
  await user.type(field(name), value)
}

describe("ChannelSettings", () => {
  it("loads the channel into the summary and the form", async () => {
    stubFetch()
    await open()

    expect(screen.getByText("@mock_channel • 24 videos")).toBeInTheDocument()
    expect(field("Channel handle")).toHaveValue("mock_channel")
    expect(field("Display name")).toHaveValue("Mock Channel")
    expect(field("Description")).toHaveValue("About")
  })

  it("saves, updates the summary and announces the change", async () => {
    const fetchMock = stubFetch()
    const announced = vi.fn()
    window.addEventListener(CHANNEL_UPDATED_EVENT, announced)
    const user = await open()
    await retype(user, "Display name", "New name")
    await user.click(button("Save Changes"))

    expect(await screen.findByText("Changes saved")).toBeInTheDocument()
    expect(screen.getByText("New name")).toBeInTheDocument()
    expect(JSON.parse(sentPatch(fetchMock)[0][1]!.body as string)).toEqual({
      ...channel,
      name: "New name",
    })
    expect(announced).toHaveBeenCalledOnce()
    window.removeEventListener(CHANNEL_UPDATED_EVENT, announced)
  })

  it("shows a taken handle below the field and keeps what was typed", async () => {
    stubFetch(() => Response.json({ error: "NICKNAME_ALREADY_EXISTS" }, { status: 409 }))
    const user = await open()
    await retype(user, "Channel handle", "taken_handle")
    await user.click(button("Save Changes"))

    expect(await screen.findByText("This handle is already taken")).toBeInTheDocument()
    expect(field("Channel handle")).toHaveValue("taken_handle")
  })

  it.each(["Bad Handle", "me"])("does not send the handle %s", async (handle) => {
    const fetchMock = stubFetch()
    const user = await open()
    await retype(user, "Channel handle", handle)
    await user.click(button("Save Changes"))

    expect(await screen.findByText("Use 1–50 lowercase letters, numbers or _")).toBeInTheDocument()
    expect(sentPatch(fetchMock)).toHaveLength(0)
  })

  it("discards the changes on Cancel", async () => {
    stubFetch()
    const user = await open()
    await retype(user, "Display name", "Other")
    await user.click(button("Cancel"))

    expect(field("Display name")).toHaveValue("Mock Channel")
  })
})
