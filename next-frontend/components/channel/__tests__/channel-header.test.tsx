// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ChannelHeader } from "@/components/channel/channel-header"

describe("ChannelHeader", () => {
  it("shows name, handle, video count and description", () => {
    render(
      <ChannelHeader name="Ana" nickname="ana" description="Hi" videoCount={1} />
    )

    expect(screen.getByRole("heading", { name: "Ana" })).toBeInTheDocument()
    expect(screen.getByText("@ana")).toBeInTheDocument()
    expect(screen.getByText("1 video")).toBeInTheDocument()
    expect(screen.getByText("Hi")).toBeInTheDocument()
  })

  it("works without a description", () => {
    render(
      <ChannelHeader name="Ana" nickname="ana" description={null} videoCount={0} />
    )

    expect(screen.getByText("0 videos")).toBeInTheDocument()
  })
})
