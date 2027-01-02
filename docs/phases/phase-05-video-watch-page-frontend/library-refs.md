---
libs:
  "media-chrome":
    version: "4.19.5"
    context7_id: "/muxinc/media-chrome"
    fetched_at: "2027-01-02T12:36:57-03:00"
sources_mtime:
  docs/decisions/technical-decisions-phase-05-video-watch-page-frontend.md: "2027-01-02T12:36:44.240420-03:00"
---

### media-chrome

Usage in this scope: the watch page player (phase-05-video-watch-page-frontend/TD-01). Not installed yet in `next-frontend`.

- React wrappers come from `media-chrome/react`, in PascalCase with camelCase props ([React guide](https://github.com/muxinc/media-chrome/blob/v4.19.5/docs/src/pages/docs/en/react/get-started.mdx)).
- Structure: `<MediaController>` holds `<video slot="media">` and a `<MediaControlBar>`.
- Controls the design approves: `MediaPlayButton`, `MediaMuteButton`, `MediaVolumeRange`, `MediaTimeRange`, `MediaTimeDisplay showDuration`, `MediaFullscreenButton`. Do not add seek or caption buttons.
- Loading state: `<MediaLoadingIndicator slot="centered-chrome">` shows only while media loading is stalled.
- Colors: `--media-primary-color` (foreground) and `--media-secondary-color` (background); per-control `--media-icon-color`, `--media-control-background`, `--media-control-hover-background`, `--media-font-size`.
- Custom icons: pass a child with the expected `slot` name (for example `slot="play"` and `slot="pause"`).
- The excerpts fetched do not cover server rendering in Next.js or the media error event; check both during implementation. The player component is a client component.
