"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { AccountMenu } from "@/components/layout/account-menu"
import { useApiResource } from "@/hooks/use-api-resource"
import type { Channel } from "@/lib/api/contracts"
import { CHANNEL_UPDATED_EVENT } from "@/lib/channels/events"

/** Wires the account menu to the own channel and to sign out. */
function AccountMenuContainer({ email }: { email: string }) {
  const router = useRouter()
  const channel = useApiResource<Channel>("/api/channels/me")
  const [signingOut, setSigningOut] = React.useState(false)
  const { reload } = channel

  React.useEffect(() => {
    window.addEventListener(CHANNEL_UPDATED_EVENT, reload)
    return () => window.removeEventListener(CHANNEL_UPDATED_EVENT, reload)
  }, [reload])

  const signOut = async () => {
    setSigningOut(true)
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" })
      if (!response.ok) return
      router.push("/login")
      router.refresh()
    } catch {
      // Still signed in: the button comes back for another try.
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <AccountMenu
      email={email}
      channel={channel.data}
      signingOut={signingOut}
      onSignOut={signOut}
    />
  )
}

export { AccountMenuContainer }
