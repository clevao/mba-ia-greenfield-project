---
kind: phase
name: phase-05-video-watch-page-frontend
sources_mtime:
  docs/phases/phase-05-video-watch-page-frontend/library-refs.md: "2027-01-02T12:36:57.887634-03:00"
  docs/project-plan.md: "2027-01-02T10:57:18.170038-03:00"
  docs/decisions/technical-decisions-phase-05-video-watch-page-frontend.md: "2027-01-02T12:36:44.240420-03:00"
  docs/decisions/technical-decisions-next-frontend-config-base.md: "2026-12-31T17:44:08.392479-03:00"
  docs/decisions/technical-decisions-next-frontend-msw-foundation.md: "2026-12-31T17:44:08.396953-03:00"
  docs/decisions/technical-decisions-next-frontend-openapi-typing.md: "2026-12-31T17:44:08.398963-03:00"
  docs/phases/phase-01-configuracao-base/context.md: "2026-12-31T17:44:08.417193-03:00"
  docs/phases/phase-02-auth-frontend/context.md: "2026-12-31T17:44:08.419971-03:00"
  docs/phases/phase-02-auth/context.md: "2026-12-31T17:44:08.423113-03:00"
  docs/phases/phase-03-video-upload-frontend/context.md: "2027-01-01T18:25:19.745138-03:00"
  docs/phases/phase-03-video-upload/context.md: "2027-01-01T15:05:13.679608-03:00"
  docs/phases/phase-04-video-channel-management-frontend/context.md: "2027-01-02T10:57:18.157857-03:00"
  docs/phases/phase-04-video-channel-management/context.md: "2027-01-01T20:14:48.870372-03:00"
  docs/phases/phase-05-video-watch-page/context.md: "2027-01-02T12:24:53.380512-03:00"
  docs/phases/phase-05-video-watch-page/library-refs.md: "2027-01-02T12:24:53.381029-03:00"
  .claude/skills/testing-guide-next-frontend/SKILL.md: "2026-12-31T17:44:08.101393-03:00"
  docs/inventories/screen-inventory-phase-05-video-watch-page-frontend.md: "2027-01-02T12:30:29.681645-03:00"
---
# phase-05-video-watch-page-frontend — Context

## Scope

**Phase name:** Página de Visualização do Vídeo
**Capabilities** (literal, `docs/project-plan.md`):

- Player de vídeo com controles: play/pause, volume e barra de progresso
- Layout da página: vídeo principal + informações + sidebar com sugestões
- Descrição do vídeo com expansão/recolhimento
- Contagem de visualizações
- Sugestões de vídeos da mesma categoria na sidebar
- Acesso anônimo à visualização de vídeos
- Botão de download do vídeo
- Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)

**Out of scope:** _Not specified._
**Deliverables:** página de visualização com player funcional, sidebar de sugestões, download e acesso anônimo.
**Affected subprojects:** `nestjs-project`, `next-frontend` (this slice: `next-frontend`)
**Deferred subprojects:** _None._
**Sequencing notes:** Depende de: Fase 03, Fase 04. Slice depends on `phase-05-video-watch-page`.

**Neighbors (for boundary detection only):**

- **Phase 04:** Gerenciamento de Vídeos e Canal
- **Phase 06:** Interações Sociais (Likes, Comentários, Inscrições)

## Decisions Index

| Ref | Source | Scope | Topic | Status | Decision | Libraries |
|-----|--------|-------|-------|--------|----------|-----------|
| phase-05-video-watch-page-frontend/TD-01 | phase | Frontend | Video player | decided | C (Media Chrome) | media-chrome |
| phase-05-video-watch-page-frontend/TD-02 | phase | Frontend | Anonymous viewer id and view registration | decided | A (The BFF view route creates the cookie) | — |
| phase-05-video-watch-page-frontend/TD-03 | phase | Frontend | How the download button gets the file | decided | C (Plain link to a BFF route that redirects) | — |
| phase-05-video-watch-page-frontend/TD-04 | phase | Frontend | How the watch page gets its data | decided | A (The Server Component reads the API, per request) | — |

_Source files:_

- phase-05-video-watch-page-frontend — `docs/decisions/technical-decisions-phase-05-video-watch-page-frontend.md` (scope_type: phase)

## Capability Coverage

| Capability (from project-plan.md) | Covered by |
|-----------------------------------|------------|
| Player de vídeo com controles: play/pause, volume e barra de progresso | phase-05-video-watch-page-frontend/TD-01 |
| Layout da página: vídeo principal + informações + sidebar com sugestões | phase-05-video-watch-page-frontend/TD-04 |
| Descrição do vídeo com expansão/recolhimento | phase-05-video-watch-page-frontend/TD-04 |
| Contagem de visualizações | phase-05-video-watch-page-frontend/TD-02 |
| Sugestões de vídeos da mesma categoria na sidebar | phase-05-video-watch-page-frontend/TD-04 |
| Acesso anônimo à visualização de vídeos | phase-05-video-watch-page-frontend/TD-04 |
| Botão de download do vídeo | phase-05-video-watch-page-frontend/TD-03 |
| Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens) | phase-05-video-watch-page-frontend/TD-04 |

## Decisions Detail

### phase-05-video-watch-page-frontend/TD-01

**Recommendation:** covers the three controls and their accessibility without owning player behaviour, on a mature package. Option A is enough if matching the design does not matter.
**Libraries:** media-chrome

### phase-05-video-watch-page-frontend/TD-02

**Recommendation:** follows the decided contract with the least machinery.
**Libraries:** —

### phase-05-video-watch-page-frontend/TD-03

**Recommendation:** a link that always works with no client state; the failure case is rare.
**Libraries:** —

### phase-05-video-watch-page-frontend/TD-04

**Recommendation:** reuses the channel page pattern for data that any visitor may read.
**Libraries:** —

## Inherited Decisions Detail

### phase-05-video-watch-page/TD-01

**Recommendation:** the phase asks for anonymous viewing, not owner preview, and keeping the owner contract untouched is safer.
**Libraries:** —

### phase-05-video-watch-page/TD-02

**Recommendation:** simplest way to avoid broken playback; the longer exposure is acceptable for videos that anyone with the link may already watch and download.
**Libraries:** —
**Revisions:**
- 2027-01-02 — Playback URL lifetime set to 6 hours; uploads and download keep 1 hour. Rationale: user's answer to AMB-1.

### phase-05-video-watch-page/TD-03

**Recommendation:** a clear meaning at low cost; a threshold can be added later without changing the endpoint.
**Libraries:** —

### phase-05-video-watch-page/TD-04

**Recommendation:** reasonable protection for the project's size. It is not fraud-proof.
**Libraries:** ioredis
**Revisions:**
- 2027-01-02 — A repeated view of the same video by the same viewer is ignored for 1 hour. Rationale: user's answer to AMB-2.

### phase-05-video-watch-page/TD-05

**Recommendation:** matches the capability exactly. Choose C if an empty sidebar is unacceptable.
**Libraries:** —
**Revisions:**
- 2027-01-02 — The suggestion list returns up to 12 videos, without pagination. Rationale: user's answer to AMB-3.

### next-frontend-config-base/TD-01

**Recommendation:** Three converging reasons: (1) **Type-inference matches the FE's strict-TS culture** — `lib/env.ts` exports a typed `env` object with no `as` casts, satisfying the project's "Type Safety" working principle. (2) **Ecosystem gravity in Next.js / React 19** — Zod is the de-facto schema language for App Router (Server Actions inputs, form resolvers, future contract validation), so introducing it once at the env layer compounds value for forms in Phase 02+. (3) **Direct enablement of TD-02 Option A (`@t3-oss/env-nextjs`)** — t3-env's first-citizen validator. Backend parity with Joi is not load-bearing: env schemas are not shared FE↔BE (different runtimes, different key sets); two validators across two subprojects is a bounded cost.
**Libraries:** zod

### next-frontend-config-base/TD-02

**Recommendation:** The only option that combines (i) **type-level NEXT_PUBLIC_ prefix enforcement**, (ii) **runtime Proxy-based leak detection**, and (iii) **single-file, single-import-path consumer ergonomics**. Option B reaches roughly the same _structural_ outcome at higher implementation and maintenance cost, with a weaker guarantee (no prefix enforcement, no proxy). Option C is unsafe at any non-trivial team size. The marginal cost over B is one ~3KB dep — well-spent for the strongest boundary among the three.
**Libraries:** @t3-oss/env-nextjs

### next-frontend-config-base/TD-03

**Recommendation:** Aligned with the BFF testing strategy and architectural commitment already documented in `next-frontend/CLAUDE.md` (Route Handlers as the only NestJS caller; BFF tests stub `fetch` via MSW). Eliminates CORS, eliminates public exposure of the backend URL, and produces the smallest correct foundation. Option B's `NEXT_PUBLIC_API_URL` is a future-proofing concession with no current consumer — and adding a public key later is a non-breaking change, while removing one is breaking. Option C ties a foundational decision to infra work explicitly deferred elsewhere. The Docker networking gap (how server-in-container resolves the backend) is a separate orthogonal decision, surfaced below.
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

**Recommendation:** The user's "import only what it needs" requirement is satisfied at the *authoring* layer by TD-01 (per-domain files; each phase adds one file). At the *runtime* layer, loading all handlers is the canonical MSW v2 model and imposes no cost on tests that don't fetch the extra URLs. `onUnhandledRequest: "error"` enforces that a phase's test cannot accidentally invoke a route outside its scope (the fetch fails loudly with "no handler matched"), which is the strongest version of "stays inside its phase" available. Option B's per-suite composition pays real boilerplate cost for an explicitness gain that TD-01 already provides at a different layer. Option C invents a Vitest-projects-shaped problem for a phase-shaped concern.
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

**Recommendation:** `page.route()` only for the fake storage host, plus one manual check against the real stack before closing the phase.
**Libraries:** —

### phase-03-video-upload-frontend/TD-07

**Recommendation:** the link has no destination before Phase 05 and there is a single origin today; moving to B later is contained in one helper.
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

_Backend TDs of phases 01–04 are not repeated here: they shape no frontend work in this slice. They stay in each phase's `context.md`._

## Inherited Conventions

- Backend config uses `@nestjs/config` with namespaced `registerAs` factories, one file per domain in `src/config/`. _(from phase 01)_
- Env variables are validated by a Joi schema in `src/config/env.validation.ts`. _(from phase 01)_
- Config is injected via `ConfigType<typeof xxxConfig>` and `@Inject(xxxConfig.KEY)`. _(from phase 01)_
- `data-source.ts` loads `.env` via `dotenv/config`, then calls `databaseConfig`. _(from phase 01)_
- DB connection parameters come from the single `databaseConfig` factory. _(from phase 01)_
- `TypeOrmModule.forRootAsync` with `autoLoadEntities: true`, `synchronize: false`. _(from phase 01)_

## Inherited Deferred Capabilities

| Capability | Status | Origin phase | Rationale |
|-----------|--------|--------------|-----------|
| Telas de frontend | deferred | phase-01-configuracao-base | Frontend not initialized in that phase |
| Telas de cadastro, login, confirmação de conta e recuperação de senha | deferred | phase-02-auth | Frontend not initialized in that phase |
| "Confirmação de conta via e-mail com link de ativação" | deferred | phase-02-auth-frontend | UI landing screen de-scoped |
| "Logout" | deferred | phase-02-auth-frontend | Button lives in authenticated chrome |
| "Recuperação de senha (destination screen / set-new-password)" | deferred | phase-02-auth-frontend | Screen absent from Figma; link is a 404 |
| "Telas de cadastro, login, confirmação de conta e recuperação de senha" | deferred | phase-02-auth-frontend | Confirmation and reset screens still missing |

## UI Inventory

**Source:** `docs/inventories/screen-inventory-phase-05-video-watch-page-frontend.md`
**Screens in scope:** 1

### UI ↔ Capability Join

| Screen | Route | Verb | Capability | Covering Component |
|--------|-------|------|------------|-------------------|
| Página de visualização do vídeo | /v/[publicId] | Reproduzir o vídeo, pausar, ajustar o volume e avançar pela barra de progresso | "Player de vídeo com controles: play/pause, volume e barra de progresso" | VideoPlayer |
| Página de visualização do vídeo | /v/[publicId] | Exibir o título e o canal do vídeo ao lado das sugestões | "Layout da página: vídeo principal + informações + sidebar com sugestões" | VideoTitle, ChannelName |
| Página de visualização do vídeo | /v/[publicId] | Exibir a descrição do vídeo, recolhida ou expandida | "Descrição do vídeo com expansão/recolhimento" | VideoDescription |
| Página de visualização do vídeo | /v/[publicId] | Registrar a visualização quando a reprodução começa | "Contagem de visualizações" | VideoPlayer |
| Página de visualização do vídeo | /v/[publicId] | Exibir o total de visualizações | "Contagem de visualizações" | ViewsAndDate |
| Página de visualização do vídeo | /v/[publicId] | Listar vídeos da mesma categoria | "Sugestões de vídeos da mesma categoria na sidebar" | SuggestionList |
| Página de visualização do vídeo | /v/[publicId] | Exibir o vídeo a um visitante sem login | "Acesso anônimo à visualização de vídeos" | VideoPlayer |
| Página de visualização do vídeo | /v/[publicId] | Baixar o arquivo do vídeo | "Botão de download do vídeo" | DownloadButton |
| Página de visualização do vídeo | /v/[publicId] | Abrir um vídeo não listado pelo link direto | "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)" | VideoPlayer |

### Server-connected Components

- `TopNav` (Página de visualização do vídeo) — `Reuse?: components/layout/top-nav.tsx`
- `VideoPlayer` (Página de visualização do vídeo) — `Reuse?: new`
- `DownloadButton` (Página de visualização do vídeo) — `Reuse?: components/ui/button.tsx`
- `ViewsAndDate` (Página de visualização do vídeo) — `Reuse?: new`
- `VideoDescription` (Página de visualização do vídeo) — `Reuse?: new`
- `SuggestionList` (Página de visualização do vídeo) — `Reuse?: new`
- `SuggestionItem` (Página de visualização do vídeo) — `Reuse?: new`

### Open Questions from Inventory

- Estados sem desenho, a propor no `/plan-resolve`: vídeo inexistente ou não publicado, falha ao carregar a página, carregando, falha na reprodução, sem descrição, descrição curta (sem botão) e sem sugestões.

## Non-UI / Deferred Capabilities

_None._

## Testing Requirements

### next-frontend

| Artifact type | Required layers |
|---------------|-----------------|
| Page, async Server Component | E2E (`*.e2e-spec.ts`) only |
| Layout | None unless it adds logic; else E2E |
| Client component with state/handlers | `*.test.tsx` (RTL, jsdom docblock, MSW for fetch) |
| Feature component without logic | Skip unit; covered by the page E2E |
| shadcn primitive, icon | None |
| `lib/` utility or boundary module with branching | `*.test.ts` |
| Custom hook | `*.test.ts(x)` with `renderHook` |
| Route handler | `*.integration.test.ts` with MSW (+ `*.test.ts` for extracted logic) |
| Error / not-found / loading / metadata | See the guide (`artifacts/future-types.md`) |
