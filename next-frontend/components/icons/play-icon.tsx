import * as React from "react"

import { cn } from "@/lib/utils"

function PlayIcon({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn(className)}
      {...props}
    >
      <path
        d="M8 19V5l11 7-11 7Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { PlayIcon }
