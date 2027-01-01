import * as React from "react"

import { cn } from "@/lib/utils"

function ImageIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M5 21c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h14c1.1 0 2 .9 2 2v14c0 1.1-.9 2-2 2H5Zm0-2h14V5H5v14Zm1-2h12l-3.750-5-3 4L9 13l-3 4Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { ImageIcon }
