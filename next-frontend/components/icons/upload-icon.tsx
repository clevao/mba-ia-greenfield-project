import * as React from "react"

import { cn } from "@/lib/utils"

function UploadIcon({ className, ...props }: React.ComponentProps<"svg">) {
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
        d="M11 16V7.850l-2.600 2.600L7 9l5-5 5 5-1.400 1.450-2.600-2.600V16h-2Zm-5 4c-.550 0-1.021-.196-1.413-.587A1.926 1.926 0 0 1 4 18v-3h2v3h12v-3h2v3c0 .550-.196 1.021-.587 1.413A1.926 1.926 0 0 1 18 20H6Z"
        fill="currentColor"
      />
    </svg>
  )
}

export { UploadIcon }
