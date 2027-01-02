import Link from "next/link"

import { BrandLogo } from "@/components/auth/brand-logo"
import { AddIcon } from "@/components/icons/add-icon"
import { AccountMenuContainer } from "@/components/layout/account-menu-container"
import { MenuIcon } from "@/components/icons/menu-icon"
import { Button } from "@/components/ui/button"
import { IconButton, iconButtonVariants } from "@/components/ui/icon-button"

function TopNav({ email }: { email?: string }) {
  return (
    <header
      data-slot="top-nav"
      className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4"
    >
      <div className="flex items-center gap-6">
        <IconButton aria-label="Toggle menu">
          <MenuIcon />
        </IconButton>
        <BrandLogo size="md" />
      </div>
      {email ? (
        <div className="flex items-center gap-6">
          <Link
            href="/upload"
            aria-label="Upload video"
            className={iconButtonVariants({ variant: "outline", size: "lg" })}
          >
            <AddIcon />
          </Link>
          <AccountMenuContainer email={email} />
        </div>
      ) : (
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
      )}
    </header>
  )
}

export { TopNav }
