---
scope_type: phase
related_phases: [4]
status: decided
date: 2027-01-01
scope_description: "Frontend slice of Phase 04: video edit and publication screens, channel dashboard, channel editing, public channel page and the BFF around them."
covers_capabilities:
  - "Categorias de vídeo disponíveis na plataforma"
  - "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada"
  - "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)"
  - "Fluxo de rascunho → publicação"
  - "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)"
  - "Edição de vídeos a partir do painel"
  - "Edição das informações do canal: nickname, nome e descrição"
  - "Página pública do canal com informações e listagem de vídeos"
  - "Logout"
depends_on_slices: [phase-04-video-channel-management]
---

# Technical Decisions — Phase 04 Frontend: Gerenciamento de Vídeos e Canal

_Subprojects in scope:_

- `next-frontend/` — edit/publish form, channel dashboard, channel settings, public channel page and new BFF routes.
- `nestjs-project/` — one small addition to the dashboard listing (TD-06). The rest of the backend slice is implemented, merged and unchanged.

**Already decided, not reopened:**

- The browser calls only same-origin `/api/**`; only the server reads `API_URL` (`next-frontend-config-base/TD-03`).
- Mutations are a client `fetch` to a Route Handler, not Server Actions (`phase-02-auth-frontend/TD-05`). Forms use `react-hook-form` + Zod (`phase-02-auth-frontend/TD-04`).
- Session in an `iron-session` cookie, refreshed inside the BFF (`phase-02-auth-frontend/TD-02`, `TD-03`).
- Authenticated pages are guarded by the layout of a route group (`phase-03-video-upload-frontend/TD-05`).
- The upload belongs to the upload page, with a leave warning (`phase-03-video-upload-frontend/TD-03`).
- Presigned thumbnail URLs are rendered with `next/image` `unoptimized` (current `video-preview-card.tsx`).
- Publication model, categories, multipart thumbnail (2 MB), page-number pagination and channel address by nickname (`phase-04-video-channel-management/TD-01` to `TD-07`).
- Types are generated from the committed `openapi.json` (`next-frontend-openapi-typing/TD-02`). The frontend copy predates the Phase 04 endpoints and has to be synced.

**Screens** (Figma file `GQWfeZlsBgxDq1AZLuOzI2`, page "Pages", seen in the browser): `156:2110` (upload with the edit form), `156:2790` (edit/publish video), `152:1824` (my videos list), `155:1926` (public channel), `154:1367` (channel settings) and `150:1267` (account menu with "Edit Channel").

---

## TD-01: Loading data on signed-in screens

**Scope:** Frontend

**Capability:** Transversal — covers: "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)", "Edição de vídeos a partir do painel", "Edição das informações do canal: nickname, nome e descrição", "Logout"

**Context:** Dashboard, edit form and channel settings read the user's own data. A Server Component cannot set cookies (Next 16 `cookies` docs). The BFF renews the session by rotating the refresh token and storing the new pair in the cookie, and the API rejects a reused refresh token. A renewal made while rendering a Server Component would be lost.

**Options:**

### Option A: Client fetch through Route Handlers, own hook
- The page renders the frame; a Client Component calls `GET /api/...` and handles loading, error and reload after a mutation.
- **Pros:** reuses `forwardAsUser`/`withRefresh` as is; same pattern as the upload status; no dependency.
- **Cons:** loading state on every visit; each screen's cache and reload logic is ours.

### Option B: Client fetch through Route Handlers with SWR
- Same path, with SWR handling deduplication, revalidation and reload after mutations.
- **Pros:** less hand-written code across several screens.
- **Cons:** new dependency and a second style next to `use-video-status`.

### Option C: Server Components, with renewal in `proxy.ts`
- `proxy.ts` renews an expired token before rendering; the page reads the API on the server.
- **Pros:** first paint already has data.
- **Cons:** a second place that renews sessions. If it does not share the in-flight map of `lib/auth/refresh.ts`, concurrent renewals can reuse a token and end the session.

**Recommendation:** **Option A** — it keeps renewal in one place, and three screens do not yet justify a library.

**Decision:** A (Client fetch through Route Handlers, own hook)

**Renders in:** frontend-runtime

---

## TD-02: Rendering the public channel page

**Scope:** Frontend

**Capability:** Página pública do canal com informações e listagem de vídeos

**Context:** This is the first page for anonymous visitors. The API routes are public, so the session problem of TD-01 does not apply. Thumbnail URLs are presigned and expire, which limits caching.

**Options:**

### Option A: Server Component reads the API, per request
- The page calls the upstream directly with `params` and `?page=`; unknown channels use `notFound()`.
- **Pros:** content and metadata in the first HTML; real 404; no new BFF route.
- **Cons:** every visit reaches the API; differs from the signed-in screens.

### Option B: Client fetch through Route Handlers
- Same pattern as TD-01 A.
- **Pros:** one way of loading data in the app.
- **Cons:** spinner for visitors, no useful metadata for shared links, 404 handled by hand.

### Option C: Server Component with timed revalidation
- Responses are cached for less than the URL lifetime.
- **Pros:** less load on the API.
- **Cons:** a change to the channel or to visibility shows late; the root layout reads the session, so only the data is cached.

**Recommendation:** **Option A** — public content is where server rendering pays off, and an unpublished video disappears at once.

**Decision:** A (Server Component reads the API, per request)

**Revisions:**
- 2027-01-01 — The public channel page calls the API on the server through a `server-only` module, without a token, as an exception to "Route Handlers are the only NestJS caller" (`next-frontend-config-base/TD-03`). The exception covers public data only. Rationale: user's answer to ICC-1.

---

## TD-03: Path of the public channel page

**Scope:** Frontend

**Capability:** Página pública do canal com informações e listagem de vídeos

**Context:** The backend addresses channels by nickname (`^[a-z0-9_]{1,50}$`, only `me` reserved). The frontend path ends up in shared links. In the App Router, a folder starting with `@` is a parallel route slot, not a URL segment.

**Options:**

### Option A: `/c/<nickname>`
- A plain dynamic segment.
- **Pros:** cannot collide with app routes; short, like `/v/<public_id>`.
- **Cons:** less recognizable than a handle.

### Option B: `/@<nickname>`
- A rewrite in `next.config.ts` maps it to an internal dynamic route.
- **Pros:** familiar handle style.
- **Cons:** two paths for one page; links must always use the public one.

### Option C: `/<nickname>`
- A dynamic segment at the root.
- **Pros:** shortest.
- **Cons:** a channel named `upload` or `login` would be unreachable unless the backend reserves those names.

**Recommendation:** **Option A** — no rewrite and no collision rules.

**Decision:** A (`/c/<nickname>`)

---

## TD-04: Where the video edit form lives

**Scope:** Frontend

**Capability:** Transversal — covers: "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada", "Edição de vídeos a partir do painel", "Categorias de vídeo disponíveis na plataforma"

**Context:** Figma `156:2110` shows the form on the upload screen, and the plan also asks to edit from the dashboard. Leaving the upload page during an upload interrupts it.

**Options:**

### Option A: One form component, on the upload page and on an edit route
- `/videos/<public_id>/edit` is opened from the dashboard; the upload page shows the same form beside the progress.
- **Pros:** follows the design; drafts can be filled in while uploading; edit has its own address.
- **Cons:** the component must work while the video is still `processing`.

### Option B: Edit route only
- The upload page offers a link to it when sending ends.
- **Pros:** simplest; one context to test.
- **Cons:** departs from the design; the user waits for the upload before typing.

### Option C: Dialog in the dashboard, plus the form on the upload page
- Editing opens over the list.
- **Pros:** the list keeps its page and position.
- **Cons:** no address for editing; a long form in a dialog, with no known design.

**Recommendation:** **Option A** — the only one that matches the upload frame and serves the dashboard with the same code.

**Decision:** A (One form component, on the upload page and on an edit route)

---

## TD-05: Saving, thumbnail and publishing

**Scope:** Frontend

**Capability:** Transversal — covers: "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada", "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)", "Fluxo de rascunho → publicação"

**Context:** The API has three separate calls: `PATCH` for the fields, `PUT .../thumbnail` for the image and `PUT .../publication` to publish. Publishing needs `status = ready`, a title and a category. This decides what each button does and what a partial failure looks like.

**Options:**

### Option A: Explicit Save and Publish; thumbnail sent on selection
- Choosing an image uploads it at once. "Save" sends the fields; "Publish" saves pending fields and then publishes.
- **Pros:** each failure has one clear place; the preview is the stored image.
- **Cons:** the image changes even if the user does not press "Save", including on a published video.

### Option B: One Save for everything
- The image waits in the form; "Save" sends it and then the fields.
- **Pros:** nothing changes before "Save".
- **Cons:** one button can half succeed, and the form has to say which part failed.

### Option C: Autosave
- Fields are saved as the user types or leaves them; only "Publish" is explicit.
- **Pros:** nothing is lost.
- **Cons:** edits to a published video go public immediately; more requests and states.

**Recommendation:** **Option A** — simplest failure handling; if the immediate image change is unwanted, choose B.

**Decision:** A (Explicit Save and Publish; thumbnail sent on selection)

---

## TD-06: Description and duration in the dashboard listing

**Scope:** Cross-layer

**Capability:** Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)

**Context:** Figma `152:1824` shows a description and a duration for each video. `GET /channels/me/videos` returns neither, although both are stored.

**Options:**

### Option A: Add `description` and `duration_seconds` to each item
- The listing DTO and `openapi.json` gain the two fields.
- **Pros:** the screen matches the design; additive change, no migration.
- **Cons:** reopens the backend in the frontend slice.

### Option B: Show the list without them
- **Pros:** no backend change.
- **Cons:** departs from the design; videos are harder to tell apart.

**Recommendation:** **Option A** — small additive change for data that already exists.

**Decision:** A (Add `description` and `duration_seconds` to each item)

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Frontend | Data loading on signed-in screens | A (client fetch, own hook) | A |
| TD-02 | Frontend | Rendering the public channel page | A (Server Component per request) | A |
| TD-03 | Frontend | Public channel path | A (`/c/<nickname>`) | A |
| TD-04 | Frontend | Where the edit form lives | A (shared form: upload page and edit route) | A |
| TD-05 | Frontend | Saving, thumbnail and publishing | A (Save and Publish; thumbnail on selection) | A |
| TD-06 | Cross-layer | Description and duration in the dashboard listing | A (add both fields) | A |

## Approved differences from the design

Approved by the user on 2027-01-01. The plan has to carry these.

| Screen | Rule |
|--------|------|
| All | Leave out what the API does not have: banner, avatar, subscribers and "Subscribe", filters, search, sorting, views on the public channel page, "Last updated" |
| Edit video (`156:2790`) | No file name in the side card. Add "Publish" and "Unpublish" buttons in the style of the design |
| My videos (`152:1824`) | Add the status of each video and page-number pagination, in the style of the design |
| Upload and edit (`156:2110`, `156:2790`) | Their "Channel Settings" heading is a slip in the design; do not copy it |
| My videos | Clicking the thumbnail or the title opens the edit page |
| Upload | The upload keeps "Cancel"; the form's button is "Discard changes" |
| Upload and edit | The "Checks complete" line says whether the video can be published and what is missing |
| Public channel | No "Video" / "About" tabs |
| Public channel, signed out | A "Sign in" button replaces "+" and the avatar |
| Account menu | The channel name opens `/c/<nickname>`; "Sign Out" uses the existing logout route |
| Category select | Names shown in English, mapped in the frontend from the API name (unknown names shown as received): Music, Gaming, Education, Entertainment, Sports, News, Technology, Other |
| Routes | Dashboard at `/my-videos`, channel settings at `/settings/channel` |

Screen states without a Figma frame are listed below.

## Approved screen states (no Figma frame)

Approved by the user on 2027-01-01.

| Screen | State | Behaviour |
|---|---|---|
| Signed-in screens | Loading | Skeletons shaped like the content |
| Signed-in screens | Loading fails | Message in place of the content and a "Try again" button |
| Signed-in screens | Session expired | Goes to `/login` and returns to the same page |
| Upload and edit | Saving | Buttons disabled, "Saving..." |
| Upload and edit | Saved | "Changes saved" near the buttons |
| Upload and edit | Save or publish fails | Message near the buttons; the form keeps what was typed |
| Upload and edit | Invalid field | Message below the field |
| Upload and edit | Thumbnail of wrong type or over 2 MB | Message below the thumbnail; the current one is kept |
| Upload and edit | Video `processing` | Form editable; "Publish" disabled, with the reason |
| Upload and edit | Video `failed` | Warning that processing failed; can edit, cannot publish |
| Upload and edit | Missing title or category | "Publish" disabled; the checks line says what is missing |
| Upload and edit | Published or unpublished | "Video published" or "Video moved to draft"; the button switches |
| Edit video | Video unknown or owned by someone else | "Video not found" and a link to "Your videos" |
| My videos | No videos | "No videos yet" and an "Upload video" button |
| My videos | Row without thumbnail | Grey block with a video icon |
| Public channel | Unknown channel | 404 page "Channel not found" with a link to the home page |
| Public channel | No videos | Normal header and "This channel has no videos yet" |
| Public channel | Loading fails | Error screen with "Try again" |
| Channel settings | Nickname taken | "This handle is already taken" below the field |
| Channel settings | Invalid format | "Use 1–50 lowercase letters, numbers or _" below the field; `me` is reserved |
| Channel settings | Saving and saved | Same as the video form |

## Notes for planning

- The `(app)` layout redirects to `/login?returnTo=/upload` for every page in the group; with more pages the return path has to follow the page.
- `TopNav` requires an email, so the public channel page needs a shell that also works for anonymous visitors.
- The login route stores `channelSlug: ""`. Links to "my channel" need the nickname from `GET /channels/me`, and it changes when the user edits it.
- Changing the nickname breaks old channel links (backend TD-07); the settings screen should say so.
- Found in current code, outside this scope: `app/api/auth/login/route.ts` logs the upstream response, including tokens.

## Sources

- Installed Next.js 16.2.6 docs (`next-frontend/node_modules/next/dist/docs/`): `cookies`, `image`.
- Next.js parallel and dynamic routes (v16.2.9 docs, via Context7): <https://github.com/vercel/next.js/blob/v16.2.9/docs/01-app/03-api-reference/03-file-conventions/parallel-routes.mdx>
