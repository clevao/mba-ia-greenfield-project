---
kind: phase
name: phase-04-video-channel-management
sources_mtime:
  docs/project-plan.md: "2026-12-31T17:44:08-03:00"
  docs/decisions/technical-decisions-phase-04-video-channel-management.md: "2027-01-01T18:41:23-03:00"
  docs/decisions/technical-decisions-openapi-docs-nestjs.md: "2026-12-31T17:44:08-03:00"
  docs/phases/phase-01-configuracao-base/context.md: "2026-12-31T17:44:08-03:00"
  docs/phases/phase-02-auth/context.md: "2026-12-31T17:44:08-03:00"
  docs/phases/phase-02-auth-frontend/context.md: "2026-12-31T17:44:08-03:00"
  docs/phases/phase-03-video-upload/context.md: "2027-01-01T15:05:13-03:00"
  docs/phases/phase-03-video-upload-frontend/context.md: "2027-01-01T18:25:19-03:00"
  .claude/skills/testing-guide-nestjs-project/SKILL.md: "2026-12-31T17:44:08-03:00"
---

# phase-04-video-channel-management — Context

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

**Out of scope:** _Not specified._
**Deliverables:** edição completa de vídeos, rascunho/publicação, painel de gerenciamento, edição de canal, página pública do canal.
**Affected subprojects:** `nestjs-project`, `next-frontend` (this slice covers `nestjs-project` only)
**Deferred subprojects:** _None._
**Sequencing notes:** "Depende de: Fase 02, Fase 03"

**Neighbors (for boundary detection only):**

- **Phase 03:** Upload e Processamento de Vídeos — "Upload de arquivos grandes sem travar o sistema, processamento automático do vídeo e geração de URL única."
- **Phase 05:** Página de Visualização do Vídeo — "Página onde o usuário assiste ao vídeo com player funcional, descrição, sugestões e acesso anônimo."

## Decisions Index

| Ref | Source | Scope | Topic | Status | Decision | Libraries |
|-----|--------|-------|-------|--------|----------|-----------|
| phase-04-video-channel-management/TD-01 | phase | Cross-layer | Publication state model | decided | A (published_at + visibility) | — |
| phase-04-video-channel-management/TD-02 | phase | Cross-layer | Category model | decided | A (categories table) | — |
| phase-04-video-channel-management/TD-03 | phase | Cross-layer | Custom thumbnail upload | decided | A (multipart to the API) | @nestjs/platform-express |
| phase-04-video-channel-management/TD-04 | phase | Cross-layer | Thumbnail delivery in listings | decided | A (presigned URL per item) | — |
| phase-04-video-channel-management/TD-05 | phase | Cross-layer | Views, likes and comment counts before they exist | decided | A (counts as zero) | — |
| phase-04-video-channel-management/TD-06 | phase | Cross-layer | Listing pagination contract | decided | A (page number) | — |
| phase-04-video-channel-management/TD-07 | phase | Cross-layer | Channel address and nickname changes | decided | A (by nickname) | — |
| phase-04-video-channel-management/TD-08 | phase | Backend | Rate limit on the new read and edit endpoints | decided | A (skip throttle) | — |

_Source files:_

- phase-04-video-channel-management — `docs/decisions/technical-decisions-phase-04-video-channel-management.md` (scope_type: phase)

## Capability Coverage

| Capability (from project-plan.md) | Covered by |
|-----------------------------------|------------|
| Categorias de vídeo disponíveis na plataforma | phase-04-video-channel-management/TD-02 |
| Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada | phase-04-video-channel-management/TD-03 |
| Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link) | phase-04-video-channel-management/TD-01 |
| Fluxo de rascunho → publicação | phase-04-video-channel-management/TD-01 |
| Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status) | phase-04-video-channel-management/TD-04, TD-05, TD-06, TD-08 |
| Edição de vídeos a partir do painel | phase-04-video-channel-management/TD-03 |
| Edição das informações do canal: nickname, nome e descrição | phase-04-video-channel-management/TD-07 |
| Página pública do canal com informações e listagem de vídeos | phase-04-video-channel-management/TD-04, TD-06, TD-07, TD-08 |

## Decisions Detail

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



### openapi-docs-nestjs/TD-01

**Recommendation:** é a única opção que preserva as decisões anteriores (`class-validator` em TD-06 de phase-02-auth) sem re-platform; o CLI plugin com `classValidatorShim: true` aproveita os decoradores `class-validator` existentes para inferir schemas, mantendo o boilerplate baixo. Nestia tem mérito técnico real mas o custo de migração do stack de validação inviabiliza-a sem uma decisão upstream de supersede de TD-06. Manual authoring é descartado.
**Libraries:** @nestjs/swagger
**Revisions:**
- 2026-05-12 — Esclarece que o CLI plugin (`classValidatorShim: true`) cobre apenas inferência de schemas de DTOs a partir de `class-validator`; documentação de operações, respostas tipadas por status code, contratos de erro (alinhados ao envelope de phase-02-auth/TD-07) e exemplos exigem decoradores explícitos (`@ApiOperation`, `@ApiResponse`, `@ApiBody`, `@ApiParam`, `@ApiQuery`, `@ApiExtraModels`). _Rationale:_ openapi.json gerado pelo bootstrap atual está genérico — sem detalhes de parâmetros, schemas de retorno por status, nem contratos de erro — porque a base instalada se apoiou só na introspecção automática. Esta revisão fixa que enriquecimento via decoradores explícitos faz parte da Option A escolhida, não é trabalho fora do escopo do TD.

### openapi-docs-nestjs/TD-02

**Recommendation:** o custo marginal sobre Option A é apenas um npm script (~15 linhas) e o benefício é uma fundação correta para futura integração FE (codegen offline) sem perder a UI interativa que dev/QA usam. Option B sozinho pune a experiência de desenvolvimento em dev/local; Option A sozinho compromete o pipeline de codegen futuro. Combinar é dominante.

### openapi-docs-nestjs/TD-03

**Recommendation:** alinha com a postura defensiva já estabelecida em phase 02 e não compromete consumidores legítimos (o `openapi.json` commitado em TD-02 cumpre o papel de "spec consultável fora da UI"). Re-abrir como Option A ou C é trivial no futuro se um caso de uso de API pública aparecer.

## Inherited Conventions

- Backend config uses `@nestjs/config` with namespaced `registerAs` factories, one file per domain in `src/config/`. _(from phases 02, 03)_
- Env variables are validated by the Joi schema in `src/config/env.validation.ts`. _(from phases 02, 03)_
- Config is injected via `ConfigType<typeof xxxConfig>` and `@Inject(xxxConfig.KEY)`; the factory is importable as a plain function. _(from phases 02, 03)_
- `data-source.ts` loads `.env` via `import 'dotenv/config'`, then calls `databaseConfig` as a plain function. _(from phases 02, 03)_
- Database connection parameters come from the single `databaseConfig` factory, never duplicated. _(from phases 02, 03)_
- `TypeOrmModule.forRootAsync` (not `forRoot`), injecting `databaseConfig.KEY`. _(from phases 02, 03)_

## Inherited Deferred Capabilities

| Capability | Status | Origin phase | Rationale |
|-----------|--------|--------------|-----------|
| Telas de frontend | deferred | phase-01-configuracao-base | `next-frontend/` is not initialized in this phase; UI surfaces start in a later phase. |
| Telas de cadastro, login, confirmação de conta e recuperação de senha | deferred | phase-02-auth | `next-frontend/` is not initialized in this phase; UI surfaces start in a later phase. |
| "Confirmação de conta via e-mail com link de ativação" | deferred | phase-02-auth-frontend | deferred_to_next_phase — UI landing screen de-scoped 2026-05-14; FE confirmation flow (TD-07) picked up by a future phase. BE side unchanged in `phase-02-auth`. |
| "Logout" | deferred | phase-02-auth-frontend | deferred_to_next_phase — logout button lives inside authenticated chrome (typically Phase 04). Phase 02 still implements POST `/api/auth/logout` so the contract is ready when the chrome lands. |
| "Recuperação de senha (destination screen / set-new-password)" | deferred | phase-02-auth-frontend | deferred_to_next_phase — the reset-password destination screen is absent from Figma; link destination remains a 404 until a later phase delivers the screen. |
| "Telas de cadastro, login, confirmação de conta e recuperação de senha" | deferred | phase-02-auth-frontend | Confirmation and reset-password destination screens deferred to the phase that lands them. |

## UI Inventory

_No screen inventory — UI↔API sync deferred. Run /screen-inventory 4 and then rerun /plan-context phase-04-video-channel-management to activate UI checks._

## Non-UI / Deferred Capabilities

_None._

## Testing Requirements

### nestjs-project

| Artifact type | Required layers |
|---------------|-----------------|
| Entity (`*.entity.ts`) | Integration: constraints, defaults, `select: false` |
| Service with branching + DB | Unit: branch logic (mock repo) + Integration: DB contract |
| Service with DB only (no branching) | Integration: DB contract |
| Service with configured lib (JWT, cache) | Unit: real lib with test config |
| Service with side-effect dep (email, storage) | Integration: real capture service or local adapter |
| Module with configured imports | Unit: compilation test |
| Controller | E2E only — no unit tests |
| DTO | E2E: one validation wiring test per endpoint |
| Guard (business logic in service) | E2E + Unit if complex internal logic |
| Pipe (custom) | Unit |
| Interceptor | Unit and/or E2E |
| Exception Filter | Unit + E2E |
| Middleware | E2E |

### next-frontend

_Not in this slice — testing requirements belong to the frontend slice._
