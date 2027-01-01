---
scope_type: phase
related_phases: [3]
status: decided
date: 2027-01-01
scope_description: "Backend for video upload and processing: object storage, job queue, 10GB upload protocol, video preparation for playback, streaming/download delivery, worker topology, and public video identifier."
---

# Technical Decisions — Phase 03: Upload e Processamento de Vídeos

_Subprojects in scope:_

- `nestjs-project/` — all Phase 03 capabilities: upload endpoints, storage, queue, video worker, streaming and download.
- `next-frontend/` — deferred at the user's request (backend first). No screen decisions here. TD-03, TD-04, TD-05 and TD-07 are `Cross-layer` because they fix the contract a future frontend must follow.

Library versions below are the latest on npm on 2027-01-01; none of them is installed yet.

---

## TD-01: Object storage server (development and self-hosted)

**Scope:** Backend

**Capability:** Serviço de armazenamento de arquivos (vídeos e thumbnails)

**Context:** The architecture says "S3 or MinIO". MinIO Community Edition can no longer be treated as the default: according to secondary sources, its repository was archived in 2026 and its images left Docker Hub. The application would talk to any option through the S3 API (`@aws-sdk/client-s3` 3.1200.0), so production can still use AWS S3 or another provider.

**Options:**

### Option A: SeaweedFS
- Single container with an S3 gateway. The project wiki lists presigned URLs, multipart upload and Range requests.
- **Pros:** mature project, Apache 2.0, covers what TD-03 and TD-05 need.
- **Cons:** its own architecture (master/volume/filer) is more to understand when something fails.

### Option B: RustFS
- MinIO-like server with web console, Apache 2.0. Reached 1.0 GA on 2026-09-16.
- **Pros:** closest experience to MinIO.
- **Cons:** under four months of GA history; multipart edge cases are reported by third parties, not verified here.

### Option C: MinIO pinned to a historical image (Quay)
- Keeps the server named in the architecture diagram.
- **Pros:** well known, many examples.
- **Cons:** archived, no security fixes, image availability not guaranteed.

**Recommendation:** **Option A (SeaweedFS)** — longest track record among the maintained options. Confirm presigned multipart and Range with a smoke test in the first implementation step.

**Testing strategy (applies to the chosen server):** tests use the same storage server as development, with a separate test bucket, as the project already does with real PostgreSQL and Mailpit.
- Unit tests mock the storage service.
- Integration and e2e tests use the real server, including presigned multipart upload and Range download.
- Test files stay small: parts other than the last need at least 5 MiB, so a file of about 11 MiB yields three parts. The 10GB upload is checked manually.
- If production uses AWS S3, run a check against a real bucket from time to time, since compatible servers may behave differently.

LocalStack is not used: since March 2026 its current image requires an account and auth token, according to GitHub issues of other projects (<https://github.com/testcontainers/testcontainers-java/issues/11568>), not checked against official documentation.

**Decision:** A (SeaweedFS)

---

## TD-02: Background job queue

**Scope:** Backend

**Capability:** Serviço de processamento em segundo plano (filas)

**Context:** The diagram leaves the queue as "TBD". Processing jobs can run for many minutes, so retries and detection of a dead worker matter more than throughput.

**Options:**

### Option A: BullMQ with Redis (`bullmq` 6.9.13, `@nestjs/bullmq` 12.1.0)
- Official NestJS integration; Redis added to Compose.
- **Pros:** most proven path, decorators for processors, retries, stalled-job recovery and progress.
- **Cons:** one more service in a 3 GB environment; job creation is not in the same transaction as the video row.

### Option B: pg-boss 12.44.1 on the existing PostgreSQL
- Queue stored in PostgreSQL.
- **Pros:** no new service; heartbeat, expiration and dead-letter queue built in.
- **Cons:** ESM-only package in a CommonJS project (Jest configuration risk, not tested); no official NestJS module.

### Option C: BullMQ with its PostgreSQL backend
- Same BullMQ API, selected with `createPostgresBackend`.
- **Pros:** no new service; can move to Redis later.
- **Cons:** docs call Redis the most battle-tested backend; explicit migrations; `@nestjs/bullmq` support for this backend not verified.

**Recommendation:** **Option A (BullMQ + Redis)** — official NestJS integration and fewest unknowns. If avoiding a new service matters more, choose B.

**Decision:** A (BullMQ + Redis)

---

## TD-03: Upload protocol for files up to 10GB

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance", "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload"

**Context:** A single S3 PUT does not reach 10GB, and the project plan requires resuming after connection failures. The draft video row is created by the request that starts the upload. Depends on TD-01.

**Options:**

### Option A: S3 multipart with presigned URLs
- API creates the draft and the multipart upload, signs part URLs, the client sends parts straight to storage, then asks the API to complete; completion enqueues the job.
- **Pros:** video bytes never cross the API; resume by re-sending missing parts.
- **Cons:** the client manages parts and ETags; storage must be reachable by the client (public endpoint and CORS); abandoned uploads need cleanup.

### Option B: tus protocol (`@tus/server` 2.4.18 + `@tus/s3-store` 2.1.6)
- The API hosts a tus endpoint that writes to S3.
- **Pros:** standard resumable protocol with ready-made clients; storage stays private.
- **Cons:** all bytes pass through the API; ESM-only packages.

### Option C: Streaming `multipart/form-data` through the API
- One long request piped to storage.
- **Pros:** simplest client.
- **Cons:** no resume; one failure restarts 10GB; API carries the traffic.

**Recommendation:** **Option A** — the only one that keeps the API out of the data path and meets the resume requirement.

**Decision:** A (S3 multipart with presigned URLs)

---

## TD-04: Video preparation for playback

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Reprodução via streaming (sem necessidade de download completo)", "Processamento automático do vídeo após upload (extração de duração e metadados)"

**Context:** An uploaded file may not play progressively: the MP4 index can be at the end, or the codec may be unsupported by browsers. This decides what the worker produces and what a future player consumes.

**Options:**

### Option A: Serve the original file
- Worker only reads metadata and creates the thumbnail.
- **Pros:** cheapest; no extra storage.
- **Cons:** some uploads will not play or will start slowly.

### Option B: Normalize to one MP4 with faststart
- Remux when codecs are already H.264/AAC; transcode only otherwise. The original is kept for download.
- **Pros:** reliable progressive playback with plain HTTP Range; usually cheap.
- **Cons:** up to double storage; transcoding a large incompatible file is slow.

### Option C: HLS with multiple renditions
- Transcode into segments at several qualities.
- **Pros:** adaptive quality.
- **Cons:** heavy CPU and storage; more complex player and access control; not asked by the phase.

**Recommendation:** **Option B** — guarantees the streaming deliverable without the cost of HLS.

**Decision:** B (Normalize to one MP4 with faststart)

---

## TD-05: Streaming and download delivery

**Scope:** Cross-layer

**Capability:** Transversal — covers: "Reprodução via streaming (sem necessidade de download completo)", "Download do vídeo pelo usuário"

**Context:** Viewers, including anonymous ones, need Range requests for playback and a way to download. Depends on TD-01.

**Options:**

### Option A: Short-lived presigned GET URLs
- API checks access and returns or redirects to a signed URL; download sets `Content-Disposition`.
- **Pros:** storage serves Range requests and bytes; bucket stays private; matches the diagram ("Frontend streams from Object Storage").
- **Cons:** URLs expire during long sessions; storage must be publicly reachable; a copied URL works until expiry.

### Option B: Proxy through the API with Range
- API reads from storage and relays the bytes.
- **Pros:** full access control; storage stays internal.
- **Cons:** all video traffic goes through the API.

### Option C: Public bucket
- Fixed object URLs, CDN-ready.
- **Pros:** simplest and cacheable.
- **Cons:** anyone with the URL keeps access; drafts would need separate handling.

**Recommendation:** **Option A** — keeps drafts private and the API out of the data path.

**Decision:** A (Short-lived presigned GET URLs)

---

## TD-06: Video worker topology

**Scope:** Backend

**Capability:** Transversal — covers: "Processamento automático do vídeo após upload (extração de duração e metadados)", "Geração automática de thumbnail a partir de um frame do vídeo"

**Context:** FFmpeg is CPU-heavy and the diagram shows a separate "Video Worker". In every option FFmpeg/ffprobe would be the system binary called as a child process; `fluent-ffmpeg` is deprecated on npm.

**Options:**

### Option A: Same codebase, separate entrypoint and container
- A worker bootstrap in `nestjs-project/` loads only the processing modules.
- **Pros:** shares entities and config; API stays responsive; scales separately.
- **Cons:** one more Compose service and entrypoint.

### Option B: Processor inside the API process
- The API consumes its own queue.
- **Pros:** nothing new to run.
- **Cons:** FFmpeg competes with HTTP requests; contradicts the diagram.

### Option C: Separate worker project
- New subproject in the monorepo.
- **Pros:** full isolation.
- **Cons:** duplicated entities and config, or a shared package to maintain.

**Recommendation:** **Option A** — isolation at runtime without duplicating code.

**Decision:** A (Same codebase, separate entrypoint and container)

---

## TD-07: Public video identifier

**Scope:** Cross-layer

**Capability:** URL única por vídeo, sem conflito com outros vídeos

**Context:** The plan asks for a short, unique URL. Entities currently use UUID primary keys. Unlisted videos (Phase 05) are protected only by the URL being hard to guess.

**Options:**

### Option A: Random short ID in its own unique column
- About 11 URL-safe characters from `crypto.randomBytes`; retry on unique violation.
- **Pros:** short, not guessable, no dependency.
- **Cons:** extra column and index.

### Option B: Reuse the UUID primary key
- **Pros:** nothing to build.
- **Cons:** 36 characters, against the "short URL" point.

### Option C: Encoded sequence (Sqids)
- Encode a numeric sequence into a short string.
- **Pros:** short, no collisions.
- **Cons:** reversible, so videos can be enumerated; needs a sequence besides the UUID.

**Recommendation:** **Option A** — short and hard to guess.

**Decision:** A (Random short ID in its own unique column)

---

## Decisions Summary

| ID | Scope | Decision | Recommendation | Choice |
|----|-------|----------|---------------|--------|
| TD-01 | Backend | Object storage server | SeaweedFS | A (SeaweedFS) |
| TD-02 | Backend | Background job queue | BullMQ + Redis | A (BullMQ + Redis) |
| TD-03 | Cross-layer | Upload protocol | S3 multipart + presigned URLs | A (S3 multipart + presigned URLs) |
| TD-04 | Cross-layer | Video preparation for playback | MP4 faststart | B (MP4 faststart) |
| TD-05 | Cross-layer | Streaming and download delivery | Presigned GET URLs | A (Presigned GET URLs) |
| TD-06 | Backend | Worker topology | Same codebase, separate container | A (Same codebase, separate container) |
| TD-07 | Cross-layer | Public video identifier | Random short ID | A (Random short ID) |

## Sources

- MinIO status: <https://github.com/lobehub/lobehub/issues/9845>, <https://vegardit.com/en/blog/minio-alternatives/>
- SeaweedFS S3 API: <https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API>
- RustFS 1.0: <https://linuxiac.com/rustfs-1-0-s3-compatible-object-storage-reaches-ga/>
- S3 multipart limits: <https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html>
- BullMQ PostgreSQL backend: <https://docs.bullmq.io/guide/postgresql>
- pg-boss queues: <https://github.com/timgit/pg-boss/blob/12.43.0/docs/api/queues.md>
- tus server: <https://github.com/tus/tus-node-server>
