"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { FieldError } from "@/components/auth/field-error"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const NICKNAME_RULE = "Use 1–50 lowercase letters, numbers or _"

const channelFormSchema = z.object({
  nickname: z
    .string()
    .regex(/^[a-z0-9_]{1,50}$/, NICKNAME_RULE)
    // Reserved: it is the path of the own channel.
    .refine((value) => value !== "me", NICKNAME_RULE),
  name: z
    .string()
    .max(50, "Use at most 50 characters")
    .refine((value) => value.trim().length > 0, "Enter a display name"),
  description: z.string().max(1000, "Use at most 1000 characters"),
})

type ChannelFormValues = z.infer<typeof channelFormSchema>

type ChannelFormProps = {
  defaultValues: ChannelFormValues
  /** Resolves to false when nothing was saved. */
  onSave: (values: ChannelFormValues) => Promise<boolean>
  errors?: Partial<Record<keyof ChannelFormValues, string>>
  notice?: string
  formError?: string
}

function ChannelForm({
  defaultValues,
  onSave,
  errors = {},
  notice,
  formError,
}: ChannelFormProps) {
  const id = React.useId()
  const form = useForm<ChannelFormValues>({
    resolver: zodResolver(channelFormSchema),
    defaultValues,
  })
  const { isDirty, isSubmitting } = form.formState
  const errorOf = (field: keyof ChannelFormValues) =>
    form.formState.errors[field]?.message ?? errors[field]

  const submit = form.handleSubmit(async (values) => {
    if (await onSave(values)) form.reset(values, { keepValues: true })
  })

  return (
    <Card className="gap-6 py-8">
      <CardHeader className="px-8">
        <CardTitle>
          <h2 className="text-h2">Basic Information</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-8">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${id}-nickname`}>Channel handle</Label>
            <Input
              id={`${id}-nickname`}
              aria-invalid={Boolean(errorOf("nickname"))}
              aria-describedby={`${id}-nickname-help`}
              {...form.register("nickname")}
            />
            <FieldError message={errorOf("nickname")} />
            <p
              id={`${id}-nickname-help`}
              className="text-caption text-muted-foreground"
            >
              Changing your handle breaks old links to your channel.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${id}-name`}>Display name</Label>
            <Input
              id={`${id}-name`}
              aria-invalid={Boolean(errorOf("name"))}
              {...form.register("name")}
            />
            <FieldError message={errorOf("name")} />
          </div>
          </div>
          <div className="flex flex-col gap-1">
            <h3 id={`${id}-description`} className="text-h2">
              Description
            </h3>
            <Textarea
              aria-labelledby={`${id}-description`}
              aria-invalid={Boolean(errorOf("description"))}
              {...form.register("description")}
            />
            <FieldError message={errorOf("description")} />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-6 border-t border-border pt-4">
            <p role="status" className="mr-auto text-body-md">
              {isSubmitting ? "Saving..." : notice}
            </p>
            <p role="alert" className="text-body-md text-destructive">
              {formError}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !isDirty}
              onClick={() => form.reset()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export { ChannelForm, channelFormSchema, type ChannelFormValues }
