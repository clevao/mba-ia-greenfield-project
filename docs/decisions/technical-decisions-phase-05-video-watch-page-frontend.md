---
scope_type: phase
related_phases: [5]
status: decided
date: 2027-01-02
scope_description: "Frontend slice of Phase 05: public watch page /v/<public_id> with player, description, suggestions, view registration and download, and the BFF around it."
covers_capabilities:
  - "Player de vídeo com controles: play/pause, volume e barra de progresso"
  - "Layout da página: vídeo principal + informações + sidebar com sugestões"
  - "Descrição do vídeo com expansão/recolhimento"
  - "Contagem de visualizações"
  - "Sugestões de vídeos da mesma categoria na sidebar"
  - "Acesso anônimo à visualização de vídeos"
  - "Botão de download do vídeo"
  - "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)"
depends_on_slices: [phase-05-video-watch-page]
---

# Technical Decisions — Phase 05 Frontend: Video Watch Page

_Subprojects in scope:_

- `next-frontend/` — watch page, player, BFF routes for view registration and download.
- `nestjs-project/` — no open decision. The four `/watch/:publicId` routes are implemented; their contract is fixed by `phase-05-video-watch-page/TD-01` to `TD-05`.

Already settled, not reopened here:

- The path is `/v/<public_id>`, where channel cards and the upload screen already point (`phase-03-video-upload-frontend/TD-07`).
- The shell of `app/(app)/layout.tsx` already serves visitors, as `/c/<nickname>` does.
- Wire types come from a committed copy of `openapi.json` (`next-frontend-openapi-typing`).
- The playback URL lasts 6 hours, so the player has no renewal logic (`phase-05-video-watch-page/TD-02`).
- The playback file is a progressive MP4 (H.264, `faststart`), so no HLS or DASH support is needed.
- E2E answers the fake storage host with `page.route()` (`phase-03-video-upload-frontend/TD-06`).

---

## TD-01: Video player

**Scope:** Frontend

**Capability:** Player de vídeo com controles: play/pause, volume e barra de progresso

**Context:** No player library is installed. The page needs play/pause, volume and a progress bar, styled like the rest of the app, with keyboard and touch support. The source is one MP4 URL.

**Options:**

### Option A: Native `<video controls>`
- The browser draws the controls.
- **Pros:** no dependency, no client code for playback; accessible by default.
- **Cons:** looks different in each browser and cannot follow the design.

### Option B: Own controls over `<video>`
- A client component keeps playback state and draws buttons and sliders with the project's primitives.
- **Pros:** full visual control; no player dependency.
- **Cons:** seeking, buffered ranges, keyboard, touch and fullscreen are written and tested by us.

### Option C: Media Chrome (`media-chrome` 4.19.5, MIT)
- Web components with React wrappers, placed around a native `<video>` and styled with CSS variables.
- **Pros:** ready, accessible controls that can be restyled; the `<video>` stays ours, so events such as the first `play` are plain DOM events.
- **Cons:** one dependency; styling goes through CSS variables and parts more than Tailwind classes; server rendering with React 19 was not tested here.

### Option D: Video.js v10 (`@videojs/react` 10.10.0, Apache-2.0)
- React player with packaged skins and composable pieces.
- **Pros:** React-first; the successor line from the Video.js project; its roadmap targeted parity with Media Chrome.
- **Cons:** very recent stable line with frequent releases; much more than one MP4 needs; less material to rely on.

**Recommendation:** **Option C** — covers the three controls and their accessibility without owning player behaviour, on a mature package. Option A is enough if matching the design does not matter.

**Decision:** C (Media Chrome)
**Libraries:** media-chrome

---

## TD-02: Anonymous viewer id and view registration

**Scope:** Frontend

**Capability:** Contagem de visualizações

**Context:** `POST /watch/:publicId/views` requires `X-Viewer-Id`: the user id when signed in, otherwise an anonymous id in a cookie created by the Next.js server (`phase-05-video-watch-page/TD-04`). In Next 16 a Server Component cannot set cookies; a Route Handler or `proxy.ts` can.

**Options:**

### Option A: The BFF view route creates the cookie
- On the first `play` the browser calls `POST /api/watch/[publicId]/views`. The route uses `session.userId`, or reads the anonymous cookie and creates it if missing, then calls the API.
- **Pros:** one place for the whole rule; only visitors who play get a cookie.
- **Cons:** two first views sent at the same moment (two tabs) could count twice.

### Option B: `proxy.ts` creates the cookie on `/v/*`
- The cookie exists before the page renders; the view route only reads it.
- **Pros:** id ready before any call.
- **Cons:** the project's first proxy; cookies for visitors, prefetches and crawlers that never play.

### Option C: The browser generates the id
- `crypto.randomUUID()` kept in `localStorage` and sent to the view route.
- **Pros:** no cookie handling on the server.
- **Cons:** departs from the cookie decided in the backend slice; `randomUUID` needs a secure context, which access by IP over HTTP is not.

**Recommendation:** **Option A** — follows the decided contract with the least machinery.

**Decision:** A (The BFF view route creates the cookie)

---

## TD-03: How the download button gets the file

**Scope:** Frontend

**Capability:** Botão de download do vídeo

**Context:** `GET /watch/:publicId/download` returns a signed URL that lasts 1 hour and already carries `Content-Disposition: attachment`. The browser cannot call the API directly, and the page may stay open longer than the URL lives.

**Options:**

### Option A: Fetch on click, then navigate
- A client button calls a BFF route that returns `{url}` and sets `window.location` to it.
- **Pros:** URL always fresh; errors can be shown on the page.
- **Cons:** client component with loading and error states.

### Option B: Sign the URL while rendering the page
- The Server Component puts the signed URL in the link.
- **Pros:** no BFF route.
- **Cons:** a link older than 1 hour fails; an API call on every page view for a button few use.

### Option C: Plain link to a BFF route that redirects
- `<a href="/api/watch/[publicId]/download">`; the route asks the API and answers 302 to the signed URL.
- **Pros:** URL always fresh; no client code.
- **Cons:** if the video is no longer available, the visitor leaves the page for an error response, unless the route redirects back to `/v/<public_id>`.

**Recommendation:** **Option C** — a link that always works with no client state; the failure case is rare.

**Decision:** C (Plain link to a BFF route that redirects)

---

## TD-04: How the watch page gets its data

**Scope:** Frontend

**Capability:** Transversal — covers: "Layout da página: vídeo principal + informações + sidebar com sugestões", "Descrição do vídeo com expansão/recolhimento", "Sugestões de vídeos da mesma categoria na sidebar", "Acesso anônimo à visualização de vídeos", "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)"

**Context:** The page needs the video (title, channel, description, playback URL) and the suggestions, both public. `next-frontend-config-base/TD-03` makes Route Handlers the only caller of the API. The one recorded exception, a `server-only` read without a token (`video-channel-management-frontend/TD-02`, revision), names only the public channel page.

**Options:**

### Option A: The Server Component reads the API, per request
- A `server-only` module reads the video and the suggestions with `no-store`; an unknown or unpublished video becomes `notFound()`. The BFF exception is extended to the public data of the watch page.
- **Pros:** same pattern as `/c/<nickname>`; content and title in the first response; a real 404; unlisted and unpublished rules apply on every visit.
- **Cons:** a second exception to the BFF rule; a slow suggestions read delays the page unless it is put behind Suspense.

### Option B: Client fetch through Route Handlers
- The page renders a shell and the browser reads `/api/watch/...`.
- **Pros:** keeps the BFF rule without a new exception.
- **Cons:** two more routes; loading state on every visit; no 404 status and no video title on the server.

### Option C: Video on the server, suggestions in the browser
- The video is read as in A; the sidebar fetches through a Route Handler.
- **Pros:** suggestions never delay the video.
- **Cons:** both patterns on one page; one more route and loading state.

**Recommendation:** **Option A** — reuses the channel page pattern for data that any visitor may read.

**Decision:** A (The Server Component reads the API, per request)

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Frontend | Video player | Media Chrome | C (Media Chrome) |
| TD-02 | Frontend | Viewer id and view registration | BFF view route creates the cookie | A (The BFF view route creates the cookie) |
| TD-03 | Frontend | Download button | Link to a redirecting BFF route | C (Plain link to a BFF route that redirects) |
| TD-04 | Frontend | How the watch page gets its data | Server Component reads the API | A (The Server Component reads the API, per request) |

## Approved differences from the design

Approved by the user on 2027-01-02 ("seguir as propostas"). Frame `152:2219`.

| Area | Rule |
|---|---|
| Download | The frame has none: add a "Download" button on the action row, in the style of "Share" |
| Left out | Subscribers, "Subscribe", avatar, likes and dislikes, comments, "Share", the "⋮" menu, search, microphone, sidebar filters, verified badge, chapters |
| Player controls | Play/pause, mute and volume, progress bar, time and fullscreen; no next, autoplay, captions, settings, miniplayer or theater mode |
| Description | Collapsed to 3 lines with "Show more" and "Show less"; plain text with line breaks, no links made from URLs or timestamps |
| Side menu | None, as in the frame |
| Channel name | Opens `/c/<nickname>` |

## Notes for planning

- `next-frontend/openapi.json` and `lib/api/types.gen.ts` need to be regenerated with the `/watch` routes.
- E2E with real playback: Playwright's bundled Chromium is known to lack H.264 in some builds (not checked here), so the fake storage host may need to serve a small WebM fixture.
- The watch response has no `visibility` field, so the page cannot mark only unlisted videos as `noindex`. Doing so would need a backend change; no capability asks for it.
- The Figma design of the watch page was not read in this research; player controls in the design beyond the three of the capability (for example fullscreen) should be checked in `/screen-inventory`.

## Sources

- Installed packages: `next` 16.2.6, `react` 19.2.4; `node_modules/next/dist/docs` (`cookies`).
- Media Chrome docs v4.19.5 (Context7 `/muxinc/media-chrome`) and npm metadata.
- Video.js v10 docs (Context7 `/videojs/v10`), npm metadata, [Mux: Video.js v10](https://www.mux.com/blog/video-js-v10-is-ready-for-your-mux-videos).

## Approved screen states

States the design does not draw. Approved by the user on 2027-01-02 (answer to OQ-1). `/plan-build` must carry this table.

| State | Behavior |
|-------|----------|
| Video unknown or not published | 404 screen with "Video not found" |
| Page fails to load | Error screen with a "Try again" button |
| Page loading | No loading screen of its own (keeps the real 404); the player shows an indicator while the video loads |
| Playback fails | Message over the player, "This video can't be played. Reload the page.", with a reload button |
| No description | The description block is not shown |
| Short description (up to 3 lines) | Shown in full, without a "Show more" button |
| No suggestions, or reading them fails | Empty sidebar, no message; the video works normally |
