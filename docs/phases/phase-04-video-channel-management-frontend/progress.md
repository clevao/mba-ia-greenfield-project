# phase-04-video-channel-management-frontend — Progress

**Status:** in_progress
**SIs:** 13/28 completed

### SI-04.0.1 — Infra: install batch shadcn primitives
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - The shadcn CLI (4.24.2) generated imports from the `cn` package and from `lucide-react`; replaced with `@/lib/utils` and new icons in `components/icons/`, and `cn` was uninstalled.
  - Select, textarea and radio group aligned to the tokens used by `input.tsx`; `dark:` overrides dropped.
  - `tsc` first failed on a corrupted generated file under `.next/dev/types`; the folder was removed.
  - Lint has one pre-existing warning in `components/auth/signup-form.tsx`.

### SI-04.0.2 — Tests shadcn batch
- **Status:** completed
- **Tests:** 11 passing
- **Observations:** none

### SI-04.0.3 — Componentes de vídeo e paginação de listas
- **Status:** completed
- **Tests:** 25 passing
- **Observations:**
  - Added `formatTimeAgo()` to `lib/video/format.ts`.
  - VideoForm owns the react-hook-form + Zod state; server data, errors and actions come in as props.
  - Radix Select tests log `act(...)` warnings in jsdom.

### SI-04.0.4 — Componentes de canal
- **Status:** completed
- **Tests:** 7 passing
- **Observations:** none

### SI-04.1 — Descrição e duração na listagem do painel (backend)
- **Status:** completed
- **Tests:** 6 passing (3 integration, 3 e2e)
- **Observations:**
  - `npm run openapi:export` (ts-node) produces empty schemas; the contract was exported from the build (`npm run build` + `node dist/openapi-export.js`). The plan text cites the wrong command.

### SI-04.2 — Infra: sincronizar o contrato e os mocks
- **Status:** completed
- **Tests:** no tests of its own; existing suites pass (auth 36, upload 21, hooks+lib 74, api 36)
- **Observations:**
  - A `_fail.ts` helper was added to `mocks/handlers/` and shared by the handlers.
  - MSW gained prefixes `unpublishable-video*` and `big-thumbnail*` for route tests.
  - The run over all suites at once exceeds 10 minutes; ran in batches with one worker.

### SI-04.3 — Rotas BFF de categorias, edição, publicação e thumbnail
- **Status:** completed
- **Tests:** 14 passing (12 new)
- **Observations:**
  - Route tests must import the route in `beforeAll`, after MSW patches `fetch`.

### SI-04.4 — Loading data on signed-in screens (Setup)
- **Status:** completed
- **Tests:** 4 passing
- **Observations:**
  - Vitest jsdom workers time out on a cold bind mount (60s); warming the file cache and using `--pool=threads` works.
  - Added `loginPath()` to `lib/auth/return-to.ts`, shared with the SI-04.5 guard.

### SI-04.5 — Proteção por segmento e casca para visitante
- **Status:** completed
- **Tests:** 6 passing
- **Observations:**
  - The `my-videos`, `settings/channel` and `videos/[publicId]/edit` guards only take effect once their pages exist (SI-04.11 to SI-04.14); the redirect is checked by the E2E specs.

### SI-04.6 — Rota BFF da listagem do painel
- **Status:** completed
- **Tests:** 4 passing
- **Observations:** none

### SI-04.7 — Rota BFF do canal do usuário
- **Status:** completed
- **Tests:** 4 passing
- **Observations:** none

### SI-04.8 — Menu da conta, logout e navegação
- **Status:** completed
- **Tests:** 7 passing in components/layout (3 account menu, 2 container, 2 top nav)
- **Observations:**
  - Data and logout wiring live in a new `components/layout/account-menu-container.tsx`, which `top-nav.tsx` renders.
  - The top-nav test now finds the avatar as a button (it opens the menu) instead of an image.
  - Done before the drift audits because Claude in Chrome was not connected.

### SI-04.9 — Leitura pública do canal no servidor
- **Status:** completed
- **Tests:** 12 passing in lib/channels and lib/video (4 public read + 8 new relative time)
- **Observations:**
  - formatTimeAgo had already been added in SI-04.0.3; its unit tests were added here.

### SI-04.10.0 — Drift audit: Tela de envio com o formulário
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.10a — Tela de envio com o formulário (visual shell)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.10b — Tela de envio com o formulário (lógica & wiring)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.11.0 — Drift audit: Tela de edição e publicação do vídeo
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.11a — Tela de edição e publicação do vídeo (visual shell)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.11b — Tela de edição e publicação do vídeo (lógica & wiring)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.12.0 — Drift audit: Painel de vídeos do canal
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.12a — Painel de vídeos do canal (visual shell)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.12b — Painel de vídeos do canal (lógica & wiring)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.13.0 — Drift audit: Página pública do canal
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.13a — Página pública do canal (visual shell)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.13b — Página pública do canal (lógica & wiring)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.14.0 — Drift audit: Configurações do canal
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.14a — Configurações do canal (visual shell)
- **Status:** pending
- **Tests:** -
- **Observations:** none

### SI-04.14b — Configurações do canal (lógica & wiring)
- **Status:** pending
- **Tests:** -
- **Observations:** none
