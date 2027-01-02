import * as React from "react"

import { cn } from "@/lib/utils"

function MoreHorizontalIcon({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn(className)}
      {...props}
    >
      <path d="M5 12h.01M12 12h.01M19 12h.01" />
    </svg>
  )
}

export { MoreHorizontalIcon }
