import { cn } from "@/lib/utils"

/** Placeholder block; each screen sizes and arranges it like its content. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-[var(--radius-1)] bg-input-background",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
