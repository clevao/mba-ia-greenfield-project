"use client"

import * as React from "react"
import Link from "next/link"
import { Dialog } from "radix-ui"

import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"

type AccountMenuProps = {
  email: string
  /** Absent while the channel is still loading. */
  channel?: { name: string; nickname: string }
  signingOut?: boolean
  onSignOut: () => void
}

const initialClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-input-background text-label-lg uppercase"

const itemClass =
  "rounded-[var(--radius-1)] px-2 py-2 text-body-md hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 outline-none"

function AccountMenu({
  email,
  channel,
  signingOut = false,
  onSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = React.useState(false)
  const initial = (channel?.name ?? email).charAt(0)
  const close = () => setOpen(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={`Signed in as ${email}`}
        className={`${initialClass} outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
      >
        {initial}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-neutral-alpha-50" />
        <Dialog.Content
          data-slot="account-menu"
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col gap-4 border-l border-border bg-popover p-4 text-popover-foreground shadow-[var(--shadow-drawer-left)]"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-h3">Account</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton size="sm" aria-label="Close account menu">
                <span aria-hidden="true">×</span>
              </IconButton>
            </Dialog.Close>
          </div>
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <span aria-hidden="true" className={initialClass}>
              {initial}
            </span>
            {channel ? (
              <div className="min-w-0">
                <Link
                  href={`/c/${channel.nickname}`}
                  onClick={close}
                  className="block truncate text-label-md hover:underline"
                >
                  {channel.name}
                </Link>
                <p className="truncate text-caption text-muted-foreground">
                  @{channel.nickname}
                </p>
              </div>
            ) : (
              <p className="truncate text-body-md">{email}</p>
            )}
          </div>
          <Link href="/settings/channel" onClick={close} className={itemClass}>
            Edit Channel
          </Link>
          <Button
            variant="ghost"
            className="justify-start"
            disabled={signingOut}
            onClick={onSignOut}
          >
            Sign Out
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { AccountMenu }
