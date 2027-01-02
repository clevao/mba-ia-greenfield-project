---
scope_type: phase
related_phases: [5]
status: decided
date: 2027-01-02
scope_description: "Backend for the video watch page: anonymous access, view counting, same-category suggestions, playback and download URLs, and unlisted videos."
covers_capabilities:
  - "Contagem de visualizações"
  - "Sugestões de vídeos da mesma categoria na sidebar"
  - "Acesso anônimo à visualização de vídeos"
  - "Botão de download do vídeo"
  - "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)"
---

# Technical Decisions — Phase 05: Video Watch Page (backend)

_Subprojects in scope:_

- `nestjs-project/` — public read endpoints, view counting, suggestions, playback and download URLs.
- `next-frontend/` — deferred to the frontend slice (player, layout, description collapse, download button, page `/v/<public_id>`). TD-01 to TD-05 marked `Cross-layer` fix the contract that slice must follow.

Already settled, not reopened here:

- Download and streaming use presigned GET URLs, and anonymous viewers are included (`phase-03-video-upload/TD-05`).
- A video is public-facing when `status = ready` and `published_at` is set; `visibility` is `public` or `unlisted` (`phase-04-video-channel-management/TD-01`). Unlisted videos therefore open by link and are left out of every listing, suggestions included. The link is protected by the random `public_id` (`phase-03-video-upload/TD-07`).
- The dashboard already returns `views_count` as zero; this phase fills it (`phase-04-video-channel-management/TD-05`).

---

## TD-01: Contract for anonymous access to a video

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Acesso anônimo à visualização de vídeos", "Botão de download do vídeo", "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)"

**Context:** `GET /videos/:publicId`, `/stream` and `/download` are owner-only today and return the owner's view of the video. The watch page needs the same video read by anyone. `JwtAuthGuard` has only two modes: token required, or `@Public()`, which ignores the token.

**Options:**

### Option A: Separate public routes (`/watch/:publicId`)
- New `@Public()` endpoints for the watch data and download, serving only published and ready videos; anything else is 404. Owner endpoints do not change.
- **Pros:** one response shape and one access rule per route; no change to authentication; owner fields cannot leak.
- **Cons:** the owner cannot preview a draft on `/v/<public_id>`; some parallel endpoints.

### Option B: Optional authentication on the existing `/videos/:publicId` routes
- The guard gains an optional mode: the owner sees any state, everyone else only published videos.
- **Pros:** owner preview on the watch page; no duplicated routes.
- **Cons:** one route with two audiences and two response shapes; new guard behavior; changes the contract the edit screen already uses.

**Recommendation:** **Option A** — the phase asks for anonymous viewing, not owner preview, and keeping the owner contract untouched is safer.

**Decision:** A (Separate public routes)

---

## TD-02: Lifetime of the playback URL

**Scope:** Cross-layer

**Capability:** Acesso anônimo à visualização de vídeos

**Context:** Signed URLs last 3600 s (`STORAGE_URL_EXPIRATION_SECONDS`, shared with upload part URLs). A player sends a new Range request on seek and while buffering, so a long video or a paused tab can start failing after an hour. The expiry behavior of SeaweedFS mid-playback was not tested here. Depends on TD-01.

**Options:**

### Option A: Keep 1 hour; the player asks for a new URL on error
- The watch data carries the URL and `expires_at`; the frontend refetches and restores the position.
- **Pros:** no backend change; short exposure of a copied URL.
- **Cons:** recovery logic in the player; visible interruption.

### Option B: Longer lifetime for playback only
- A separate setting (for example 6 h) signs the playback URL; uploads and download keep 1 h.
- **Pros:** covers normal viewing sessions with no player logic.
- **Cons:** one more environment variable; a copied URL, or an unpublished video, stays reachable for longer. SigV4 caps it at 7 days.

### Option C: Stable API URL that redirects to a fresh signed URL
- The player points at an endpoint that answers 302.
- **Pros:** access is checked again each time the endpoint is hit.
- **Cons:** browsers may keep using the redirected URL for later ranges (not verified), which would not solve expiry; more traffic on the API.

**Recommendation:** **Option B** — simplest way to avoid broken playback; the longer exposure is acceptable for videos that anyone with the link may already watch and download.

**Decision:** B (Longer lifetime for playback only)
**Revisions:**
- 2027-01-02 — Playback URL lifetime set to 6 hours; uploads and download keep 1 hour. Rationale: user's answer to AMB-1.

---

## TD-03: When a view is counted

**Scope:** Cross-layer

**Capability:** Contagem de visualizações

**Context:** The plan asks for a view count without saying what a view is. The frontend reads public data on the server (`lib/channels/public.ts`), where page renders and prefetches are not the same as someone watching.

**Options:**

### Option A: Count when the watch data is read
- The GET of TD-01 increments the counter.
- **Pros:** nothing extra on the frontend.
- **Cons:** counts prefetches, crawlers and reloads; a GET with side effects.

### Option B: Explicit call when playback starts
- `POST /watch/:publicId/views`, sent by the player on the first `play`.
- **Pros:** counts real playback starts; reads stay free of side effects.
- **Cons:** the frontend must send it; a one-second play counts.

### Option C: Explicit call after a minimum watched time
- The same POST, sent only after a threshold (for example 10 s, or half of a shorter video).
- **Pros:** closer to "watched".
- **Cons:** threshold rule in the player; the server cannot verify it.

**Recommendation:** **Option B** — a clear meaning at low cost; a threshold can be added later without changing the endpoint.

**Decision:** B (Explicit call when playback starts)

---

## TD-04: Repeated views and view storage

**Scope:** Cross-layer

**Capability:** Contagem de visualizações

**Context:** Without a limit, reloading or calling the endpoint in a loop inflates the count. Requests reach the API through the Next.js server, so the API sees the same IP for every visitor unless the frontend identifies them. Depends on TD-03.

**Options:**

### Option A: Counter column, no deduplication
- `view_count` on `videos`, atomic increment on every call.
- **Pros:** smallest; no viewer identification.
- **Cons:** trivially inflated.

### Option B: Counter column plus a time window in Redis
- `SET NX EX` on a viewer + video key; increment only when the key is new. The viewer is the user id or an anonymous id kept in a cookie by the Next.js server and forwarded to the API.
- **Pros:** stops reload inflation; Redis already runs; no data growth in PostgreSQL.
- **Cons:** the API uses Redis outside the queue (`ioredis` becomes a direct dependency); a client that discards the cookie counts again.

### Option C: `video_views` table
- One row per view; duplicates are found by query, and the total is a count or a cached column.
- **Pros:** history for future reports or rankings.
- **Cons:** table grows without bound; stores viewer data that no capability asks for.

**Recommendation:** **Option B** — reasonable protection for the project's size. It is not fraud-proof.

**Decision:** B (Counter column plus a Redis time window)
**Libraries:** ioredis
**Revisions:**
- 2027-01-02 — A repeated view of the same video by the same viewer is ignored for 1 hour. Rationale: user's answer to AMB-2.

---

## TD-05: Which videos are suggested

**Scope:** Cross-layer

**Capability:** Sugestões de vídeos da mesma categoria na sidebar

**Context:** The sidebar lists videos of the same category as the current one, excluding it, among published, public and ready videos. With a small catalog a category may have few or no other videos. Response contract: a fixed-size list (for example 12), not paginated.

**Options:**

### Option A: Same category, latest publication first
- **Pros:** literal to the capability; same order as the public channel page; new videos get exposure.
- **Cons:** the sidebar can be empty; popularity is ignored.

### Option B: Same category, most viewed first
- **Pros:** surfaces popular videos.
- **Cons:** new videos rarely appear; depends on TD-04 for meaningful numbers.

### Option C: Same category first, completed with recent videos of others
- Fills the remaining slots with the latest public videos.
- **Pros:** the sidebar is rarely empty.
- **Cons:** goes beyond "same category"; two queries and a merge rule.

**Recommendation:** **Option A** — matches the capability exactly. Choose C if an empty sidebar is unacceptable.

**Decision:** A (Same category, latest publication first)
**Revisions:**
- 2027-01-02 — The suggestion list returns up to 12 videos, without pagination. Rationale: user's answer to AMB-3.

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Cross-layer | Anonymous access contract | Separate public routes | A (Separate public routes) |
| TD-02 | Cross-layer | Playback URL lifetime | Longer lifetime for playback only | B (Longer lifetime for playback only) |
| TD-03 | Cross-layer | When a view is counted | On playback start | B (Explicit call when playback starts) |
| TD-04 | Cross-layer | Repeated views and storage | Counter + Redis window | B (Counter column plus a Redis time window) |
| TD-05 | Cross-layer | Suggestion selection | Same category, latest first | A (Same category, latest publication first) |

## Notes

- Versions read from the installed packages: `bullmq` 5.81.6 with `ioredis` 5.11.1. The current BullMQ documentation (v6) lists `ioredis` as an optional peer dependency, so TD-04 Option B should declare it in `package.json`.
