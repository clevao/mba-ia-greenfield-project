import * as React from "react"

import { cn } from "@/lib/utils"

function VideoFileIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M6 22c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h8l6 6v12c0 1.1-.9 2-2 2H6Zm7-13h5l-5-5v5ZM9 11.5v7l6-3.500-6-3.500Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { VideoFileIcon }
