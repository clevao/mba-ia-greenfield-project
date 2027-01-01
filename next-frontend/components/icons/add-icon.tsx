import * as React from "react"

import { cn } from "@/lib/utils"

function AddIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M11 19v-6H5v-2h6V5h2v6h6v2h-6v6h-2Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { AddIcon }
