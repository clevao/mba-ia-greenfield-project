import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function ChannelNotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <h1 className="text-h1">Channel not found</h1>
      <Button asChild variant="outline">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  )
}
