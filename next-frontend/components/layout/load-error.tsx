import { Button } from "@/components/ui/button"

function LoadError({
  message = "Something went wrong while loading this page.",
  onRetry,
}: {
  message?: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      data-slot="load-error"
      className="flex flex-col items-center gap-4 py-12 text-center"
    >
      <p className="text-body-lg text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

export { LoadError }
