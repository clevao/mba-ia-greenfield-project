"use client"

import { LoadError } from "@/components/layout/load-error"

export default function ChannelError({
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  return <LoadError onRetry={unstable_retry} />
}
