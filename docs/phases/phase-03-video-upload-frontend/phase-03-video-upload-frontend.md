---
kind: phase
name: phase-03-video-upload-frontend
test_specs_aware: true
sources_mtime:
  docs/phases/phase-03-video-upload-frontend/context.md: "2027-01-01T15:34:46.546608-03:00"
  docs/decisions/technical-decisions-phase-03-video-upload-frontend.md: "2027-01-01T15:34:46.533674-03:00"
  docs/decisions/technical-decisions-next-frontend-openapi-typing.md: "2026-12-31T17:44:08.398963-03:00"
  docs/decisions/technical-decisions-next-frontend-config-base.md: "2026-12-31T17:44:08.392479-03:00"
  docs/decisions/technical-decisions-next-frontend-msw-foundation.md: "2026-12-31T17:44:08.396953-03:00"
---

# Phase 03 — Upload e Processamento de Vídeos (frontend)

## Objective

Deliver the `/upload` page in `next-frontend`: upload of videos up to 10 GiB sent in parts straight to object storage, with automatic draft creation, resume, cancellation, processing tracking and the video's unique link.

---

## Step Implementations

### SI-03.0.1 — Infra: install the progress primitive

**Description:** Install the shadcn `progress` primitive and make its fill visible in dark mode.

**Technical actions:**

1. Run `npx shadcn@latest add progress` inside the container — generates `components/ui/progress.tsx`
2. Point the track at `--progress-track` and the indicator at `--primary`
3. In `app/globals.css`, set the dark-mode `--progress-track` to `#3d3d3d`

**Tests:** _(empty — Infra)_

**Dependencies:** none

**Acceptance criteria:**

- The progress fill is distinguishable from the track in light and dark themes
- `npx tsc --noEmit` exits with code 0

---

---

### SI-03.0.2 — Icons of the shell

**Description:** Custom SVG icons for the header and side menu.

**Technical actions:**

1. Create `components/icons/menu-icon.tsx` and `add-icon.tsx`
2. Create `components/icons/home-icon.tsx`, `your-videos-icon.tsx` and `thumbs-up-icon.tsx`

**Tests:** _(empty — icons are not unit-tested, per testing-guide-next-frontend)_

**Dependencies:** none

**Acceptance criteria:**

- Each icon follows the shape of the existing files in `components/icons/`; no icon library is added

---

### SI-03.0.3 — Icons of the upload views

**Description:** Custom SVG icons for the drop zone, upload row and preview card.

**Technical actions:**

1. Create `components/icons/upload-icon.tsx` and `video-file-icon.tsx`
2. Create `components/icons/play-icon.tsx`, `image-icon.tsx` and `copy-icon.tsx`

**Tests:** _(empty — icons are not unit-tested, per testing-guide-next-frontend)_

**Dependencies:** none

**Acceptance criteria:**

- Each icon follows the shape of the existing files in `components/icons/`; no icon library is added

---

### SI-03.0.4 — Minimal header and side menu

**Description:** Presentational shell shared by authenticated pages.

**Technical actions:**

1. Create `components/layout/top-nav.tsx` — menu toggle, logo, create button (to `/upload`), avatar
2. Create `components/layout/side-nav.tsx` — 256px column with "Home" and the "You" group
3. Create `components/layout/side-nav-item.tsx` — active and disabled states

**Tests:** _(empty — presentational; covered by the page E2E)_

**Dependencies:** SI-03.0.2

**Acceptance criteria:**

- "Home" links to `/`; "Your videos" and "Liked videos" are disabled; there is no search or subscriptions entry
- Icon-only buttons have an `aria-label`

---

### SI-03.0.5 — Upload row and preview card

**Description:** Presentational components of the upload and processing view, driven only by props.

**Technical actions:**

1. Create `components/videos/upload-info-row.tsx` — icon, file name, percentage, status label, progress bar
2. Create `components/videos/video-preview-card.tsx` — thumbnail and duration, link with copy button, file name, quality, with empty states

**Tests:** _(empty — presentational; behaviour is tested in SI-03.10b)_

**Dependencies:** SI-03.0.1, SI-03.0.3

**Acceptance criteria:**

- The card renders without thumbnail, duration or quality (video not ready yet)

---

### SI-03.1 — Infra: sync the video contract

**Description:** Bring the backend `/videos` contract into the frontend types.

**Technical actions:**

1. Remove `openapi.json` from `next-frontend/.gitignore`, which contradicts the committed copy decided in `next-frontend-openapi-typing/TD-02`
2. Run `scripts/sync-openapi.sh` on the host
3. Run `npm run openapi:types` in the container — regenerates `lib/api/types.gen.ts`
4. Add the video aliases to `lib/api/contracts.ts` (per `next-frontend-openapi-typing/TD-04`)

**Tests:** _(empty — Infra; `tsc` is the check)_

**Dependencies:** none

**Acceptance criteria:**

- `types.gen.ts` contains the `/videos` paths, and `openapi.json` is tracked by git
- `npx tsc --noEmit` exits with code 0

---

### SI-03.2 — BFF routes that start and feed an upload

**Route:** POST /api/videos, GET .../upload/parts, POST .../upload/part-urls

**Description:** Route Handlers for draft creation, stored parts and URL renewal, plus the upstream fake for videos.

**Technical actions:**

1. Create a server-only helper for authenticated upstream calls: 401 without a session, `withRefresh`, error envelope pass-through
2. Create `app/api/videos/route.ts` (`POST`)
3. Create `app/api/videos/[publicId]/upload/parts/route.ts` (`GET`)
4. Create `app/api/videos/[publicId]/upload/part-urls/route.ts` (`POST`)
5. Create `mocks/handlers/videos.ts` and add it to the barrel — part URLs on a reserved fake host (`http://storage.test`), outcomes selected by reserved file names

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `POST /api/videos` | Integration (MSW): 201, 413, 415, no session, token renewal | `app/api/videos/__tests__/route.integration.test.ts` |
| parts route | Integration (MSW): 200, 404, 409 | `app/api/videos/[publicId]/upload/parts/__tests__/route.integration.test.ts` |
| part-urls route | Integration (MSW): 200, 400, 409 | `app/api/videos/[publicId]/upload/part-urls/__tests__/route.integration.test.ts` |

**Dependencies:** SI-03.1

**Acceptance criteria:**

- `POST /api/videos` with a valid body returns `201` with `public_id`, `part_size` and `parts`
- Any of the routes without a session returns `401` and makes no upstream call
- Upstream errors reach the browser with the same status and envelope
- No access or refresh token appears in a response

---

### SI-03.3 — BFF routes that finish, abort and follow an upload

**Route:** POST .../upload/complete, DELETE .../upload, GET /api/videos/{publicId}

**Description:** The remaining Route Handlers of the upload.

**Technical actions:**

1. Create `app/api/videos/[publicId]/upload/complete/route.ts` (`POST`)
2. Create `app/api/videos/[publicId]/upload/route.ts` (`DELETE`)
3. Create `app/api/videos/[publicId]/route.ts` (`GET`)
4. Extend `mocks/handlers/videos.ts` — processing, ready and failed videos by reserved public ids

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| complete route | Integration (MSW): 202, 409 both codes | `app/api/videos/[publicId]/upload/complete/__tests__/route.integration.test.ts` |
| abort route | Integration (MSW): 204, 409 | `app/api/videos/[publicId]/upload/__tests__/route.integration.test.ts` |
| video route | Integration (MSW): 200, 404 | `app/api/videos/[publicId]/__tests__/route.integration.test.ts` |

**Dependencies:** SI-03.2

**Acceptance criteria:**

- `complete` returns `202` with `public_id` and `status`
- `DELETE` returns `204` with no body
- `GET` on another user's video returns `404 VIDEO_NOT_FOUND`

---

### SI-03.4 — Authenticated route group and return after login

**Description:** Protect `/upload` and bring the user back to it after signing in (per `phase-03-video-upload-frontend/TD-05`).

**Technical actions:**

1. Create `app/(app)/layout.tsx` — redirects to `/login?returnTo=/upload` without a session; renders `TopNav` and `SideNav`
2. Create `lib/auth/return-to.ts` — accepts only same-origin relative paths, default `/`
3. Change `components/auth/login-form.tsx` to navigate to the sanitized `returnTo` after a successful login (today it only calls `router.refresh()`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `return-to.ts` | Unit: relative, absolute, protocol-relative, backslash, empty | `lib/auth/__tests__/return-to.test.ts` |
| `login-form.tsx` | Component: navigates to `returnTo` on success | `components/auth/__tests__/login-form.wiring.test.tsx` |

**Dependencies:** SI-03.0.4

**Acceptance criteria:**

- `/upload` without a session redirects to `/login`
- After signing in from that redirect the user is on `/upload`
- A `returnTo` pointing to another origin is ignored

---

### SI-03.5 — Upload engine

**Description:** Own module without React that sends a file in parts straight to storage (per `phase-03-video-upload-frontend/TD-01`).

**Technical actions:**

1. Create `lib/upload/validate-file.ts` — rules of §API Contracts → Validation Rules, content type from the extension
2. Create `lib/upload/put-part.ts` — `XMLHttpRequest` `PUT` of a `Blob` slice with progress and `ETag`
3. Create `lib/upload/uploader.ts` — 3 parts at once, 3 retries with backoff, overall progress, abort
4. In the uploader, renew expired or missing URLs in batches of at most 100, then call `complete`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `validate-file.ts` | Unit: extensions, empty, 10 GiB boundary | `lib/upload/__tests__/validate-file.test.ts` |
| `put-part.ts` | Unit: progress, missing ETag, network error | `lib/upload/__tests__/put-part.test.ts` |
| `uploader.ts` | Unit: concurrency, retries, URL renewal, abort, completion | `lib/upload/__tests__/uploader.test.ts` |

**Dependencies:** SI-03.1

**Acceptance criteria:**

- At most 3 parts are in flight at any moment, and the file is never read whole into memory
- A part that fails 3 retries stops the upload with a retriable error
- An expired URL is renewed and the part is sent again

---

### SI-03.6 — Resume an interrupted upload

**Description:** Continue after a reload when the same file is chosen again (per `phase-03-video-upload-frontend/TD-02`).

**Technical actions:**

1. Create `lib/upload/resume-store.ts` — keeps `public_id`, file name, size, last-modified date, `part_size` and `part_count` in `localStorage`; no URLs or tokens
2. In the uploader, on a matching file, read the stored parts and send only the missing ones
3. Clear the record on completion, discard, `404` or `409`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `resume-store.ts` | Unit: save, match, clear, corrupt or unavailable storage | `lib/upload/__tests__/resume-store.test.ts` |
| `uploader.ts` resume path | Unit: skips stored parts, handles `409` | `lib/upload/__tests__/uploader-resume.test.ts` |

**Dependencies:** SI-03.5

**Acceptance criteria:**

- Resuming sends only the parts the storage does not have
- A different file does not resume the stored upload

---

### SI-03.7 — Processing status and video formatting

**Description:** Polling hook (per `phase-03-video-upload-frontend/TD-04`) and the helpers that present a video.

**Technical actions:**

1. Create `hooks/use-video-status.ts` — reads `GET /api/videos/{publicId}` every 3 s until `ready` or `failed`
2. In the hook, flag "taking longer than expected" after 10 minutes, stop polling and offer a manual check
3. Create `lib/video/format.ts` — duration, quality label and `{origin}/v/{public_id}` (per `phase-03-video-upload-frontend/TD-07`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `use-video-status.ts` | Unit (`renderHook`, fake timers): stop, timeout, errors, unmount | `hooks/__tests__/use-video-status.test.tsx` |
| `format.ts` | Unit: quality boundaries, vertical video, nulls, link | `lib/video/__tests__/format.test.ts` |

**Dependencies:** SI-03.1

**Acceptance criteria:**

- Polling stops on `ready`, on `failed`, after 10 minutes and on unmount
- A vertical 1080×1920 video is labelled "1080p HD"

---

### SI-03.8 — Where a running upload lives (Setup)

**Frontend Runtime spec:** see `## Technical Specifications` → `### Frontend Runtime` → `#### phase-03-video-upload-frontend/TD-03 — Where a running upload lives`

**Technical actions:**

1. Create `components/upload/use-upload.ts` — the page owns one uploader instance and exposes its state and the actions start, cancel, retry, discard
2. Add the `beforeunload` warning only while parts are being sent

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `use-upload.ts` | Integration (`renderHook`, MSW): state transitions, warning added and removed | `components/upload/__tests__/use-upload.integration.test.tsx` |

**Dependencies:** SI-03.2, SI-03.3, SI-03.6

**Acceptance criteria:**

- Leaving the page during an upload triggers the browser warning; after it ends, it does not

---

### SI-03.9.0 — Drift audit: Tela de upload de vídeo

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1724
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de upload de vídeo`

**Technical actions:**

1. **Drift audit** — with `figma:figma-design-to-code`, compare each reused component of the UI Contract with the design (the Figma plan has a small call quota), and write the section `## Screen: upload-dropzone` of `frontend-drift-report.md` per `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. No code edits.

**Dependencies:** SI-03.0.2, SI-03.0.3, SI-03.0.4

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- Every reused component has one row with a decision
- `git diff --name-only HEAD -- next-frontend` is unchanged by this SI

---

### SI-03.9a — Tela de upload de vídeo (visual shell)

**Route:** /upload
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1724
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de upload de vídeo`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: upload-dropzone`

**Technical actions:**

1. **Apply drift decisions** — apply each row of the report mechanically
2. **Visual shell generation** — with `figma:figma-design-to-code`, build `app/(app)/upload/page.tsx` and `components/upload/upload-dropzone.tsx`, title "Upload Video"

**Dependencies:** SI-03.9.0 + SI-03.4

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- The page compiles and matches the Figma node within the design system components

---

### SI-03.9b — Tela de upload de vídeo (lógica & wiring)

**Test Specs:** see `next-frontend/specs/upload-video.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de upload de vídeo`

**Technical actions:**

1. Make the drop zone a client component wired to `useUpload`: drag-over highlight, drop and "Select files", one file at a time
2. Show validation and draft-creation errors in the zone, with "Try again"
3. Show the interrupted upload with "choose the same file" or "Discard"
4. On `UNAUTHORIZED`, go to `/login?returnTo=/upload`

**Dependencies:** SI-03.9a, SI-03.8

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `components/upload/upload-dropzone.tsx` | Component: drop, select, each error, resume prompt | `components/upload/__tests__/upload-dropzone.test.tsx` |

**Acceptance criteria:**

- A file over 10 GiB, empty or in another format shows a message and creates no draft
- A valid file creates the draft and starts sending
- "Select files" works with the keyboard

---

### SI-03.10.0 — Drift audit: Tela de envio e processamento

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio e processamento`

**Technical actions:**

1. **Drift audit** — with `figma:figma-design-to-code`, compare each reused component with the design and write the section `## Screen: upload-processing` of `frontend-drift-report.md`. No code edits.

**Dependencies:** SI-03.0.1, SI-03.0.5

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- Every reused component has one row with a decision
- `git diff --name-only HEAD -- next-frontend` is unchanged by this SI

---

### SI-03.10a — Tela de envio e processamento (visual shell)

**Route:** /upload
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio e processamento`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: upload-processing`

**Technical actions:**

1. **Apply drift decisions** — apply each row of the report mechanically
2. **Visual shell generation** — with `figma:figma-design-to-code`, build `components/upload/upload-progress-view.tsx` from the row and preview card; the publishing form of the design stays out (Phase 04)

**Dependencies:** SI-03.10.0

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- The view compiles and matches the in-scope part of the Figma node

---

### SI-03.10b — Tela de envio e processamento (lógica & wiring)

**Test Specs:** see `next-frontend/specs/upload-processing.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio e processamento`

**Technical actions:**

1. Switch the page from drop zone to this view when an upload starts; wire percentage and file name to `useUpload`
2. Add "Cancel" with confirmation (no `window.confirm`), and "Retry"
3. Wire `useVideoStatus`: processing, slow processing, ready, failed and "Upload another"
4. Add copy link with "Copied" for 2 s, and `aria-live` on status changes
5. Map the errors per the UI Contract table

**Dependencies:** SI-03.10a, SI-03.9b, SI-03.7

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `upload-progress-view.tsx` | Component: each state, cancel, retry, copy, errors | `components/upload/__tests__/upload-progress-view.test.tsx` |

**Acceptance criteria:**

- The percentage advances during the upload and the status goes to processing, then ready or failed
- Ready shows thumbnail, duration and quality; failed shows `failure_reason`
- Confirmed cancel aborts the upload and returns to the drop zone
- The copied link is `{current origin}/v/{public_id}`

---

## Technical Specifications

### API Contracts

> _BFF tier — frontend-exposed contract. The browser calls the FE-facing route; the route proxies the upstream with the session's access token, renewing it through `withRefresh`. File bytes never pass through these routes: they go from the browser to the presigned storage URLs._

> _The upstream source is `nestjs-project/openapi.json`, which must be synced into `next-frontend/openapi.json` and `lib/api/types.gen.ts` before these routes are written: the generated types have no `/videos` path today._

Common to every route below: no session or failed refresh → `401 UNAUTHORIZED` *(per phase-03-video-upload-frontend/TD-05)*; upstream error envelope `{ statusCode, error, message, code }` is passed through *(derived: project contract source)*.

#### POST /api/videos (SI-03.2)

**forwards-to:** `POST /videos` *(derived: project contract source)*

**Request body:** `CreateVideoDto` *(derived: project contract source — fields per source)*

**Response 201 (FE-facing):** `CreateVideoResponseDto` — `{ public_id, status, part_size, part_count, parts: [{ part_number, url }], expires_at }` *(derived: project contract source; reshape: none)*

**Error responses (FE-facing):**
- 400 validation error, 413 `VIDEO_TOO_LARGE`, 415 `UNSUPPORTED_VIDEO_FORMAT`: pass-through *(derived: project contract source)*

---

#### GET /api/videos/{publicId}/upload/parts (SI-03.2)

**forwards-to:** `GET /videos/{publicId}/upload/parts` *(derived: project contract source)*

**Response 200 (FE-facing):** `StoredPartsResponseDto` — `{ parts: [{ part_number, etag, size_bytes }] }` *(derived: project contract source; reshape: none)*

**Error responses (FE-facing):**
- 404 `VIDEO_NOT_FOUND`, 409 `INVALID_UPLOAD_STATE`: pass-through *(derived: project contract source)*

---

#### POST /api/videos/{publicId}/upload/part-urls (SI-03.2)

**forwards-to:** `POST /videos/{publicId}/upload/part-urls` *(derived: project contract source)*

**Request body:** `PartUrlsDto` *(derived: project contract source)*

**Response 200 (FE-facing):** `PartUrlsResponseDto` — `{ parts: [{ part_number, url }], expires_at }` *(derived: project contract source; reshape: none)*

**Error responses (FE-facing):**
- 400 `VALIDATION_ERROR`, 404 `VIDEO_NOT_FOUND`, 409 `INVALID_UPLOAD_STATE`: pass-through *(derived: project contract source)*

---

#### POST /api/videos/{publicId}/upload/complete (SI-03.3)

**forwards-to:** `POST /videos/{publicId}/upload/complete` *(derived: project contract source)*

**Request body:** `CompleteUploadDto` *(derived: project contract source)*

**Response 202 (FE-facing):** `CompleteUploadResponseDto` — `{ public_id, status }` *(derived: project contract source; reshape: none)*

**Error responses (FE-facing):**
- 400 validation error, 404 `VIDEO_NOT_FOUND`, 409 `INVALID_UPLOAD_STATE`, 409 `UPLOAD_INCOMPLETE`: pass-through *(derived: project contract source)*

---

#### DELETE /api/videos/{publicId}/upload (SI-03.3)

**forwards-to:** `DELETE /videos/{publicId}/upload` *(derived: project contract source)*

**Response 204 (FE-facing):** no content *(derived: project contract source)*

**Error responses (FE-facing):**
- 404 `VIDEO_NOT_FOUND`, 409 `INVALID_UPLOAD_STATE`: pass-through *(derived: project contract source)*

---

#### GET /api/videos/{publicId} (SI-03.3)

**forwards-to:** `GET /videos/{publicId}` *(derived: project contract source)*

**Response 200 (FE-facing):** `VideoResponseDto` — `{ public_id, title, status, failure_reason, duration_seconds, width, height, video_codec, audio_codec, thumbnail_url, created_at }` *(derived: project contract source; reshape: none)*

**Error responses (FE-facing):**
- 404 `VIDEO_NOT_FOUND`: pass-through *(derived: project contract source)*

---

#### Validation Rules — upload

Checked in the browser before `POST /api/videos`; the API stays the authority.

- `filename`: extension in `.mp4`, `.mov`, `.mkv`, `.webm`; max 255 characters
- `content_type`: taken from the extension (`video/mp4`, `video/quicktime`, `video/x-matroska`, `video/webm`), not from `File.type`, which browsers may leave empty
- `size_bytes`: min 1, max 10 GiB (`10 * 1024 ** 3`)
- `part_numbers`: at most 100 per request

### Authorization Matrix

| Endpoint | Anonymous | Authenticated | Owner |
|----------|-----------|---------------|-------|
| Page `/upload` | ✗ (redirect to `/login`) | ✓ | ✓ |
| POST /api/videos | ✗ | ✓ | ✓ |
| GET /api/videos/{publicId} | ✗ | ✗ | ✓ |
| GET /api/videos/{publicId}/upload/parts | ✗ | ✗ | ✓ |
| POST /api/videos/{publicId}/upload/part-urls | ✗ | ✗ | ✓ |
| POST /api/videos/{publicId}/upload/complete | ✗ | ✗ | ✓ |
| DELETE /api/videos/{publicId}/upload | ✗ | ✗ | ✓ |

### Error Catalog

| errorCode | HTTP | Trigger |
|-----------|------|---------|
| VALIDATION_ERROR | 400 | Invalid body or part number out of range |
| UNAUTHORIZED | 401 | No session, or refresh failed |
| VIDEO_NOT_FOUND | 404 | Unknown video, or owned by someone else |
| INVALID_UPLOAD_STATE | 409 | No upload in progress for the video |
| UPLOAD_INCOMPLETE | 409 | Stored parts do not match the file |
| VIDEO_TOO_LARGE | 413 | File larger than 10 GiB |
| UNSUPPORTED_VIDEO_FORMAT | 415 | Extension or content type not accepted |

### UI Contracts

Texts are in English, like the design. States without a Figma frame follow the proposal approved on 2027-01-01 ("Approved screen states" in the decisions doc).

#### Screen: Tela de upload de vídeo

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1724 (node `GQWfeZlsBgxDq1AZLuOzI2:154:1724`)
**Purpose:** "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance"
**Auth requirement:** Authenticated
**Rendering strategy:** Server Component page inside an authenticated route group, with a client uploader *(per phase-03-video-upload-frontend/TD-03, TD-05)*

**Reused DS components:**
- `components/ui/button.tsx` — "Select files", `variant="default" size="sm"`
- `components/ui/card.tsx` — drop zone background, `--radius-2`; override default `gap`/`py`
- `components/ui/icon-button.tsx` — menu toggle and create button in the header
- `components/auth/brand-logo.tsx` — header logo, `size="md"`
- `components/layout/top-nav.tsx (new)`, `components/layout/side-nav.tsx (new)`, `components/layout/side-nav-item.tsx (new)` — minimal shell; "Home" links to `/`, "Your videos" and "Liked videos" disabled, no search or subscriptions
- `components/icons/{menu,add,home,your-videos,thumbs-up,upload}-icon.tsx (new)` — custom SVG icons

**Server-connected components:**
- `UploadDropzone` — verbs: drop a file, register draft, resume | endpoint: `POST /api/videos` (§API Contracts → BFF tier) | reuse: new (`components/upload/upload-dropzone.tsx`)
- `Button "Select files"` — verbs: choose a file, register draft, resume | endpoint: `POST /api/videos` (§API Contracts → BFF tier) | reuse: `components/ui/button.tsx`

**Behaviors:**

*Rendered states:*
- Loading: button disabled while the draft is being created
- Empty: drop zone with "Drag and drop video files to upload" and "Your videos will be private until you publish them."
- Success: switches to the upload and processing view
- Error: see mapping below
- Dragging a file over the zone: zone highlighted
- Interrupted upload found on return: asks for the same file, or "Discard"

*Interactions:*
- Drop or choose one file → client validation → draft creation → upload starts
- Several files at once → only one is accepted per upload
- Choosing the file of an interrupted upload (same name, size and last-modified date) → only the missing parts are sent
- "Discard" → aborts the stored upload and returns to the empty state

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `UNSUPPORTED_VIDEO_FORMAT`, `VIDEO_TOO_LARGE`, empty file | Message in the drop zone; no draft is created |
| other draft creation errors | Message and "Try again" |
| `UNAUTHORIZED` | Go to `/login`; after signing in, choosing the same file resumes |
| `VIDEO_NOT_FOUND`, `INVALID_UPLOAD_STATE` on resume | Forget the interrupted upload (if the video is already processing or ready, show it) |

**Client-side validation mirror:** §API Contracts → Validation Rules.

**Accessibility notes:**
- "Select files" is the keyboard alternative to dropping
- Icon-only buttons need `aria-label`

#### Screen: Tela de envio e processamento

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2110`)
**Purpose:** "Processamento automático do vídeo após upload (extração de duração e metadados)"
**Auth requirement:** Authenticated+Owner
**Rendering strategy:** Client Component; state lives in the page, with a leave warning *(per phase-03-video-upload-frontend/TD-03)*

**Reused DS components:**
- `components/ui/card.tsx` — upload container
- `components/ui/icon-button.tsx` — copy link
- `components/ui/progress.tsx (new)` — track `--progress-track`, indicator `--primary`, full card width; in dark mode `--progress-track` becomes `#3d3d3d` in `app/globals.css`
- `components/videos/upload-info-row.tsx (new)`, `components/videos/video-preview-card.tsx (new)` — upload row on the left, preview card on the right (328×385, 64px gap)
- `components/icons/{video-file,play,image,copy}-icon.tsx (new)` — custom SVG icons

**Server-connected components:**
- `UploadInfoRow`, `UploadProgressText` — verbs: send parts, show percentage | endpoint: `POST /api/videos/{publicId}/upload/part-urls`, `POST /api/videos/{publicId}/upload/complete` (§API Contracts → BFF tier) | reuse: new
- `UploadStatusLabel`, `CardVideoConfig`, `VideoPreviewArea`, `VideoQuality`, `VideoLink` — verbs: track status, show thumbnail, duration, quality and link | endpoint: `GET /api/videos/{publicId}` (§API Contracts → BFF tier) | reuse: new

**Behaviors:**

*Rendered states:*
- Loading (uploading): "Uploading... N%"; preview card without thumbnail, duration or quality
- Processing: indicator; after 10 minutes, "taking longer than expected" and "Check again"
- Success (ready): thumbnail, duration, quality and "Upload another"
- Failed: `failure_reason` and "Upload another" (there is no reprocessing)
- Part failure: after 3 retries, "Retry" or "Cancel"
- Link copied: "Copied" for 2 s

*Interactions:*
- "Cancel" → confirmation → aborts the upload and returns to the drop zone
- Leaving the page during an upload → browser warning
- Copy button → copies `{current origin}/v/{public_id}` *(per phase-03-video-upload-frontend/TD-07)*
- Quality from the shorter side of `width`/`height`: ≥2160 "4K", ≥1080 "1080p HD", ≥720 "720p HD", otherwise "{n}p"

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `UNAUTHORIZED` | Go to `/login`; after signing in, choosing the same file resumes |
| `INVALID_UPLOAD_STATE` | Read the video status: show processing/ready, otherwise offer "Upload another" |
| `UPLOAD_INCOMPLETE` | Re-read stored parts, send the missing ones, then "Retry" / "Cancel" |
| `VIDEO_NOT_FOUND` | Message and "Upload another" |

**Accessibility notes:**
- `role="progressbar"` with values; name on the copy button; `aria-live` on status changes

### Frontend Runtime

#### phase-03-video-upload-frontend/TD-03 — Where a running upload lives

**Pattern:** the running upload is state of the upload page, with a leave warning. There are no other authenticated screens yet; moving to a shared provider later is contained if the uploader is independent of React (TD-01 A).

**Setup:**

```ts
// next-frontend/lib/upload/ — uploader with no React imports (TD-01)
const PARALLEL_PARTS = 3;
const RETRIES_PER_PART = 3; // with backoff
// next-frontend/components/upload/ — the page owns the instance
window.addEventListener("beforeunload", warn); // only while uploading
```

**Aplicação:**
- **Adopts the pattern:** all Server-connected components in `## UI Inventory` (context.md); both views belong to the single `/upload` page.
- **Excludes / boundaries:** header and side menu do not know about the upload; an upload does not survive in-app navigation, and is resumed by choosing the file again *(per phase-03-video-upload-frontend/TD-02)*.

**Migração:** _No existing files require refactor — Setup SI is the only application of this pattern in the current phase._

**Verificação:**
- **Unit:** the uploader sends at most 3 parts at once, retries 3 times, and skips parts already stored.
- **Integration:** the page adds the leave warning only while uploading and removes it afterwards.
- **E2E:** upload to ready with the storage host faked by `page.route()` *(per phase-03-video-upload-frontend/TD-06)*.

### UI ↔ API Traceability Matrix

| Verb | Component | Screen | Endpoint (from API Contracts) | TD ref |
|------|-----------|--------|-------------------------------|--------|
| Disparar upload ao arrastar e soltar | UploadDropzone | /upload (envio) | POST /api/videos → forwards-to POST /videos | TD-01 |
| Registrar rascunho (arquivo solto) | UploadDropzone | /upload (envio) | POST /api/videos → forwards-to POST /videos | TD-01 |
| Disparar upload pelo seletor | Button "Select files" | /upload (envio) | POST /api/videos → forwards-to POST /videos | TD-01 |
| Registrar rascunho (arquivo selecionado) | Button "Select files" | /upload (envio) | POST /api/videos → forwards-to POST /videos | TD-01 |
| Retomar upload interrompido | UploadDropzone, Button "Select files" | /upload (envio) | GET /api/videos/{publicId}/upload/parts → forwards-to GET /videos/{publicId}/upload/parts; POST /api/videos/{publicId}/upload/part-urls → forwards-to POST /videos/{publicId}/upload/part-urls | TD-02 |
| Enviar em partes e exibir percentual | UploadInfoRow | /upload (processamento) | POST /api/videos/{publicId}/upload/part-urls → forwards-to POST /videos/{publicId}/upload/part-urls; POST /api/videos/{publicId}/upload/complete → forwards-to POST /videos/{publicId}/upload/complete | TD-01 |
| Pré-cadastrar rascunho | UploadInfoRow | /upload (processamento) | POST /api/videos → forwards-to POST /videos | TD-01 |
| Acompanhar o processamento | UploadStatusLabel | /upload (processamento) | GET /api/videos/{publicId} → forwards-to GET /videos/{publicId} | TD-04 |
| Exibir miniatura e duração | VideoPreviewArea | /upload (processamento) | GET /api/videos/{publicId} → forwards-to GET /videos/{publicId} | TD-04 |
| Exibir qualidade | VideoQuality | /upload (processamento) | GET /api/videos/{publicId} → forwards-to GET /videos/{publicId} | TD-04 |
| Exibir link único | VideoLink | /upload (processamento) | GET /api/videos/{publicId} → forwards-to GET /videos/{publicId} | TD-07 |

_TD refs are from `phase-03-video-upload-frontend`. The abort route (cancel / discard) comes from the approved states and has no inventory verb._


---

## Dependency Map

```
SI-03.0.1 (progress) ─┐
SI-03.0.3 (icons)    ─┴─ SI-03.0.5 ── SI-03.10.0 ── SI-03.10a ─┐
SI-03.0.2 (icons) ── SI-03.0.4 ── SI-03.4                      │
SI-03.0.{2,3,4} ── SI-03.9.0 ─┬─ SI-03.9a ─┐                   │
                   SI-03.4 ───┘            │                   │
SI-03.1 ─┬─ SI-03.2 ── SI-03.3 ─┐          ├─ SI-03.9b ────────┼─ SI-03.10b
         ├─ SI-03.5 ── SI-03.6 ─┴─ SI-03.8 ┘                   │
         └─ SI-03.7 ───────────────────────────────────────────┘
```

---

## Deliverables

- [ ] SI-03.0.1 — Infra: progress primitive
- [ ] SI-03.0.2 — Icons of the shell
- [ ] SI-03.0.3 — Icons of the upload views
- [ ] SI-03.0.4 — Minimal header and side menu
- [ ] SI-03.0.5 — Upload row and preview card
- [ ] SI-03.1 — Infra: sync the video contract
- [ ] SI-03.2 — BFF routes that start and feed an upload
- [ ] SI-03.3 — BFF routes that finish, abort and follow an upload
- [ ] SI-03.4 — Authenticated route group and return after login
- [ ] SI-03.5 — Upload engine
- [ ] SI-03.6 — Resume an interrupted upload
- [ ] SI-03.7 — Processing status and video formatting
- [ ] SI-03.8 — Where a running upload lives
- [ ] SI-03.9.0 — Drift audit: upload
- [ ] SI-03.9a — Upload screen (visual)
- [ ] SI-03.9b — Upload screen (logic)
- [ ] SI-03.10.0 — Drift audit: processing
- [ ] SI-03.10a — Processing screen (visual)
- [ ] SI-03.10b — Processing screen (logic)

**Per-screen deliverables:**

- [ ] Screen Tela de upload de vídeo (/upload) is routable and renders its states
- [ ] Screen Tela de envio e processamento (/upload) renders uploading, processing, ready and failed
- [ ] Component tests of both views pass

**Full test suites:**

- [ ] Frontend tests pass (`docker compose exec next-frontend npm test`)
- [ ] E2E tests pass (`npx playwright test` on the host, dev server with `MSW_ENABLED=true`; storage faked per `phase-03-video-upload-frontend/TD-06`)
- [ ] Type check passes (`docker compose exec next-frontend npx tsc --noEmit`)
- [ ] Lint passes (`docker compose exec next-frontend npm run lint`)
- [ ] Production build passes (`docker compose exec next-frontend npm run build`)
- [ ] Manual check against the real stack: upload, resume and processing with SeaweedFS and the worker
