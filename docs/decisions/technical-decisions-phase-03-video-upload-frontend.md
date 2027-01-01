---
scope_type: phase
related_phases: [3]
status: decided
date: 2027-01-01
scope_description: "Frontend slice of Phase 03: direct multipart upload to storage, resume, cancel, progress, processing status and the BFF around it. Edit/publish form, player, search and subscriptions are out."
covers_capabilities:
  - "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance"
  - "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload"
  - "Processamento automático do vídeo após upload (extração de duração e metadados)"
  - "URL única por vídeo, sem conflito com outros vídeos"
depends_on_slices: [phase-03-video-upload]
---

# Technical Decisions — Phase 03 Frontend: Upload de Vídeos

_Subprojects in scope:_

- `next-frontend/` — upload screens, upload logic, processing status and BFF routes under `app/api/videos/**`.
- `nestjs-project/` — **no open decision.** The contract is fixed by `phase-03-video-upload/TD-03`, `TD-05` and `TD-07`; no backend change is proposed.

**Already decided, not reopened:**

- The browser calls only same-origin `/api/**`; only the server reads `API_URL` (`next-frontend-config-base/TD-03`).
- File bytes go straight from the browser to storage through presigned URLs (`phase-03-video-upload/TD-03`). This does not break the strict BFF, which is about the NestJS API. Create, list parts, renew URLs, complete, abort and status go through the BFF.
- Session in an `iron-session` cookie, refresh inside the BFF (`phase-02-auth-frontend/TD-02`, `TD-03`).
- Types generated from a committed `openapi.json` (`next-frontend-openapi-typing/TD-02`). The video schemas already exist in `nestjs-project/openapi.json`.

**Screens** (Figma file `GQWfeZlsBgxDq1AZLuOzI2`): `154:1724` (drop zone) and `156:2110` (progress; its form belongs to Phase 04). Header and side menu are minimal.

**Backend limits that shape the frontend:** 10 GiB maximum; 100 MiB parts (configurable, returned as `part_size`); URLs expire in 1 hour; at most 100 URLs per renewal; abandoned uploads are removed after 24 hours; there is no endpoint to list drafts or to reprocess a failed video.

---

## TD-01: Upload engine in the browser

**Scope:** Frontend

**Capability:** Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance

**Context:** The browser has to slice the file, send parts in parallel, report progress, retry, renew expired URLs and abort. The backend already creates, lists and completes the multipart upload. `@uppy/aws-s3` 6.x replaced its callbacks with a single `signRequest`, where Uppy itself calls create, list and complete on S3, so it does not fit this contract without a backend change and is not listed.

**Options:**

### Option A: Own module
- A framework-independent uploader (`File.slice` + `XMLHttpRequest`, which reports upload progress) wrapped by a hook.
- **Pros:** matches the contract exactly; no dependency; UI free to follow Figma.
- **Cons:** concurrency, retry and cancel are our code to write and test.

### Option B: Uppy 5 (`@uppy/core` 5.2.0 + `@uppy/aws-s3` 5.1.0), headless
- The 5.x callbacks (`createMultipartUpload`, `signPart`, `listParts`, `completeMultipartUpload`, `abortMultipartUpload`) map to the BFF.
- **Pros:** concurrency, retry and pause already solved.
- **Cons:** starts on a superseded major; upgrading later requires changing the backend.

**Recommendation:** **Option A** — the needed logic is limited and the current Uppy does not fit. Starting values: 3 parts in parallel, 3 retries per part with backoff.

**Decision:** A (Own module)

---

## TD-02: How far an interrupted upload can be resumed

**Scope:** Frontend

**Capability:** Transversal — covers: "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance", "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload"

**Context:** The project plan asks to resume after connection failures. After a reload the browser loses the file, and the backend cannot list drafts, so the client must remember the `public_id`.

**Options:**

### Option A: Same page only
- Failed parts are retried and a "try again" button lists stored parts and sends the rest.
- **Pros:** nothing persisted.
- **Cons:** closing or reloading the tab restarts up to 10 GiB.

### Option B: Also after reload, reselecting the file
- `localStorage` keeps `public_id`, name, size and modification date. Selecting the same file again resumes from the stored parts.
- **Pros:** works in all browsers, no backend change.
- **Cons:** the user must pick the file again; only on the same browser, within 24 hours.

### Option C: Also after reload, without reselecting
- A File System Access API handle is kept in IndexedDB.
- **Pros:** one click to resume.
- **Cons:** not supported by all major browsers, so Option B is still needed as fallback.

**Recommendation:** **Option B** — covers the common failure (closed tab, crash) at low cost.

**Decision:** B (Resume after reload, reselecting the file)

---

## TD-03: Where a running upload lives

**Scope:** Frontend

**Capability:** Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance

**Context:** A 10 GiB upload lasts long. This decides whether the user can navigate inside the app while it runs.

**Options:**

### Option A: State of the upload page, with a leave warning
- The upload belongs to the page; leaving asks for confirmation.
- **Pros:** simple; with the minimal menu there is little to navigate to.
- **Cons:** the user has to stay on the page. In-app links need their own guard, since `beforeunload` does not cover them.

### Option B: Provider in the authenticated layout
- The upload survives navigation and shows a floating progress indicator.
- **Pros:** YouTube-like behavior.
- **Cons:** global state and an indicator that has no design.

**Recommendation:** **Option A** — there are no other authenticated screens yet; moving to B later is contained if the uploader is independent of React (TD-01 A).

**Decision:** A (State of the upload page, with a leave warning)

**Renders in:** frontend-runtime

---

## TD-04: Tracking the processing status

**Scope:** Frontend

**Capability:** Processamento automático do vídeo após upload (extração de duração e metadados)

**Context:** After completion the video is `processing` and becomes `ready` or `failed`. The API pushes nothing; it only offers `GET /videos/:publicId`.

**Options:**

### Option A: Polling with an own hook
- The client calls `GET /api/videos/:publicId` at an increasing interval and stops on `ready` or `failed`.
- **Pros:** no dependency, easy to test.
- **Cons:** pause on hidden tab and error handling are written by hand.

### Option B: Polling with SWR (2.5.1)
- `refreshInterval` that returns 0 on a final status.
- **Pros:** revalidation, deduplication and hidden-tab pause ready.
- **Cons:** introduces a data-fetching library for a single use.

### Option C: Server-Sent Events from the BFF
- A Route Handler polls the API and streams changes.
- **Pros:** one connection from the browser.
- **Cons:** the polling still happens on the server; long-lived connection and session refresh get harder.

**Recommendation:** **Option A** — one screen with one status to follow.

**Decision:** A (Polling with an own hook)

---

## TD-05: Where the upload page is protected

**Scope:** Frontend

**Capability:** Pré-cadastro automático do vídeo como rascunho ao iniciar o upload

**Context:** This is the first page that requires login; there is no `proxy.ts` yet. The choice becomes the pattern for later authenticated pages.

**Options:**

### Option A: Check in the layout of an authenticated route group
- A Server Component layout reads the session and redirects to `/login`.
- **Pros:** one file, uses the existing `getSession`.
- **Cons:** layouts are not re-rendered on every client navigation; the BFF routes remain the real barrier.

### Option B: `proxy.ts` (Next 16)
- Redirects before rendering, based on the session cookie.
- **Pros:** central, runs on every matched request.
- **Cons:** a second place that reads the session, with a path list to maintain.

**Recommendation:** **Option A** — every operation is already checked by the BFF and the API, so the page guard is only navigation.

**Decision:** A (Layout of an authenticated route group)

---

## TD-06: E2E testing of the direct-to-storage upload

**Scope:** Frontend

**Capability:** Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance

**Context:** E2E fakes the NestJS API with server-side MSW. Part `PUT`s leave the browser, so that mock cannot see them. `next-frontend/CLAUDE.md` forbids browser interception of `/api/**`.

**Options:**

### Option A: `page.route()` only for the fake storage host
- Mock handlers return part URLs on a reserved host; Playwright answers them with an `ETag` and CORS headers.
- **Pros:** no infrastructure; failures and slowness are easy to simulate.
- **Cons:** adds an exception to the convention; does not exercise real CORS.

### Option B: Fake storage route inside Next, test only
- Mock URLs point to a route that accepts `PUT` when MSW is enabled.
- **Pros:** no browser interception.
- **Cons:** test code shipped in the app; per-test failures are awkward.

### Option C: Real SeaweedFS in E2E
- **Pros:** real CORS and `ETag`.
- **Cons:** needs the backend Compose stack and storage signing outside the API.

**Recommendation:** **Option A**, plus one manual check against the real stack before closing the phase.

**Decision:** A (`page.route()` only for the fake storage host)

---

## TD-07: Composing the unique video link

**Scope:** Frontend

**Capability:** URL única por vídeo, sem conflito com outros vídeos

**Context:** The upload screen shows the video link. The API returns only `public_id`, unique by `phase-03-video-upload/TD-07`, and the path is `/v/<public_id>` (screen inventory). What is open is where the full address is composed, that is, which origin it uses. The watch page at that path arrives in Phase 05.

**Options:**

### Option A: In the browser, from the current origin
- The client joins `window.location.origin` and `/v/<public_id>` in one helper.
- **Pros:** no new configuration, no BFF or backend change.
- **Cons:** the link carries whatever host the user is on (IP, preview or alternate domain).

### Option B: In the BFF, from a server-only `APP_URL`
- A new env var holds the public address; the BFF adds the full link to the video response.
- **Pros:** one canonical address, reusable by later server-side features such as share metadata.
- **Cons:** one more variable in the schema, `.env` and Compose; the BFF reshapes the response.

**Recommendation:** **Option A** — the link has no destination before Phase 05 and there is a single origin today; moving to B later is contained in one helper.

**Decision:** A (In the browser, from the current origin)

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Frontend | Upload engine | Own module | A (Own module) |
| TD-02 | Frontend | Resume reach | After reload, reselecting the file | B (Resume after reload, reselecting the file) |
| TD-03 | Frontend | Where the upload lives | Upload page with leave warning | A (State of the upload page, with a leave warning) |
| TD-04 | Frontend | Processing status | Polling with own hook | A (Polling with an own hook) |
| TD-05 | Frontend | Page protection | Authenticated layout | A (Layout of an authenticated route group) |
| TD-06 | Frontend | E2E of the upload | `page.route()` on storage host | A (`page.route()` only for the fake storage host) |
| TD-07 | Frontend | Video link | Compose in the browser | A (In the browser, from the current origin) |

## Notes for planning

- The video link shown after upload has no destination until the watch page (Phase 05). The link is `/v/<public_id>` (TD-07).
- A video can stay in `processing` if the API fails before queuing the job; the status screen should not wait forever.
- Error, cancel, resume and failure states are not in the two Figma frames and need to be proposed.
- Found in current code, outside this slice: `lib/auth/refresh.ts` keeps one `refreshPromise` for the whole server process, so concurrent requests from different users can share one refresh result. Upload and polling will be its first frequent users.

## Approved screen states (no Figma frame)

Approved by the user on 2027-01-01 (validation OQ-1). UI texts are in English, like the design.

| State | Behaviour |
|-------|-----------|
| Dragging a file over the drop zone | Drop zone highlighted |
| Invalid, empty or larger than 10 GB | Message in the drop zone; no draft is created |
| Draft creation fails | Message and "Try again" |
| Session expired | Go to login; afterwards, choosing the same file resumes |
| Cancel | Button with confirmation; aborts the upload |
| A part fails | 3 retries, then "Retry" or "Cancel" |
| Interrupted upload on return | Ask for the same file, or "Discard" |
| Leaving during an upload | Browser warning |
| Processing | Indicator; after 10 minutes, "taking longer than expected" and "Check again" |
| Ready | Thumbnail, duration, quality and "Upload another" |
| Failed | Reason and "Upload another" (no reprocessing) |
| Link copied | "Copied" for 2 s |

**Dark theme:** `--progress-track` becomes `#3d3d3d` in `next-frontend/app/globals.css`, so the progress fill is visible (validation OQ-2).

## Sources

- Uppy S3 plugin: <https://github.com/transloadit/uppy/blob/main/website/docs/uploader/aws-s3.mdx>
- Uppy 5 to 6 migration: <https://github.com/transloadit/uppy/blob/main/website/docs/guides/migration-guides.md>
- Next.js cookies: <https://github.com/vercel/next.js/blob/v16.2.9/docs/01-app/03-api-reference/04-functions/cookies.mdx>
