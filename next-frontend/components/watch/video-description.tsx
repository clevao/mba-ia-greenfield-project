"use client"

import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/** Plain text, collapsed to 3 lines; the button shows only when it overflows. */
function VideoDescription({ description }: { description: string | null }) {
  const text = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const element = text.current
    // Only the collapsed box tells whether there is more to show.
    if (!element || expanded) return

    const measure = () =>
      setOverflows(element.scrollHeight > element.clientHeight)

    // The observer also reports once when it starts, and on every width change.
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [description, expanded])

  if (!description) return null

  return (
    <div data-slot="video-description" className="flex flex-col items-start gap-1">
      <p
        ref={text}
        className={cn(
          "w-full text-body-lg break-words whitespace-pre-line",
          !expanded && "line-clamp-3"
        )}
      >
        {description}
      </p>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="rounded-[var(--radius-3)] text-label-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  )
}

export { VideoDescription }
