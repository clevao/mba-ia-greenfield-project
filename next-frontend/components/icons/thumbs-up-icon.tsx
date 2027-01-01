import * as React from "react"

import { cn } from "@/lib/utils"

function ThumbsUpIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M18 21H7V8l7-7 1.250 1.250c.117.117.213.275.288.475.075.200.112.392.112.575v.350L14.550 8H21c.533 0 1 .200 1.400.600.4.400.600.867.600 1.400v2c0 .117-.013.242-.038.375a1.5 1.5 0 0 1-.112.375l-3 7.050c-.150.333-.4.617-.75.850-.35.233-.717.350-1.1.350ZM9 19h9l3-7v-2h-9l1.350-5.500L9 8.850V19ZM7 8v2H4v9h3v2H2V8h5Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { ThumbsUpIcon }
