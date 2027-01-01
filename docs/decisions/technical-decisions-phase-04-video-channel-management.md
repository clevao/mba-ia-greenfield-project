---
scope_type: phase
related_phases: [4]
status: decided
date: 2027-01-01
scope_description: "Backend for video and channel management: categories, video editing and custom thumbnail, visibility, draft and publication, channel dashboard listing, channel editing and the public channel page."
covers_capabilities:
  - "Categorias de vídeo disponíveis na plataforma"
  - "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada"
  - "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)"
  - "Fluxo de rascunho → publicação"
  - "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)"
  - "Edição de vídeos a partir do painel"
  - "Edição das informações do canal: nickname, nome e descrição"
  - "Página pública do canal com informações e listagem de vídeos"
---

# Technical Decisions — Phase 04: Gerenciamento de Vídeos e Canal (backend)

_Subprojects in scope:_

- `nestjs-project/` — data model, endpoints for editing, publishing, listing and the public channel page.
- `next-frontend/` — no screen decisions here; it gets its own slice. The TDs marked `Cross-layer` fix the contract it will follow.

**Already decided, not reopened:**

- Errors use `{ statusCode, error, message }` with domain codes (`phase-02-auth/TD-07`); input validation uses class-validator (`phase-02-auth/TD-06`).
- Storage is private and read through short-lived presigned URLs (`phase-03-video-upload/TD-05`).
- Videos are identified publicly by `public_id` (`phase-03-video-upload/TD-07`).
- The browser talks only to the Next.js BFF (`next-frontend-config-base/TD-03`).
- The OpenAPI document is the contract source for the frontend (`openapi-docs-nestjs/TD-02`).

**Current state that shapes the options:**

- `videos.status` is `draft | processing | ready | failed`. Here `draft` means "upload not finished", not "not published".
- `videos` has no description, category, visibility or publication date. `channels` already has `name`, `nickname` (unique) and `description`.
- The worker writes `thumbnail_key` when processing finishes.
- A global throttler allows 10 requests per minute; only the videos and health controllers skip it.

---

## TD-01: Publication state model

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Fluxo de rascunho → publicação", "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)"

**Context:** The plan needs draft → publication, and `status` already describes the processing lifecycle. The API contract, the dashboard's status column and every public query depend on how the two relate.

**Options:**

### Option A: `published_at` (nullable) + `visibility`, next to `status`
- `status` keeps meaning processing. A video is public-facing when `status = ready` and `published_at` is set; `visibility` is `public` or `unlisted`. Publishing is an explicit action.
- **Pros:** no change to the Phase 03 state machine or worker; `published_at` also answers "time since publication"; visibility can be edited before publishing.
- **Cons:** the dashboard label is derived from two fields; `status = draft` and "unpublished draft" share a word and need clear names in the contract.

### Option B: Second enum `publication_status` (`draft`, `published`) + `published_at` + `visibility`
- The publication state is stored explicitly.
- **Pros:** self-describing; room for future states such as scheduled.
- **Cons:** two columns that must stay consistent (`published` without a date, or the reverse).

### Option C: Extend `status` with `published`
- One lifecycle: `draft → processing → ready → published`.
- **Pros:** one field to read.
- **Cons:** mixes processing and publication; the worker, upload checks and delivery checks that test `ready` must all change; unpublishing means going back to `ready`.

**Recommendation:** **Option A** — smallest contract change, and nothing built in Phase 03 has to move.

**Decision:** A (published_at + visibility)
**Libraries:** —
**Revisions:**
- 2027-01-01 — A published video can go back to draft (unpublish). Publishing requires processing finished (`status = ready`), a title and a category. Rationale: user's answer to AMB-1.

---

## TD-02: Category model

**Scope:** Cross-layer

**Capability:** Categorias de vídeo disponíveis na plataforma

**Context:** Videos need a category now; Phase 05 suggests by category and Phase 07 filters the home page by it. The frontend needs the list to build the select.

**Options:**

### Option A: `categories` table, filled by a migration, exposed by `GET /categories`
- `videos.category_id` references it; the list is fixed by the platform, with no management endpoints.
- **Pros:** referential integrity; new categories need only a data migration; the frontend does not hardcode the list.
- **Cons:** one more table, endpoint and join.

### Option B: PostgreSQL enum column
- The values live in the type and in the TypeScript enum, so they appear in OpenAPI.
- **Pros:** no table or endpoint; typed end to end by codegen.
- **Cons:** changing values means altering a type; display names must be kept in the frontend.

**Recommendation:** **Option A** — the data migration runs in every environment, unlike the current seed script, and later phases query by category.

**Decision:** A (tabela preenchida por migration)
**Libraries:** —
**Revisions:**
- 2027-01-01 — Initial categories: Música, Jogos, Educação, Entretenimento, Esportes, Notícias, Tecnologia, Outros. Rationale: user's answer to AMB-2.

---

## TD-03: Custom thumbnail upload

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada", "Edição de vídeos a partir do painel"

**Context:** The owner sends an image that replaces the generated thumbnail. It must be limited in size and type. In every option the custom image should get its own column (e.g., `custom_thumbnail_key`), so the worker cannot overwrite it.

**Options:**

### Option A: Multipart request to the API
- `FileInterceptor` + `ParseFilePipe` (`MaxFileSizeValidator`, `FileTypeValidator`, which checks magic numbers) and the API writes to storage. The BFF relays the form.
- **Pros:** one request; validated before it is stored; built into NestJS 11, no new dependency.
- **Cons:** image bytes pass through BFF and API.

### Option B: Presigned PUT + confirm call
- The browser sends the file to storage, then asks the API to attach it.
- **Pros:** same idea as the video upload; API stays out of the data path.
- **Cons:** three steps; size and content are only checked afterwards; leftover objects need cleanup.

### Option C: Presigned POST with a size policy + confirm call
- Like B, with `content-length-range` in the policy.
- **Pros:** storage rejects oversized files.
- **Cons:** needs `@aws-sdk/s3-presigned-post`; I found no confirmation that SeaweedFS enforces the policy, so it must be tested first; content is still not verified.

**Recommendation:** **Option A** — for an image of a few MB, validating before storing is worth more than keeping the bytes out of the API. Suggested limit: 2 MB, JPEG, PNG or WebP, stored as sent (no resizing).

**Decision:** A (multipart pela API)
**Libraries:** @nestjs/platform-express
**Revisions:**
- 2027-01-01 — The custom thumbnail has its own column (e.g. `custom_thumbnail_key`), so the worker does not overwrite it. Rationale: condition stated for every option of this TD.

---

## TD-04: Thumbnail delivery in listings

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)", "Página pública do canal com informações e listagem de vídeos"

**Context:** Listings show many thumbnails, including to anonymous visitors. Phase 03 decided presigned URLs for streaming and download; whether listing images follow it affects caching on both sides.

**Options:**

### Option A: Presigned URL per item in the response
- Same as the current `thumbnail_url`.
- **Pros:** nothing new; bucket stays private; drafts need no special care.
- **Cons:** the URL changes on every response, so browser and `next/image` caches miss; it expires on long-open pages.

### Option B: Stable API URL that redirects to a presigned URL
- `GET /videos/:publicId/thumbnail` checks access and answers 302.
- **Pros:** stable address; bucket stays private.
- **Cons:** one request per image through the BFF and API; access rules for a second route.

### Option C: Public-read prefix for thumbnails
- Thumbnails live under a prefix readable without signature.
- **Pros:** cacheable and CDN-ready.
- **Cons:** thumbnails of drafts are reachable by anyone who has the URL; needs a bucket policy and moving the existing objects.

**Recommendation:** **Option A** — consistent with Phase 03 and enough for this volume; caching can be revisited with the home page in Phase 07.

**Decision:** A (URL assinada por item)

---

## TD-05: Views, likes and comment counts before they exist

**Scope:** Cross-layer

**Capability:** Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)

**Context:** The dashboard lists three counters, but views arrive in Phase 05 and likes and comments in Phase 06. The response shape decided now is what the dashboard screen is built on.

**Options:**

### Option A: Response always returns the three counts, as constant zero
- The fields are in the DTO; no columns yet. Each later phase fills its own.
- **Pros:** stable contract and complete screen; no schema guessed ahead of the feature.
- **Cons:** zeros that are not measured until later phases.

### Option B: Counter columns now, default zero
- `view_count`, `like_count`, `comment_count` on `videos`.
- **Pros:** contract and queries ready.
- **Cons:** this phase owns data of later ones and fixes how they will be counted.

### Option C: Omit the fields until their phases
- **Pros:** the API only reports what exists.
- **Cons:** the dashboard is delivered without columns the plan asks for, and is reworked twice.

**Recommendation:** **Option A** — delivers the planned screen without deciding Phase 05 and 06 storage.

**Decision:** A (campos retornados como zero)

---

## TD-06: Listing pagination contract

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)", "Página pública do canal com informações e listagem de vídeos"

**Context:** These are the first listing endpoints. The shape will likely be reused by Phase 07.

**Options:**

### Option A: Page number — `?page=&limit=` returning `{ items, page, limit, total }`
- **Pros:** simple; supports numbered pages and totals in a dashboard; easy to keep in the URL.
- **Cons:** items can repeat or be skipped when videos are added between pages; large offsets get slower.

### Option B: Cursor — `?cursor=&limit=` returning `{ items, next_cursor }`
- Keyset on date and id.
- **Pros:** stable under inserts; suits infinite scroll.
- **Cons:** no total and no jump to a page; more code on both sides.

**Recommendation:** **Option A** — one channel's videos are a small set, and a dashboard benefits from totals. Phase 07 allows either pagination or infinite scroll.

**Decision:** A (paginação por número de página)

---

## TD-07: Channel address and nickname changes

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Edição das informações do canal: nickname, nome e descrição", "Página pública do canal com informações e listagem de vídeos"

**Context:** The public page needs an address, and the nickname becomes editable. What happens to shared links after a change must be chosen before the route exists.

**Options:**

### Option A: Address by nickname, old links stop working
- Route by nickname; a freed nickname can be taken by someone else.
- **Pros:** readable URL; nothing extra to store.
- **Cons:** broken links, and an old link can later open another channel.

### Option B: Address by nickname, with history
- Old nicknames are stored, stay reserved and redirect to the current one.
- **Pros:** readable and links survive.
- **Cons:** new table, lookup and redirect in the frontend.

### Option C: Address by a stable identifier
- Route by channel id (or a short public id); the nickname is only shown.
- **Pros:** links never break; no rules about nickname reuse.
- **Cons:** URL is not readable.

**Recommendation:** **Option A** — simplest readable address for the project's size. If links must not be taken over by another channel, choose B.

**Decision:** A (endereço pelo nickname)

---

## TD-08: Rate limit on the new read and edit endpoints

**Scope:** Backend

**Capability:** Transversal — covers: "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)", "Página pública do canal com informações e listagem de vídeos"

**Context:** The global limit of 10 requests per minute is counted per client IP. With the BFF, the API sees the frontend server's address, so all visitors of the public page would share one quota.

**Options:**

### Option A: `@SkipThrottle()` on the new controllers
- The same as `VideosController` today; the limit stays on authentication.
- **Pros:** one line; no shared-quota failures.
- **Cons:** no protection on public reads.

### Option B: Higher named limit for these routes
- A second, generous limit for reads and edits.
- **Pros:** some protection against runaway clients.
- **Cons:** still one quota shared by all visitors, so the number is hard to choose.

### Option C: Throttle by the real visitor address
- The BFF forwards the client IP and the API trusts it from the BFF only.
- **Pros:** fair per-visitor limits.
- **Cons:** proxy trust configuration and changes in the frontend; the API port is also exposed directly.

**Recommendation:** **Option A** — follows the existing pattern; abuse protection belongs to production preparation (Phase 07).

**Decision:** A (SkipThrottle nos novos controllers)

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Cross-layer | Publication state model | A (`published_at` + `visibility`) | A |
| TD-02 | Cross-layer | Category model | A (table filled by migration) | A |
| TD-03 | Cross-layer | Custom thumbnail upload | A (multipart to the API) | A |
| TD-04 | Cross-layer | Thumbnail delivery in listings | A (presigned URL per item) | A |
| TD-05 | Cross-layer | Counts before they exist | A (fields returned as zero) | A |
| TD-06 | Cross-layer | Listing pagination contract | A (page number) | A |
| TD-07 | Cross-layer | Channel address and nickname changes | A (by nickname) | A |
| TD-08 | Backend | Rate limit on new endpoints | A (skip throttle) | A |
