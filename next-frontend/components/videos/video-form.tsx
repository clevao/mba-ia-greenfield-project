"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { FieldError } from "@/components/auth/field-error"
import { CheckCircleIcon } from "@/components/icons/check-circle-icon"
import { GlobeIcon } from "@/components/icons/globe-icon"
import { LinkIcon } from "@/components/icons/link-icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

const videoFormSchema = z.object({
  title: z
    .string()
    .max(255, "Use at most 255 characters")
    .refine((value) => value.trim().length > 0, "Enter a title"),
  description: z.string().max(5000, "Use at most 5000 characters"),
  /** Empty while no category is chosen. */
  categoryId: z.string(),
  visibility: z.enum(["public", "unlisted"]),
})

type VideoFormValues = z.infer<typeof videoFormSchema>

const VISIBILITY_OPTIONS = [
  {
    value: "public",
    title: "Public",
    description: "Everyone can find and watch this video",
    Icon: GlobeIcon,
  },
  {
    value: "unlisted",
    title: "Unlisted",
    description: "Only people with the link can watch it",
    Icon: LinkIcon,
  },
] as const

type VideoFormProps = {
  defaultValues: VideoFormValues
  categories: { id: string; label: string }[]
  videoStatus: string
  published: boolean
  /** Resolves to false when nothing was saved. */
  onSave: (values: VideoFormValues) => Promise<boolean>
  onPublish: () => Promise<void>
  onUnpublish: () => Promise<void>
  thumbnail: React.ReactNode
  errors?: { title?: string; description?: string; category?: string }
  notice?: string
  formError?: string
}

function checksLine(
  videoStatus: string,
  values: VideoFormValues,
  published: boolean
): { canPublish: boolean; message: string } {
  if (videoStatus === "failed") {
    return {
      canPublish: false,
      message: "Processing failed, so this video can't be published.",
    }
  }
  const missing = [
    values.title.trim() ? null : "add a title",
    values.categoryId ? null : "choose a category",
  ].filter(Boolean)
  if (videoStatus !== "ready") {
    return {
      canPublish: false,
      message: [
        "Processing is not finished yet. You can publish once it is.",
        missing.length ? `Also ${missing.join(" and ")}.` : "",
      ]
        .join(" ")
        .trim(),
    }
  }
  if (missing.length) {
    return {
      canPublish: false,
      message: `To publish, ${missing.join(" and ")}.`,
    }
  }
  return {
    canPublish: true,
    message: published
      ? "Checks complete. Your video is published."
      : "Checks complete. Your video is ready to be published.",
  }
}

function VideoForm({
  defaultValues,
  categories,
  videoStatus,
  published,
  onSave,
  onPublish,
  onUnpublish,
  thumbnail,
  errors = {},
  notice,
  formError,
}: VideoFormProps) {
  const id = React.useId()
  const form = useForm<VideoFormValues>({
    resolver: zodResolver(videoFormSchema),
    defaultValues,
  })
  const [busy, setBusy] = React.useState(false)
  const values = useWatch({ control: form.control }) as VideoFormValues
  const checks = checksLine(videoStatus, values, published)
  const { isDirty } = form.formState
  const titleError = form.formState.errors.title?.message ?? errors.title
  const descriptionError =
    form.formState.errors.description?.message ?? errors.description

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const save = async (next: VideoFormValues) => {
    const saved = await onSave(next)
    // New baseline, without touching what was typed while the request ran.
    if (saved) form.reset(next, { keepValues: true })
    return saved
  }

  const submit = form.handleSubmit((next) => run(() => save(next)))

  const publish = form.handleSubmit((next) =>
    run(async () => {
      if (isDirty && !(await save(next))) return
      await onPublish()
    })
  )

  return (
    <form noValidate onSubmit={submit} className="flex w-full max-w-170 flex-col gap-6">
      <h2 className="text-h2">Details</h2>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input
          id={`${id}-title`}
          aria-invalid={Boolean(titleError)}
          {...form.register("title")}
        />
        <FieldError message={titleError} />
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-description`}>Description</Label>
        <Textarea
          id={`${id}-description`}
          aria-invalid={Boolean(descriptionError)}
          {...form.register("description")}
        />
        <FieldError message={descriptionError} />
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-h2">Thumbnail</h3>
        <p className="text-body-md text-muted-foreground">
          Select or upload a picture that shows what&apos;s in your video.
        </p>
        {thumbnail}
      </div>

      <div className="flex flex-col gap-3">
        <h3 id={`${id}-category`} className="text-h2">
          Category
        </h3>
        <p className="text-body-md text-muted-foreground">
          Add your video to a category so viewers can find it more easily.
        </p>
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <Select
              value={field.value}
              // Radix reports "" while it syncs its hidden native select.
              onValueChange={(value) => value && field.onChange(value)}
            >
              <SelectTrigger
                aria-labelledby={`${id}-category`}
                ref={field.ref}
                className="w-full max-w-md"
                aria-invalid={Boolean(errors.category)}
              >
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldError message={errors.category} />
      </div>

      <div className="flex flex-col gap-3">
        <h3 id={`${id}-visibility`} className="text-h2">
          Visibility
        </h3>
        <p className="text-body-md text-muted-foreground">
          Choose who can see your video.
        </p>
        <Controller
          control={form.control}
          name="visibility"
          render={({ field }) => (
            <RadioGroup
              aria-labelledby={`${id}-visibility`}
              className="max-w-xl gap-6"
              value={field.value}
              onValueChange={field.onChange}
            >
              {VISIBILITY_OPTIONS.map(({ value, title, description, Icon }) => (
                <label
                  key={value}
                  className="flex items-start gap-3 rounded-[var(--radius-1)] border border-border p-4 has-data-checked:border-foreground has-data-checked:bg-input-background"
                >
                  <RadioGroupItem
                    value={value}
                    aria-label={title}
                    aria-describedby={`${id}-${value}`}
                  />
                  <span className="flex flex-col gap-1">
                    <span className="flex items-center gap-2 text-body-md">
                      <Icon className="size-3.5" />
                      {title}
                    </span>
                    <span
                      id={`${id}-${value}`}
                      className="text-caption text-muted-foreground"
                    >
                      {description}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <p
          data-slot="checks-status"
          className="flex items-center gap-2 text-caption text-muted-foreground"
        >
          {checks.canPublish ? (
            <CheckCircleIcon className="size-3 shrink-0 text-success-dark" />
          ) : null}
          {checks.message}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-6">
          <p role="status" className="mr-auto text-body-md">
            {busy ? "Saving..." : notice}
          </p>
          <p role="alert" className="text-body-md text-destructive">
            {formError}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={busy || !isDirty}
            onClick={() => form.reset()}
          >
            Discard changes
          </Button>
          <Button type="submit" disabled={busy}>
            Save Changes
          </Button>
          {published ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => run(onUnpublish)}
            >
              Unpublish
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={busy || !checks.canPublish}
              onClick={publish}
            >
              Publish
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

export { VideoForm, videoFormSchema, type VideoFormValues }
