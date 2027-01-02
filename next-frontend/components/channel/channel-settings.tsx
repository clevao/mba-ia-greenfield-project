"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

import {
  ChannelForm,
  type ChannelFormValues,
} from "@/components/channel/channel-form"
import { LoadError } from "@/components/layout/load-error"
import { Skeleton } from "@/components/layout/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { useApiResource } from "@/hooks/use-api-resource"
import type {
  ApiErrorEnvelope,
  Channel,
  ChannelVideoPage,
} from "@/lib/api/contracts"
import { loginPath } from "@/lib/auth/return-to"
import { CHANNEL_UPDATED_EVENT } from "@/lib/channels/events"

const SAVE_FAILED = "Could not save your changes. Try again."

type FieldErrors = Partial<Record<keyof ChannelFormValues, string>>

/** Loads the own channel and saves its changes (TD-01, TD-05). */
function ChannelSettings() {
  const router = useRouter()
  const pathname = usePathname()
  const loaded = useApiResource<Channel>("/api/channels/me")
  // Only the total is used.
  const videos = useApiResource<ChannelVideoPage>(
    "/api/channels/me/videos?limit=1"
  )

  const [saved, setSaved] = React.useState<Channel>()
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [formError, setFormError] = React.useState<string>()
  const [notice, setNotice] = React.useState<string>()

  if (loaded.status === "error" || videos.status === "error") {
    return (
      <LoadError
        onRetry={() => {
          loaded.reload()
          videos.reload()
        }}
      />
    )
  }

  if (!loaded.data || !videos.data) {
    return (
      <>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </>
    )
  }

  const channel = saved ?? loaded.data
  const total = videos.data.total

  const save = async (values: ChannelFormValues) => {
    setErrors({})
    setFormError(undefined)
    setNotice(undefined)

    try {
      const response = await fetch("/api/channels/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: values.nickname,
          name: values.name,
          description: values.description || null,
        }),
      })

      if (response.ok) {
        setSaved((await response.json()) as Channel)
        setNotice("Changes saved")
        window.dispatchEvent(new Event(CHANNEL_UPDATED_EVENT))
        return true
      }

      if (response.status === 401) {
        router.push(loginPath(pathname))
        return false
      }

      const body = (await response
        .json()
        .catch(() => null)) as ApiErrorEnvelope | null

      if (body?.error === "NICKNAME_ALREADY_EXISTS") {
        setErrors({ nickname: "This handle is already taken" })
        return false
      }

      if (body?.error === "VALIDATION_ERROR") {
        const messages = [body.message ?? []].flat()
        const about = (field: string) =>
          messages.find((message) => message.startsWith(field))
        setErrors({
          nickname: about("nickname"),
          name: about("name"),
          description: about("description"),
        })
      }
      setFormError(SAVE_FAILED)
    } catch {
      setFormError(SAVE_FAILED)
    }
    return false
  }

  return (
    <>
      <Card data-slot="channel-summary" className="py-6">
        <CardContent className="px-8">
          <p className="text-h2">{channel.name}</p>
          <p className="text-body-md text-muted-foreground">
            @{channel.nickname} • {total} {total === 1 ? "video" : "videos"}
          </p>
        </CardContent>
      </Card>
      <ChannelForm
        defaultValues={{
          nickname: loaded.data.nickname,
          name: loaded.data.name,
          description: loaded.data.description ?? "",
        }}
        onSave={save}
        errors={errors}
        notice={notice}
        formError={formError}
      />
    </>
  )
}

export { ChannelSettings }
