"use client"

import * as React from "react"
import Link from "next/link"
import { Dialog } from "radix-ui"

import { CloseIcon } from "@/components/icons/close-icon"
import { EditIcon } from "@/components/icons/edit-icon"
import { SignOutIcon } from "@/components/icons/sign-out-icon"
import { IconButton } from "@/components/ui/icon-button"

type AccountMenuProps = {
  email: string
  /** Absent while the channel is still loading. */
  channel?: { name: string; nickname: string }
  signingOut?: boolean
  onSignOut: () => void
}

const initialClass =
  "flex shrink-0 items-center justify-center rounded-full bg-input-background uppercase"

const itemClass =
  "flex h-14 w-full items-center gap-3 border-b border-border px-3 text-left text-body-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0"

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
        className={`${initialClass} size-9 text-label-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
      >
        {initial}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-neutral-alpha-50" />
        <Dialog.Content
          data-slot="account-menu"
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-80 flex-col border-l border-border bg-popover text-popover-foreground shadow-[var(--shadow-drawer-left)]"
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-3">
            <Dialog.Title className="text-label-lg">Account</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton size="sm" aria-label="Close account menu">
                <CloseIcon />
              </IconButton>
            </Dialog.Close>
          </div>
          <div className="flex items-center gap-3 border-b border-border p-3">
            <span aria-hidden="true" className={`${initialClass} size-16 text-h2`}>
              {initial}
            </span>
            {channel ? (
              <div className="min-w-0">
                <Link
                  href={`/c/${channel.nickname}`}
                  onClick={close}
                  className="block truncate text-body-lg hover:underline"
                >
                  {channel.name}
                </Link>
                <p className="truncate text-body-md text-muted-foreground">
                  @{channel.nickname}
                </p>
              </div>
            ) : (
              <p className="truncate text-body-md">{email}</p>
            )}
          </div>
          <Link href="/settings/channel" onClick={close} className={itemClass}>
            <EditIcon />
            Edit Channel
          </Link>
          <button
            type="button"
            className={itemClass}
            disabled={signingOut}
            onClick={onSignOut}
          >
            <SignOutIcon />
            Sign Out
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { AccountMenu }
