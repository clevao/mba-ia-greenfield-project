---
kind: phase
name: phase-04-video-channel-management-frontend
sources_mtime:
  docs/project-plan.md: "2027-01-01T20:33:59.873818-03:00"
  docs/decisions/technical-decisions-video-channel-management-frontend.md: "2027-01-01T20:33:59.876842-03:00"
  docs/decisions/technical-decisions-next-frontend-msw-foundation.md: "2026-12-31T17:44:08.396953-03:00"
  docs/decisions/technical-decisions-next-frontend-openapi-typing.md: "2026-12-31T17:44:08.398963-03:00"
  docs/decisions/technical-decisions-next-frontend-config-base.md: "2026-12-31T17:44:08.392479-03:00"
  docs/decisions/technical-decisions-openapi-docs-nestjs.md: "2026-12-31T17:44:08.400140-03:00"
  docs/phases/phase-01-configuracao-base/context.md: "2026-12-31T17:44:08.417193-03:00"
  docs/phases/phase-02-auth/context.md: "2026-12-31T17:44:08.423113-03:00"
  docs/phases/phase-02-auth-frontend/context.md: "2026-12-31T17:44:08.419971-03:00"
  docs/phases/phase-03-video-upload/context.md: "2027-01-01T15:05:13.679608-03:00"
  docs/phases/phase-03-video-upload-frontend/context.md: "2027-01-01T18:25:19.745138-03:00"
  docs/phases/phase-04-video-channel-management/context.md: "2027-01-01T20:14:48.870372-03:00"
  docs/phases/phase-04-video-channel-management/library-refs.md: "2027-01-01T20:14:48.872602-03:00"
  docs/inventories/screen-inventory-phase-04-video-channel-management-frontend.md: "2027-01-01T20:26:49.694039-03:00"
  .claude/skills/testing-guide-next-frontend/SKILL.md: "2026-12-31T17:44:08.101393-03:00"
  .claude/skills/testing-guide-nestjs-project/SKILL.md: "2026-12-31T17:44:08.084715-03:00"
---

# phase-04-video-channel-management-frontend — Context

## Scope

**Phase name:** Gerenciamento de Vídeos e Canal
**Capabilities** (literal, `docs/project-plan.md`):

- Categorias de vídeo disponíveis na plataforma
- Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada
- Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)
- Fluxo de rascunho → publicação
- Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)
- Edição de vídeos a partir do painel
- Edição das informações do canal: nickname, nome e descrição
- Página pública do canal com informações e listagem de vídeos
- Logout

**Out of scope:** _Not specified._
**Deliverables:** edição completa de vídeos, rascunho/publicação, painel de gerenciamento, edição de canal, página pública do canal.
**Affected subprojects:** `nestjs-project`, `next-frontend`
**Deferred subprojects:** _None._
**Sequencing notes:** "Depende de: Fase 02, Fase 03"

**Neighbors (for boundary detection only):**

- **Phase 03:** Upload e Processamento de Vídeos (Depende de: Fase 01, Fase 02)
- **Phase 05:** Página de Visualização do Vídeo (Depende de: Fase 03, Fase 04)

## Decisions Index

| Ref | Source | Scope | Topic | Status | Decision | Libraries | Renders in |
|-----|--------|-------|-------|--------|----------|-----------|------------|
| video-channel-management-frontend/TD-01 | phase | Frontend | Loading data on signed-in screens | decided | A | — | frontend-runtime |
| video-channel-management-frontend/TD-02 | phase | Frontend | Rendering the public channel page | decided | A | — | — |
| video-channel-management-frontend/TD-03 | phase | Frontend | Path of the public channel page | decided | A | — | — |
| video-channel-management-frontend/TD-04 | phase | Frontend | Where the video edit form lives | decided | A | — | — |
| video-channel-management-frontend/TD-05 | phase | Frontend | Saving, thumbnail and publishing | decided | A | — | — |
| video-channel-management-frontend/TD-06 | phase | Cross-layer | Description and duration in the dashboard listing | decided | A | — | — |

_Source files:_

- video-channel-management-frontend — `docs/decisions/technical-decisions-video-channel-management-frontend.md` (scope_type: phase)

## Capability Coverage

| Capability (from project-plan.md) | Covered by |
|-----------------------------------|------------|
| Categorias de vídeo disponíveis na plataforma | video-channel-management-frontend/TD-04 |
| Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada | video-channel-management-frontend/TD-04, video-channel-management-frontend/TD-05 |
| Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link) | video-channel-management-frontend/TD-05 |
| Fluxo de rascunho → publicação | video-channel-management-frontend/TD-05 |
| Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status) | video-channel-management-frontend/TD-01, video-channel-management-frontend/TD-06 |
| Edição de vídeos a partir do painel | video-channel-management-frontend/TD-01, video-channel-management-frontend/TD-04 |
| Edição das informações do canal: nickname, nome e descrição | video-channel-management-frontend/TD-01 |
| Página pública do canal com informações e listagem de vídeos | video-channel-management-frontend/TD-02, video-channel-management-frontend/TD-03 |
| Logout | video-channel-management-frontend/TD-01 |

## Decisions Detail

### video-channel-management-frontend/TD-01

**Recommendation:** it keeps renewal in one place, and three screens do not yet justify a library.
**Renders in:** frontend-runtime
**Libraries:** —

### video-channel-management-frontend/TD-02

**Recommendation:** public content is where server rendering pays off, and an unpublished video disappears at once.
**Libraries:** —
**Revisions:**
- 2027-01-01 — The public channel page calls the API on the server through a `server-only` module, without a token, as an exception to "Route Handlers are the only NestJS caller" (`next-frontend-config-base/TD-03`). The exception covers public data only. Rationale: user's answer to ICC-1.

### video-channel-management-frontend/TD-03

**Recommendation:** no rewrite and no collision rules.
**Libraries:** —

### video-channel-management-frontend/TD-04

**Recommendation:** the only one that matches the upload frame and serves the dashboard with the same code.
**Libraries:** —

### video-channel-management-frontend/TD-05

**Recommendation:** simplest failure handling; if the immediate image change is unwanted, choose B.
**Libraries:** —

### video-channel-management-frontend/TD-06

**Recommendation:** small additive change for data that already exists.
**Libraries:** —

## Inherited Decisions Detail

### phase-01-configuracao-base/TD-01

**Recommendation:** Option A (@nestjs/config) — Official, core-team-maintained, guaranteed NestJS 11 compatibility. The `registerAs()` factory pattern solves the TypeORM CLI sharing problem: the factory function can be imported as a plain function by `data-source.ts` while also serving as a DI injection token inside NestJS. Building a custom module recreates solved functionality; third-party packages carry maintenance risk.

**Libraries:** `@nestjs/config@^4.x`

### phase-01-configuracao-base/TD-02

**Recommendation:** Option A (Joi) — First-class integration with `@nestjs/config` via `validationSchema`, requiring zero custom wiring. Handles string-to-number coercion natively. Using a different tool for env validation vs. request validation is reasonable — env config is validated once at startup, DTOs are validated per-request. Zod is elegant but adds a third validation paradigm to the project.

**Libraries:** `joi@^17.x`

### phase-01-configuracao-base/TD-03

**Recommendation:** Option B (Namespaced/grouped with registerAs) — The project roadmap explicitly calls for auth, email, and storage in upcoming phases. Namespaced configs provide clear file boundaries per domain, typed injection via `ConfigType<typeof databaseConfig>`, and natural scalability. The `registerAs()` factory is dual-purpose: DI token inside NestJS and plain importable function for `data-source.ts`. Initial files for Phase 01: `src/config/database.config.ts`, `src/config/app.config.ts`.

**Libraries:** —

### phase-01-configuracao-base/TD-04

**Recommendation:** Option A (Shared registerAs factory) — Natural outcome of choosing `@nestjs/config` with `registerAs`. The factory is already callable by design. `data-source.ts` imports it, calls `dotenv.config()`, then calls the factory. Zero duplication, minimal code, no extra abstraction.

**Libraries:** `dotenv` (transitive via `@nestjs/config`)

### phase-02-auth/TD-01

**Recommendation:** Argon2id — For a greenfield project in 2026, Argon2id is the OWASP-recommended choice. The native build dependency is a one-time Docker setup cost. The project has no legacy constraints favoring bcrypt. OWASP minimum: 19MiB memory, 2 iterations.

**Libraries:** `argon2@^0.41.x`

### phase-02-auth/TD-02

**Recommendation:** Option A (@nestjs/passport) — The project plan includes only email/password auth for now, but the plugin architecture costs little and future phases may add social login. Aligns with official NestJS docs, making onboarding and maintenance easier.

**Note:** Decision deliberately diverged from the Recommendation during implementation — custom guards were preferred over `@nestjs/passport` to keep the dependency surface smaller; social login is not on the near-term roadmap, so the plugin-architecture benefit did not justify the extra abstraction layer.

**Libraries:** `@nestjs/jwt@^11.0.0`

### phase-02-auth/TD-03

**Recommendation:** Option A (Refresh Token Rotation) — Provides the strongest security model with automatic theft detection. The DB write overhead is acceptable for a video platform (auth refresh is infrequent vs. video operations). PostgreSQL is already in the stack, so no new infrastructure needed. Race conditions can be mitigated with a short grace period for the old token.

**Libraries:** —

### phase-02-auth/TD-04

**Recommendation:** Option B (Random Opaque Tokens in DB) — Revocability is important: when a user requests a new password reset, previous tokens should be invalidated. The DB table is trivial to implement, and the tokens table can also serve future needs (e.g., API keys). Keeps email tokens decoupled from the JWT auth system.

**Libraries:** —

### phase-02-auth/TD-05

**Recommendation:** Option A (@nestjs-modules/mailer) — Best NestJS integration with minimal boilerplate. Supports SMTP (matching the architecture diagram), works with MailHog/Mailpit for local development without external dependencies, and scales to any SMTP provider in production. Template engine support (Handlebars) simplifies email formatting. No vendor lock-in.

**Libraries:** `@nestjs-modules/mailer@^2.x`, `handlebars@^4.x`

### phase-02-auth/TD-06

**Recommendation:** Option A (class-validator + class-transformer) — This is a backend-only project (no shared schemas with frontend), so Zod's single-source-of-truth advantage is less impactful. class-validator is the documented NestJS approach, and the project already uses decorators extensively (TypeORM entities, NestJS DI). Fewer integration surprises with NestJS 11.

**Libraries:** `class-validator@^0.14.x`, `class-transformer@^0.5.x`

### phase-02-auth/TD-07

**Recommendation:** Option A (Custom Domain Exception Filter) — Provides machine-readable error codes that the Next.js frontend can switch on, without the overhead of RFC 9457's URI-based type system. The project is single-consumer (first-party frontend), so a simple `{ statusCode, error, message }` format with domain codes balances clarity and simplicity. The custom filter cost is low — two small files.

**Libraries:** —

### phase-02-auth/TD-08

**Recommendation:** Option A (@nestjs/throttler) — Native NestJS integration is decisive: the guard system allows scoping rate limiting to `AuthModule` only via module-level `APP_GUARD`, with `@SkipThrottle()` for exemptions. The project is single-instance with no distributed requirements, so in-memory storage is sufficient. Using express-rate-limit would bypass NestJS's DI and guard lifecycle for no clear benefit.

**Libraries:** `@nestjs/throttler@^6.x`

### phase-02-auth/TD-09

**Recommendation:** Option B (Opaque) — Since DB lookup is mandatory (TD-03), JWT signature adds no security value. Opaque tokens are shorter, leak no data, and are simpler to generate.

**Note:** Decision deliberately diverged from the Recommendation — JWT was kept to reuse the access-token signing/verification infrastructure (`@nestjs/jwt`), trading token size and base64-readability for a single token format across the codebase.

**Libraries:** `@nestjs/jwt@^11.0.0`

### phase-02-auth/TD-10

**Recommendation:** Option A — The platform is a video sharing service with URL-based channel handles. A strict `[a-z0-9_]` allowlist is the simplest and most portable choice: no extra dependencies, no edge cases around hyphen positioning, and the `user_<random>` fallback provides a valid handle even for extreme email prefixes. Hyphens can always be added in a future iteration if user feedback justifies it.

**Libraries:** —

### phase-02-auth-frontend/TD-01

**Recommendation:** Three reasons. (1) **Architectural fit.** The strict-BFF model in `next-frontend-config-base/TD-03` already nominates the Route Handler as the only NestJS caller; cookie-based sessions are the natural match, and Auth.js's framework adds layers between the BFF and the cookie that buy nothing because the backend is the auth authority — Auth.js's value (DB adapters, OAuth providers, magic-link, `getServerSession` helpers) is mostly unused in this configuration. (2) **Smaller blast radius.** A ~50-LOC session helper is grep-friendly, debuggable, and test-friendly via the existing MSW+BFF integration test pattern; a misconfigured Auth.js callback is a longer fault-isolation loop. (3) **Compatibility with Next.js 16 / React 19.** Built-in `next/headers` `cookies()` is the canonical primitive both runtimes already use; Auth.js v5 versions track Next.js majors with a lag, adding compatibility risk that Option A does not have. Option C is rejected as unsafe (`localStorage` for refresh tokens) and architecturally regressive (loses RSC personalization).
**Libraries:** —

### phase-02-auth-frontend/TD-02

**Recommendation:** Three reasons. (1) **Defense in depth on the cookie content** — `httpOnly` blocks JS, encryption blocks accidental log/proxy inspection; the marginal cost is one ~3KB dep. (2) **Single cookie to manage** simplifies logout (one `session.destroy()` call) and avoids the orphan-cookie failure mode of Option A. (3) **Room to carry minimal user metadata** (`userId`, `email`, `channelSlug`) lets `app/layout.tsx` RSC render the authenticated chrome (avatar, channel name) without a per-render `/auth/me` round-trip — Phase 04+ gains compound here. Option A is a viable downgrade if the team rejects `iron-session` for any reason; the migration A→B (or B→A) is a one-Route-Handler refactor with no test changes downstream because the BFF interface is unchanged. Option C is rejected: it solves a problem (server-side revocation) the project does not have at the cost of infrastructure the project does not own.
**Libraries:** iron-session

### phase-02-auth-frontend/TD-03

**Recommendation:** The single-flight detail is non-trivial and goes in the helper from day one — tested by MSW with a "two concurrent intercepted upstream calls; one refresh expected" assertion. Option B's client-driven pattern is rejected because it doesn't replace Option A (RSC still needs server-side refresh) — adopting B means doing both. Option C's pre-emptive timer is rejected because the failure modes (multiple tabs, sleep/wake) outweigh the latency saving and force a `"use client"` shell near the root.
**Libraries:** —

### phase-02-auth-frontend/TD-04

**Recommendation:** Three reasons. (1) **Decoupled from TD-05** — works with Route Handlers OR Server Actions; the form code does not change if TD-05 is revisited later. (2) **Aligned with shadcn's canonical form primitive** — the project already commits to `radix-nova` shadcn (`components.json`); `npx shadcn@latest add form` produces react-hook-form wrappers; choosing react-hook-form means using the supported primitive instead of hand-rolling around it. (3) **Zod-first developer ergonomics match the rest of the FE foundation** — `next-frontend-config-base/TD-01` chose Zod 4 for env; the same schemas-as-source-of-truth pattern carries to forms with zero new validator paradigm. Option B is rejected for impedance with shadcn's primitive and for over-investing in progressive-enhancement that the strict-BFF model does not require. Option C is rejected for the per-field boilerplate and the loss of client-side feedback on a project that values quick, type-safe form iteration.
**Libraries:** react-hook-form, @hookform/resolvers

### phase-02-auth-frontend/TD-05

**Recommendation:** Three reasons. (1) **Strict-BFF alignment.** `next-frontend-config-base/TD-03` named Route Handlers as the BFF surface; Option A keeps every mutation visible under `app/api/**`. (2) **Test scaffold already exists** — `next-frontend/CLAUDE.md` § Testing and `next-frontend-msw-foundation` were authored for Route-Handlers-as-functions; Option A reuses them with zero invention. (3) **Single mutation surface** — Phase 02 sets the precedent for Phases 03–07; uniformity beats per-mutation idiom-picking when the cost of inconsistency compounds (Option C). Option B has real ergonomic appeal for the simplest forms but fragments the BFF surface and forces test-pattern reinvention; if the team later wants progressive enhancement for specific forms, the migration A→B is per-form and doesn't require touching unrelated routes — A is the safer default and the cheaper baseline.
**Libraries:** —

### phase-02-auth-frontend/TD-06

**Recommendation:** Two reinforcing reasons. (1) **No first-render flicker, no round-trip** — the session is delivered in the same response as the page HTML; the Client Provider hydrates with the correct initial state; users never see "Login" briefly turn into their avatar. (2) **No new BFF endpoint** — the cookie is the source of truth, RSC reads it, the Provider broadcasts it; the BFF surface stays minimal. The `router.refresh()` requirement after mid-session mutations is a small price (one line in the relevant mutation handler) for the structural benefits. Option B is rejected for the double-read-and-flicker; Option C is dominated by Option B and rejected.
**Libraries:** —

### phase-02-auth-frontend/TD-07

**Recommendation:** Three reasons. (1) **First-paint-correct** — the user sees the right outcome on the first paint, no skeleton, no flicker. (2) **Single integration pattern across both flows** — confirmation is RSC-only; reset is RSC + Client form (TD-04, TD-05 patterns reused) — both share the "RSC owns the token, Client Component owns the input" split. (3) **Email-prefetch behavior** is solved at the backend's idempotent-confirmation level (a small note for `/plan-build` to confirm; not a separate TD). Option B's Route-Handler-as-link-target adds redirects for no clean gain. Option C is dominated.
**Libraries:** —

### phase-03-video-upload/TD-01

**Recommendation:** longest track record among the maintained options. Confirm presigned multipart and Range with a smoke test in the first implementation step.
**Libraries:** —

### phase-03-video-upload/TD-02

**Recommendation:** official NestJS integration and fewest unknowns. If avoiding a new service matters more, choose B.
**Libraries:** —

### phase-03-video-upload/TD-03

**Recommendation:** the only one that keeps the API out of the data path and meets the resume requirement.
**Libraries:** —

### phase-03-video-upload/TD-04

**Recommendation:** guarantees the streaming deliverable without the cost of HLS.
**Libraries:** —

### phase-03-video-upload/TD-05

**Recommendation:** keeps drafts private and the API out of the data path.
**Libraries:** —

### phase-03-video-upload/TD-06

**Recommendation:** isolation at runtime without duplicating code.
**Libraries:** —

### phase-03-video-upload/TD-07

**Recommendation:** short and hard to guess.
**Libraries:** —

### phase-03-video-upload-frontend/TD-01

**Recommendation:** the needed logic is limited and the current Uppy does not fit. Starting values: 3 parts in parallel, 3 retries per part with backoff.
**Libraries:** —

### phase-03-video-upload-frontend/TD-02

**Recommendation:** covers the common failure (closed tab, crash) at low cost.
**Libraries:** —

### phase-03-video-upload-frontend/TD-03

**Recommendation:** there are no other authenticated screens yet; moving to B later is contained if the uploader is independent of React (TD-01 A).
**Renders in:** frontend-runtime
**Libraries:** —

### phase-03-video-upload-frontend/TD-04

**Recommendation:** one screen with one status to follow.
**Libraries:** —

### phase-03-video-upload-frontend/TD-05

**Recommendation:** every operation is already checked by the BFF and the API, so the page guard is only navigation.
**Libraries:** —

### phase-03-video-upload-frontend/TD-06

**Recommendation:** **Option A**, plus one manual check against the real stack before closing the phase.
**Libraries:** —

### phase-03-video-upload-frontend/TD-07

**Recommendation:** the link has no destination before Phase 05 and there is a single origin today; moving to B later is contained in one helper.
**Libraries:** —

### phase-04-video-channel-management/TD-01

**Recommendation:** smallest contract change, and nothing built in Phase 03 has to move.
**Libraries:** —
**Revisions:**
- 2027-01-01 — A published video can go back to draft (unpublish). Publishing requires processing finished (`status = ready`), a title and a category. Rationale: user's answer to AMB-1.

### phase-04-video-channel-management/TD-02

**Recommendation:** the data migration runs in every environment, unlike the current seed script, and later phases query by category.
**Libraries:** —
**Revisions:**
- 2027-01-01 — Initial categories: Música, Jogos, Educação, Entretenimento, Esportes, Notícias, Tecnologia, Outros. Rationale: user's answer to AMB-2.

### phase-04-video-channel-management/TD-03

**Recommendation:** for an image of a few MB, validating before storing is worth more than keeping the bytes out of the API. Suggested limit: 2 MB, JPEG, PNG or WebP, stored as sent (no resizing).
**Libraries:** @nestjs/platform-express
**Revisions:**
- 2027-01-01 — The custom thumbnail has its own column (e.g. `custom_thumbnail_key`), so the worker does not overwrite it. Rationale: condition stated for every option of this TD.

### phase-04-video-channel-management/TD-04

**Recommendation:** consistent with Phase 03 and enough for this volume; caching can be revisited with the home page in Phase 07.
**Libraries:** —

### phase-04-video-channel-management/TD-05

**Recommendation:** delivers the planned screen without deciding Phase 05 and 06 storage.
**Libraries:** —

### phase-04-video-channel-management/TD-06

**Recommendation:** one channel's videos are a small set, and a dashboard benefits from totals. Phase 07 allows either pagination or infinite scroll.
**Libraries:** —

### phase-04-video-channel-management/TD-07

**Recommendation:** simplest readable address for the project's size. If links must not be taken over by another channel, choose B.
**Libraries:** —

### phase-04-video-channel-management/TD-08

**Recommendation:** follows the existing pattern; abuse protection belongs to production preparation (Phase 07).
**Libraries:** —

### next-frontend-msw-foundation/TD-01

**Recommendation:** Three reasons. (1) **MSW's own best-practice recommends it** — the project should not invent its own scheme when the official one is documented and matches the codebase's domain orientation. (2) **Domain ownership tracks the codebase**, not the project plan — `components/`, `app/api/`, and any future feature folders will be organized by domain (auth, videos, channels), so handler files mirror that vocabulary and remain stable as phases come and go. (3) **Append-only growth with minimal merge conflicts** — each phase touches a new file plus one line in the barrel, which is the smallest practical concurrent-PR footprint. Option A is acceptable through Phase 02 alone (~5–7 endpoints) but accumulates costs that B avoids from day one; bootstrapping directly into B costs one extra file and one barrel and pays off by Phase 03. Option C's phase coupling is rejected outright — domain-by-phase is a category error.
**Libraries:** —

### next-frontend-msw-foundation/TD-02

**Recommendation:** The browser worker is a future capability with no documented current consumer; wiring it now (Option B) is speculative investment, and wiring it incoherently (Option C) actively misleads developers into thinking interception works when it doesn't under strict BFF. Option A keeps the foundation minimal, aligns 1:1 with everything CLAUDE.md and the existing rules currently document, and is non-breaking to extend.
**Libraries:** —

### next-frontend-msw-foundation/TD-03

**Recommendation:** Reasons: (1) **Option B's determinism + readability is the right baseline** — every fixture in Phase 02 (5–7 endpoints, single-record-mostly) is naturally hand-written, and the diff-revealing override pattern is the highest-value benefit. (2) **Bulk-collection cases will arrive (Phase 07 home page grid, Phase 06 comment threads) and inline hand-written lists of 20+ items are genuinely tedious** — keeping faker available as a scoped tool is pragmatic. (3) **Per-fixture local seeding eliminates the global-cursor pitfall** that makes Option C structurally fragile — using `faker.seed(N)` immediately before a collection-builder run scopes the determinism to that fixture and isolates it from upstream changes to other factories.
**Libraries:** —

### next-frontend-msw-foundation/TD-04

**Recommendation:** ` overrides + `onUnhandledRequest: "error"`)**. The user's "import only what it needs" requirement is satisfied at the *authoring* layer by TD-01 (per-domain files; each phase adds one file). At the *runtime* layer, loading all handlers is the canonical MSW v2 model and imposes no cost on tests that don't fetch the extra URLs. `onUnhandledRequest: "error"` enforces that a phase's test cannot accidentally invoke a route outside its scope (the fetch fails loudly with "no handler matched"), which is the strongest version of "stays inside its phase" available. Option B's per-suite composition pays real boilerplate cost for an explicitness gain that TD-01 already provides at a different layer. Option C invents a Vitest-projects-shaped problem for a phase-shaped concern.
**Libraries:** —

### next-frontend-openapi-typing/TD-01

**Recommendation:** Three reinforcing reasons. (1) **Strict BFF makes the SDK surface valueless on the client.** Only Route Handlers ever call the upstream Nest; they already use `fetch` (Next 16's caching extensions sit on top of native `fetch`); a generated SDK adds a third client style to learn for zero functional gain. (2) **Types-first matches the rest of the FE foundation.** Env validation is Zod-derived types; component variants are `cva` types; both are TS-first with zero generated runtime. `paths` is the natural extension — one `.d.ts` file imported wherever the contract is touched. (3) **MSW typing is solved by the same `paths` symbol.** Hand-written handlers in `mocks/handlers.ts` type their resolver returns off `paths["/videos"]["get"]["responses"][200]`, giving the contract guarantee without orval/kubb's verbose generated handlers (which would be overridden per-test anyway). The marginal cost of adding `openapi-fetch` (~6KB, server-side only) is small enough that we recommend the **types + thin-client** pair, not types alone — `openapi-fetch` removes the `fetch(API_URL + path, { method, headers, body })` boilerplate in each Route Handler while staying within the BFF model. Options B/C/D may be revisited if (a) client-side data-fetching enters the stack with TanStack Query and per-endpoint hooks are wanted, or (b) the API grows beyond ~20 operations and per-call boilerplate becomes painful.
**Libraries:** openapi-typescript, openapi-fetch

### next-frontend-openapi-typing/TD-02

**Recommendation:** Three reasons. (1) **Preserves the compose-stack independence** that `next-frontend-config-base/TD-03` Context calls out as the current architecture — neither subproject's compose file references the other. (2) **Drift is eliminated structurally when paired with TD-03's CI freshness check** — the check runs the sync script and asserts no diff on either `openapi.json` or `types.gen.ts`, so a backend PR that forgets to re-sync fails CI with a clear message. (3) **The committed local file is a real artifact in PR review** — reviewers see the contract change in `next-frontend/openapi.json`'s diff at the same time as the backend change, doubling the visibility (an `openapi.json`-only diff in a feature PR is a red flag for accidental drift). Option A is acceptable as a pre-CI fallback; Option C is rejected because the cross-stack file dependency in `docker-compose.yaml` introduces coupling that the current architecture explicitly avoids, and the "no drift" gain over B is small once TD-03 lands.
**Libraries:** —

### next-frontend-openapi-typing/TD-03

**Recommendation:** It is the only option that makes contract drift _both_ visible (in PR diffs) _and_ impossible to merge accidentally (CI fail). The complexity premium over Option A is one CI step. Option B's "no committed artifacts" purity is poorly paid for in a monorepo where the cross-subproject build coupling becomes a real ergonomic cost, and it wastes the PR visibility that TD-02 Option B's committed `openapi.json` is specifically designed to deliver. Option A is acceptable as a temporary state until the CI pipeline lands; downgrading from C to A is reversible (just remove the CI step) but upgrading to C later requires explaining `types.gen.ts` history in a separate commit. Start at C. Apply the same script-and-check pattern to any future generated artifact (e.g., if `openapi-fetch` is wrapped, the wrapper file is hand-written; the only generated artifact remains `types.gen.ts`).
**Libraries:** —

### next-frontend-openapi-typing/TD-04

**Recommendation:** It is the only option that (i) handles pass-through and reshape with the same mechanism, (ii) gives a single grep target for "what shape does the BFF expose", and (iii) decouples Component imports from App Router file paths (Components import `from "@/lib/api/contracts"`, not `from "@/app/api/videos/route"`). Option B is theoretically minimal but fragile against Next's actual RSC/Client/Route-Handler typing; Option C scatters the contract surface and creates drift opportunities. The "long file" concern is bounded — for the scope of StreamTube, the BFF will likely have <30 contract aliases at peak; sectioning by feature header comments is sufficient. Make `lib/api/contracts.ts` the only file that imports `paths` from `types.gen.ts` (lintable later); every other consumer imports from `contracts.ts`.
**Libraries:** —

### next-frontend-openapi-typing/TD-05

**Recommendation:** Reasons: (1) **Determinism over auto-generation** — BFF integration tests assert on specific values; randomized fixtures are anti-helpful. (2) **Coherence with TD-01 recommendation** — `openapi-typescript`'s `paths` type is the single contract anchor; reusing it in MSW handlers means "spec ↔ handler ↔ assertion" is one type chain. (3) **Scale fit** — Phase 02 introduces few endpoints; the manual cost is negligible at this stage. If the API grows to dozens of endpoints and authoring overhead becomes real, this TD can be superseded with a Kubb-or-hey-api MSW plugin without touching TD-01's `paths` import sites (the generator just produces additional handler files; the existing manual handlers stay valid). Option B locks the project into a heavier TD-01 choice for marginal mock-authoring savings; Option C is Option A with an unnecessary detour.
**Libraries:** —

### next-frontend-config-base/TD-01

**Recommendation:** Three converging reasons: (1) **Type-inference matches the FE's strict-TS culture** — `lib/env.ts` exports a typed `env` object with no `as` casts, satisfying the project's "Type Safety" working principle. (2) **Ecosystem gravity in Next.js / React 19** — Zod is the de-facto schema language for App Router (Server Actions inputs, form resolvers, future contract validation), so introducing it once at the env layer compounds value for forms in Phase 02+. (3) **Direct enablement of TD-02 Option A (`@t3-oss/env-nextjs`)** — t3-env's first-citizen validator. Backend parity with Joi is not load-bearing: env schemas are not shared FE↔BE (different runtimes, different key sets); two validators across two subprojects is a bounded cost.
**Libraries:** zod

### next-frontend-config-base/TD-02

**Recommendation:** The only option that combines (i) **type-level NEXT_PUBLIC_ prefix enforcement**, (ii) **runtime Proxy-based leak detection**, and (iii) **single-file, single-import-path consumer ergonomics**. Option B reaches roughly the same _structural_ outcome at higher implementation and maintenance cost, with a weaker guarantee (no prefix enforcement, no proxy). Option C is unsafe at any non-trivial team size. The marginal cost over B is one ~3KB dep — well-spent for the strongest boundary among the three.
**Libraries:** @t3-oss/env-nextjs

### next-frontend-config-base/TD-03

**Recommendation:** Aligned with the BFF testing strategy and architectural commitment already documented in `next-frontend/CLAUDE.md` (Route Handlers as the only NestJS caller; BFF tests stub `fetch` via MSW). Eliminates CORS, eliminates public exposure of the backend URL, and produces the smallest correct foundation. Option B's `NEXT_PUBLIC_API_URL` is a future-proofing concession with no current consumer — and adding a public key later is a non-breaking change, while removing one is breaking. Option C ties a foundational decision to infra work explicitly deferred elsewhere. The Docker networking gap (how server-in-container resolves the backend) is a separate orthogonal decision, surfaced below.
**Libraries:** —

### openapi-docs-nestjs/TD-01

**Recommendation:** é a única opção que preserva as decisões anteriores (`class-validator` em TD-06 de phase-02-auth) sem re-platform; o CLI plugin com `classValidatorShim: true` aproveita os decoradores `class-validator` existentes para inferir schemas, mantendo o boilerplate baixo. Nestia tem mérito técnico real mas o custo de migração do stack de validação inviabiliza-a sem uma decisão upstream de supersede de TD-06. Manual authoring é descartado.
**Libraries:** @nestjs/swagger
**Revisions:**
- 2026-05-12 — Esclarece que o CLI plugin (`classValidatorShim: true`) cobre apenas inferência de schemas de DTOs a partir de `class-validator`; documentação de operações, respostas tipadas por status code, contratos de erro (alinhados ao envelope de phase-02-auth/TD-07) e exemplos exigem decoradores explícitos (`@ApiOperation`, `@ApiResponse`, `@ApiBody`, `@ApiParam`, `@ApiQuery`, `@ApiExtraModels`). _Rationale:_ openapi.json gerado pelo bootstrap atual está genérico — sem detalhes de parâmetros, schemas de retorno por status, nem contratos de erro — porque a base instalada se apoiou só na introspecção automática. Esta revisão fixa que enriquecimento via decoradores explícitos faz parte da Option A escolhida, não é trabalho fora do escopo do TD.

### openapi-docs-nestjs/TD-02

**Recommendation:** o custo marginal sobre Option A é apenas um npm script (~15 linhas) e o benefício é uma fundação correta para futura integração FE (codegen offline) sem perder a UI interativa que dev/QA usam. Option B sozinho pune a experiência de desenvolvimento em dev/local; Option A sozinho compromete o pipeline de codegen futuro. Combinar é dominante.
**Libraries:** —

### openapi-docs-nestjs/TD-03

**Recommendation:** alinha com a postura defensiva já estabelecida em phase 02 e não compromete consumidores legítimos (o `openapi.json` commitado em TD-02 cumpre o papel de "spec consultável fora da UI"). Re-abrir como Option A ou C é trivial no futuro se um caso de uso de API pública aparecer.
**Libraries:** —

## Inherited Conventions

- Backend config uses `@nestjs/config` with namespaced `registerAs(name, () => ({...}))` factories, one file per domain in `src/config/`. _(from phase 01)_
- Env variables are validated by a Joi schema in `src/config/env.validation.ts`. _(from phase 01)_
- Config is injected via `ConfigType<typeof xxxConfig>` and `@Inject(xxxConfig.KEY)`; the factory is importable as a plain function. _(from phase 01)_
- `data-source.ts` loads `.env` via `import 'dotenv/config'`, then calls `databaseConfig` as a plain function. _(from phase 01)_
- Database connection parameters come from the single `databaseConfig` factory, never duplicated. _(from phase 01)_
- `TypeOrmModule.forRootAsync` (not `forRoot`), injecting `databaseConfig.KEY`. _(from phase 01)_

## Inherited Deferred Capabilities

| Capability | Status | Origin phase | Rationale |
|-----------|--------|--------------|-----------|
| Telas de frontend | deferred | phase-01-configuracao-base | `next-frontend/` is not initialized in this phase; UI surfaces start in a later phase. |
| Telas de cadastro, login, confirmação de conta e recuperação de senha | deferred | phase-02-auth | `next-frontend/` is not initialized in this phase; UI surfaces start in a later phase. |
| "Confirmação de conta via e-mail com link de ativação" | deferred | phase-02-auth-frontend | deferred_to_next_phase — UI landing screen de-scoped 2026-05-14; FE confirmation flow (TD-07) picked up by a future phase. BE side unchanged in `phase-02-auth`. |
| "Logout" | deferred | phase-02-auth-frontend | deferred_to_next_phase — logout button lives inside authenticated chrome (typically Phase 04). Phase 02 still implements POST `/api/auth/logout` (BFF route handler + `session.destroy()`) so the contract is ready when the chrome lands. |
| "Recuperação de senha (destination screen / set-new-password)" | deferred | phase-02-auth-frontend | deferred_to_next_phase — `/forgot-password` ships this phase sending the e-mail; the reset-password destination screen is absent from Figma → link destination remains a 404 until a later phase delivers the screen via `/screen-inventory` extension run. Documented as a known gap. |
| "Telas de cadastro, login, confirmação de conta e recuperação de senha" | deferred | phase-02-auth-frontend | a tela de confirmação da conta não será implementada nesta fase corrente, será adiada — the umbrella bullet's full coverage requires the confirmação and reset-password destination screens; both are deferred per Non-UI rows above. The 3 ship-this-phase telas (signup, login, forgot-password) are inventoried and covered by their own verbs; the umbrella bullet itself is deferred to the phase that lands the missing screens. |

## UI Inventory

**Source:** `docs/inventories/screen-inventory-phase-04-video-channel-management-frontend.md`
**Screens in scope:** 5

### UI ↔ Capability Join

| Screen | Route | Verb | Capability | Covering Component |
|--------|-------|------|------------|-------------------|
| Tela de envio com o formulário | /upload | Listar as categorias disponíveis para escolha | "Categorias de vídeo disponíveis na plataforma" | CategorySelect |
| Tela de envio com o formulário | /upload | Salvar título, descrição e categoria do vídeo | "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada" | Button "Save Changes" |
| Tela de envio com o formulário | /upload | Substituir a thumbnail por uma imagem do usuário | "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada" | Button "Change Thumbnail" |
| Tela de envio com o formulário | /upload | Salvar a visibilidade escolhida | "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)" | Button "Save Changes" |
| Tela de envio com o formulário | /upload | Publicar o vídeo em rascunho | "Fluxo de rascunho → publicação" | Button "Publish" |
| Tela de envio com o formulário | /upload | Voltar um vídeo publicado para rascunho | "Fluxo de rascunho → publicação" | Button "Unpublish" |
| Tela de edição e publicação do vídeo | /videos/[publicId]/edit | Carregar os dados atuais do vídeo escolhido no painel | "Edição de vídeos a partir do painel" | VideoForm |
| Tela de edição e publicação do vídeo | /videos/[publicId]/edit | Salvar as alterações de um vídeo já enviado | "Edição de vídeos a partir do painel" | VideoForm |
| Painel de vídeos do canal | /my-videos | Exibir a lista paginada dos vídeos do canal com métricas, data e status | "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)" | VideoRow |
| Painel de vídeos do canal | /my-videos | Abrir a edição de um vídeo da lista | "Edição de vídeos a partir do painel" | VideoRow |
| Painel de vídeos do canal | /my-videos | Exibir o nome e o nickname do canal no menu da conta | "Edição das informações do canal: nickname, nome e descrição" | AccountMenu |
| Painel de vídeos do canal | /my-videos | Encerrar a sessão | "Logout" | AccountMenuItem "Sign Out" |
| Página pública do canal | /c/[nickname] | Exibir as informações públicas do canal | "Página pública do canal com informações e listagem de vídeos" | ChannelHeader |
| Página pública do canal | /c/[nickname] | Listar os vídeos publicados e públicos do canal, por página | "Página pública do canal com informações e listagem de vídeos" | VideoGrid |
| Configurações do canal | /settings/channel | Carregar os dados atuais do canal | "Edição das informações do canal: nickname, nome e descrição" | ChannelForm |
| Configurações do canal | /settings/channel | Salvar nickname, nome e descrição do canal | "Edição das informações do canal: nickname, nome e descrição" | Button "Save Changes" |

### Server-connected Components

- `UploadInfoRow` (Tela de envio com o formulário) — `Reuse?: components/videos/upload-info-row.tsx`
- `VideoPreviewCard` (Tela de envio com o formulário) — `Reuse?: components/videos/video-preview-card.tsx`
- `VideoForm` (Tela de envio com o formulário) — `Reuse?: new`
- `ThumbnailPreview` (Tela de envio com o formulário) — `Reuse?: new`
- `Button "Change Thumbnail"` (Tela de envio com o formulário) — `Reuse?: components/ui/button.tsx`
- `CategorySelect` (Tela de envio com o formulário) — `Reuse?: new`
- `ChecksStatus "Checks complete. No issues found."` (Tela de envio com o formulário) — `Reuse?: new`
- `Button "Save Changes"` (Tela de envio com o formulário) — `Reuse?: components/ui/button.tsx`
- `Button "Publish" / "Unpublish" (não desenhado)` (Tela de envio com o formulário) — `Reuse?: components/ui/button.tsx`
- `VideoForm` (Tela de edição e publicação do vídeo) — `Reuse?: new`
- `VideoPreviewCard` (Tela de edição e publicação do vídeo) — `Reuse?: components/videos/video-preview-card.tsx`
- `TopNav` (Painel de vídeos do canal) — `Reuse?: components/layout/top-nav.tsx`
- `VideoCount "24 videos"` (Painel de vídeos do canal) — `Reuse?: new`
- `VideoRow` (Painel de vídeos do canal) — `Reuse?: new`
- `VideoThumbnail com duração` (Painel de vídeos do canal) — `Reuse?: new`
- `VideoStats (views, likes, comentários)` (Painel de vídeos do canal) — `Reuse?: new`
- `PublishedAgo "2 days ago"` (Painel de vídeos do canal) — `Reuse?: new`
- `VisibilityLabel "Public"` (Painel de vídeos do canal) — `Reuse?: new`
- `StatusLabel (não desenhado)` (Painel de vídeos do canal) — `Reuse?: new`
- `AccountMenu (frame `150:1267`)` (Painel de vídeos do canal) — `Reuse?: new`
- `AccountMenuItem "Sign Out"` (Painel de vídeos do canal) — `Reuse?: new`
- `ChannelHeader` (Página pública do canal) — `Reuse?: new`
- `VideoGrid` (Página pública do canal) — `Reuse?: new`
- `VideoCard` (Página pública do canal) — `Reuse?: new`
- `ChannelSummaryCard` (Configurações do canal) — `Reuse?: new`
- `ChannelForm` (Configurações do canal) — `Reuse?: new`
- `Button "Save Changes"` (Configurações do canal) — `Reuse?: components/ui/button.tsx`

### Open Questions from Inventory

- Estados sem desenho (carregando, vazio, erro, 404, validação, salvo, publicado): a tabela de estados será proposta no `/plan-resolve`, como na fase 03, e precisa de aprovação do usuário.

## Non-UI / Deferred Capabilities

_None._

## Testing Requirements

_(from the testing-guide skills)_

### next-frontend

| Artifact type | Required layers |
|---------------|-----------------|
| Page, sync RSC | Test client children; rendered page via E2E |
| Page, async RSC | E2E only |
| Layout | E2E only when it has logic |
| Client component with state/handlers | Unit (`*.test.tsx`, jsdom) |
| Feature component (server, no logic), UI primitive, icon | None; covered via consumers |
| `lib/` module with branching or shape assumptions | Unit |
| Custom hook | Unit (`renderHook`) |
| Route handler | Integration with MSW (+ unit for extracted logic) |

### nestjs-project

| Artifact type | Required layers |
|---------------|-----------------|
| Service with DB only | Integration |
| Service with branching + DB | Unit + Integration |
| Controller | E2E only |
| DTO | E2E: one validation wiring test per endpoint |
