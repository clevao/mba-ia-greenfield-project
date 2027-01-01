import Link from "next/link"

import { BrandLogo } from "@/components/auth/brand-logo"
import { AddIcon } from "@/components/icons/add-icon"
import { MenuIcon } from "@/components/icons/menu-icon"
import { IconButton, iconButtonVariants } from "@/components/ui/icon-button"

function TopNav({ email }: { email: string }) {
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
      <div className="flex items-center gap-6">
        <Link
          href="/upload"
          aria-label="Upload video"
          className={iconButtonVariants({ variant: "outline", size: "lg" })}
        >
          <AddIcon />
        </Link>
        <span
          role="img"
          aria-label={`Signed in as ${email}`}
          className="flex size-9 items-center justify-center rounded-full bg-input-background text-label-lg uppercase"
        >
          {email.charAt(0)}
        </span>
      </div>
    </header>
  )
}

export { TopNav }
