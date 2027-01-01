import * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type SideNavItemProps = {
  icon: React.ReactNode
  label: string
  href?: string
  active?: boolean
}

const itemClassName =
  "flex h-12 items-center gap-6 px-4 text-body-lg [&_svg]:size-6 [&_svg]:shrink-0"

// Without `href` the destination has no page yet, so the item is rendered disabled.
function SideNavItem({ icon, label, href, active = false }: SideNavItemProps) {
  if (!href) {
    return (
      <span
        data-slot="side-nav-item"
        aria-disabled="true"
        className={cn(itemClassName, "text-muted-foreground opacity-50")}
      >
        {icon}
        {label}
      </span>
    )
  }

  return (
    <Link
      data-slot="side-nav-item"
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        itemClassName,
        "text-foreground outline-none hover:bg-input-background focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-input-background"
      )}
    >
      {icon}
      {label}
    </Link>
  )
}

export { SideNavItem }
