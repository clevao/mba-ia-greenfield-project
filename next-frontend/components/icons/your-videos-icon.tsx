import * as React from "react"

import { cn } from "@/lib/utils"

function YourVideosIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M10 14.5 16 11l-6-3.5v7ZM4 20c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4Zm0-2h16V6H4v12Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { YourVideosIcon }
