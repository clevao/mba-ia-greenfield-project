import { SuggestionItem } from "@/components/watch/suggestion-item"
import type { WatchSuggestion } from "@/lib/api/contracts"

/** An empty list shows nothing at all. */
function SuggestionList({ videos }: { videos: WatchSuggestion[] }) {
  if (videos.length === 0) return null

  return (
    <ul data-slot="suggestion-list" className="flex flex-col gap-2">
      {videos.map((video) => (
        <li key={video.public_id}>
          <SuggestionItem video={video} />
        </li>
      ))}
    </ul>
  )
}

export { SuggestionList }
