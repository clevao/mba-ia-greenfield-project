// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../pagination"

const pagination = (onClick?: () => void) => (
  <Pagination>
    <PaginationContent>
      <PaginationItem>
        <PaginationPrevious href="?page=1" />
      </PaginationItem>
      <PaginationItem>
        <PaginationLink href="?page=1">1</PaginationLink>
      </PaginationItem>
      <PaginationItem>
        <PaginationLink href="#" isActive onClick={onClick}>
          2
        </PaginationLink>
      </PaginationItem>
      <PaginationItem>
        <PaginationEllipsis />
      </PaginationItem>
      <PaginationItem>
        <PaginationNext href="?page=3" />
      </PaginationItem>
    </PaginationContent>
  </Pagination>
)

describe("Pagination", () => {
  it("renders a labelled navigation with previous and next links", () => {
    render(pagination())

    expect(
      screen.getByRole("navigation", { name: "pagination" })
    ).toHaveAttribute("data-slot", "pagination")
    expect(
      screen.getByRole("link", { name: "Go to previous page" })
    ).toHaveAttribute("href", "?page=1")
    expect(
      screen.getByRole("link", { name: "Go to next page" })
    ).toHaveAttribute("href", "?page=3")
    expect(screen.getByText("More pages")).toBeInTheDocument()
  })

  it("marks only the active page and uses the outline variant for it", () => {
    render(pagination())
    const active = screen.getByRole("link", { name: "2" })
    const other = screen.getByRole("link", { name: "1" })

    expect(active).toHaveAttribute("aria-current", "page")
    expect(active).toHaveAttribute("data-variant", "outline")
    expect(other).not.toHaveAttribute("aria-current")
    expect(other).toHaveAttribute("data-variant", "ghost")
  })

  it("forwards clicks", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(pagination(onClick))
    await user.click(screen.getByRole("link", { name: "2" }))

    expect(onClick).toHaveBeenCalledOnce()
  })
})
