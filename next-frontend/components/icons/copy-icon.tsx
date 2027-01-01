import * as React from "react"

import { cn } from "@/lib/utils"

function CopyIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M9 18c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h9c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H9Zm0-2h9V4H9v12Zm-4 6c-1.1 0-2-.9-2-2V6h2v14h11v2H5Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { CopyIcon }
