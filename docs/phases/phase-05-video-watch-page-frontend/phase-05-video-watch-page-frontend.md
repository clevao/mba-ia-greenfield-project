---
kind: phase
name: phase-05-video-watch-page-frontend
test_specs_aware: true
sources_mtime:
  docs/phases/phase-05-video-watch-page-frontend/context.md: "2027-01-02T12:36:57.946726-03:00"
  docs/phases/phase-05-video-watch-page-frontend/library-refs.md: "2027-01-02T12:36:57.887634-03:00"
  docs/project-plan.md: "2027-01-02T10:57:18.170038-03:00"
  docs/decisions/technical-decisions-phase-05-video-watch-page-frontend.md: "2027-01-02T12:36:44.240420-03:00"
  docs/decisions/technical-decisions-next-frontend-config-base.md: "2026-12-31T17:44:08.392479-03:00"
  docs/decisions/technical-decisions-next-frontend-msw-foundation.md: "2026-12-31T17:44:08.396953-03:00"
  docs/decisions/technical-decisions-next-frontend-openapi-typing.md: "2026-12-31T17:44:08.398962-03:00"
  docs/phases/phase-01-configuracao-base/context.md: "2026-12-31T17:44:08.417192-03:00"
  docs/phases/phase-02-auth-frontend/context.md: "2026-12-31T17:44:08.419970-03:00"
  docs/phases/phase-02-auth/context.md: "2026-12-31T17:44:08.423112-03:00"
  docs/phases/phase-03-video-upload-frontend/context.md: "2027-01-01T18:25:19.745138-03:00"
  docs/phases/phase-03-video-upload/context.md: "2027-01-01T15:05:13.679608-03:00"
  docs/phases/phase-04-video-channel-management-frontend/context.md: "2027-01-02T10:57:18.157856-03:00"
  docs/phases/phase-04-video-channel-management/context.md: "2027-01-01T20:14:48.870371-03:00"
  docs/phases/phase-05-video-watch-page/context.md: "2027-01-02T12:24:53.380511-03:00"
  docs/phases/phase-05-video-watch-page/library-refs.md: "2027-01-02T12:24:53.381028-03:00"
  .claude/skills/testing-guide-next-frontend/SKILL.md: "2026-12-31T17:44:08.101393-03:00"
  docs/inventories/screen-inventory-phase-05-video-watch-page-frontend.md: "2027-01-02T12:30:29.681644-03:00"
---

# Phase 05 — Página de Visualização do Vídeo (frontend)

## Objective

Entregar, em `next-frontend`, a página pública `/v/<public_id>`: player com play/pause, volume e barra de progresso, informações do vídeo com descrição expansível, contagem de visualizações, sugestões da mesma categoria, download e acesso anônimo, inclusive para vídeos não listados.

---

## Step Implementations

### SI-05.0.1 — Infra: sincronizar o contrato da API e o upstream falso

**Description:** Trazer as rotas `/watch` para o contrato do frontend e criar os dados falsos que os testes seguintes usam.

**Technical actions:**

1. Copiar `nestjs-project/openapi.json` para `next-frontend/openapi.json` e rodar `npm run openapi:types` (per `next-frontend-openapi-typing/TD-02`)
2. Acrescentar em `lib/api/contracts.ts` os aliases `WatchVideo`, `WatchDownload`, `WatchSuggestions` e `WatchSuggestion` (per `next-frontend-openapi-typing/TD-04`)
3. Criar `mocks/handlers/watch.ts` (4 rotas `/watch`), tipado por esses aliases, e registrá-lo em `mocks/handlers/index.ts` (per `next-frontend-msw-foundation/TD-01`); `playback_url` aponta para `http://storage.test/...`
4. Definir no handler os gatilhos reservados por `publicId`: `missing-video` (404), `broken-video` (500), `broken-suggestions` (500 só nas sugestões), `no-suggestions`, `no-description`, `short-description`, `unplayable-video` (a URL de reprodução responde 404) e `unlisted-video`; os demais ids têm descrição longa e sugestões

**Tests:** _(empty — Infra)_

**Dependencies:** none

**Acceptance criteria:**

- `lib/api/types.gen.ts` contém as quatro rotas `/watch/{publicId}`
- `npx tsc --noEmit` termina com código 0 e a suíte Vitest existente continua passando

---

### SI-05.0.2 — Custom-business simple group: ícone de download e lista de sugestões

**Description:** Criar os componentes sem estado da página: ícone do botão e lateral de sugestões.

**Technical actions:**

1. Criar `components/icons/download-icon.tsx`
2. Criar `components/watch/suggestion-item.tsx` — miniatura com duração, título, canal, visualizações e tempo; link para `/v/<public_id>`
3. Criar `components/watch/suggestion-list.tsx` — renderiza os itens; lista vazia não mostra mensagem

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `suggestion-item.tsx` | Unit: link, título, canal, duração; sem miniatura | `components/watch/__tests__/suggestion-item.test.tsx` |

**Dependencies:** SI-05.0.1 — usa o tipo `WatchSuggestion`

**Acceptance criteria:**

- Cada sugestão mostra título, canal, duração, visualizações e tempo, e abre `/v/<public_id>`
- Sem sugestões, a lateral fica vazia e sem texto

---

### SI-05.0.3 — Custom-business complex: VideoDescription

**Description:** Descrição do vídeo, recolhida em 3 linhas e expansível.

**Technical actions:**

1. Criar `components/watch/video-description.tsx` (client) — texto simples com quebras de linha, sem transformar URLs ou tempos em links
2. Recolher em 3 linhas e mostrar "Show more" / "Show less", com `aria-expanded`, só quando o texto passa de 3 linhas
3. Não renderizar nada quando `description` é `null` ou vazia

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `video-description.tsx` | Unit: expandir e recolher, texto curto sem botão, sem descrição | `components/watch/__tests__/video-description.test.tsx` |

**Dependencies:** SI-05.0.1

**Acceptance criteria:**

- Uma descrição com mais de 3 linhas aparece recolhida e "Show more" mostra o texto inteiro; "Show less" recolhe
- Uma descrição de até 3 linhas aparece inteira, sem botão
- Sem descrição, o bloco não aparece

---

### SI-05.0.4 — Custom-business complex: VideoPlayer

**Description:** Player com os controles aprovados e os estados de carregamento e de falha.

**Technical actions:**

1. Instalar `media-chrome@4.19.5` (per `phase-05-video-watch-page-frontend/TD-01`) e conferir na documentação o uso no Next.js (renderização no servidor) e o evento de erro da mídia
2. Criar `components/watch/video-player.tsx` (client) com `MediaController`, `<video slot="media">` e `MediaControlBar`: play/pause, mudo, volume, progresso, tempo e tela cheia
3. Mostrar `MediaLoadingIndicator` enquanto a mídia carrega
4. No erro da mídia, mostrar sobre o player "This video can't be played. Reload the page." com um botão que recarrega a página
5. Aplicar as cores do projeto pelas variáveis `--media-*`, usando os tokens de `app/globals.css`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `video-player.tsx` | Unit: controles presentes, `src` recebido, mensagem e botão no erro | `components/watch/__tests__/video-player.test.tsx` |

**Dependencies:** SI-05.0.1

**Acceptance criteria:**

- O player oferece play/pause, mudo e volume, barra de progresso, tempo e tela cheia, todos operáveis por teclado, e nenhum outro controle
- Quando o arquivo não pode ser reproduzido, a mensagem e o botão de recarregar aparecem sobre o player

---

### SI-05.1 — Leitura do vídeo e das sugestões no servidor

**Description:** Módulo `server-only` que lê, por requisição, os dados públicos da página.

**Technical actions:**

1. Criar `lib/watch/public.ts` com `import "server-only"`, no padrão de `lib/channels/public.ts`: `GET /watch/{publicId}` e `GET /watch/{publicId}/suggestions` pelo `upstream`, com `cache: "no-store"` e sem token (per `phase-05-video-watch-page-frontend/TD-04`)
2. Devolver `{ found: false }` no 404 do vídeo e lançar erro nas outras falhas do vídeo
3. Devolver lista vazia quando só a leitura das sugestões falha
4. Memorizar a leitura do vídeo por requisição (`cache` do React), para a página e o título não chamarem a API duas vezes

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `lib/watch/public.ts` | Integration (MSW): encontrado, 404, erro 500, falha só nas sugestões, sem `Authorization` | `lib/watch/__tests__/public.integration.test.ts` |

**Dependencies:** SI-05.0.1

**Acceptance criteria:**

- Um vídeo publicado (público ou não listado) é lido com suas sugestões, sem token
- Um vídeo inexistente ou não publicado resulta em "não encontrado"
- Uma falha nas sugestões não impede a leitura do vídeo

---

### SI-05.2 — Rota BFF de registro da visualização

**Route:** POST /api/watch/[publicId]/views

**Description:** Registrar a visualização com o id do usuário ou um id anônimo em cookie.

**Technical actions:**

1. Criar `app/api/watch/[publicId]/views/route.ts` (per `### API Contracts` → BFF tier)
2. Usar `session.userId` quando há login (per `phase-05-video-watch-page-frontend/TD-02`)
3. Sem login, ler o cookie `streamtube_viewer`; se faltar ou não casar com `^[A-Za-z0-9-]{1,64}$`, gerar um UUID e gravá-lo (`httpOnly`, `sameSite: "lax"`, `secure` em produção, 1 ano)
4. Chamar a API com `X-Viewer-Id` e repassar 204, 400 e 404

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `views/route.ts` | Integration (MSW): logado, visitante sem cookie, com cookie, cookie inválido, 404 | `app/api/watch/[publicId]/views/__tests__/route.integration.test.ts` |

**Dependencies:** SI-05.0.1

**Acceptance criteria:**

- `POST /api/watch/[publicId]/views` de um visitante sem cookie retorna `204` e grava o cookie do id anônimo
- Um segundo pedido do mesmo visitante envia o mesmo `X-Viewer-Id`
- Com login, o `X-Viewer-Id` é o id do usuário e nenhum cookie anônimo é criado
- Para um vídeo indisponível retorna `404` com `VIDEO_NOT_FOUND`

---

### SI-05.3 — Rota BFF de download

**Route:** GET /api/watch/[publicId]/download

**Description:** Redirecionar para a URL assinada do arquivo original.

**Technical actions:**

1. Criar `app/api/watch/[publicId]/download/route.ts` (per `phase-05-video-watch-page-frontend/TD-03`)
2. Pedir a URL à API a cada acesso e responder 302 com `Location` igual à `url`
3. Em qualquer falha, responder 302 para `/v/<publicId>` (endereço relativo)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `download/route.ts` | Integration (MSW): 302 para a URL assinada; 302 para a página no 404 e no 500 | `app/api/watch/[publicId]/download/__tests__/route.integration.test.ts` |

**Dependencies:** SI-05.0.1

**Acceptance criteria:**

- `GET /api/watch/[publicId]/download` de um vídeo publicado retorna `302` para a URL assinada
- Para um vídeo indisponível retorna `302` para `/v/<publicId>`

---

### SI-05.4.0 — Drift audit: Página de visualização do vídeo

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-2219
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página de visualização do vídeo`

**Technical actions:**

1. **Drift audit** — ler o quadro pelo Chrome (regra do usuário: não usar o MCP do Figma) e comparar com `components/layout/top-nav.tsx` e `components/ui/button.tsx`; classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e registrar em `frontend-drift-report.md`, na pasta do plano, na seção `## Screen: video-watch`. A comparação é visual, sem medidas extraídas. Nenhuma edição de código.

**Dependencies:** none

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- `frontend-drift-report.md` tem uma linha com decisão para cada um dos dois componentes
- `git diff --name-only HEAD -- next-frontend` não muda com este SI

---

### SI-05.4a — Tela de visualização do vídeo (visual shell)

**Route:** /v/[publicId]
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-2219
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página de visualização do vídeo`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: video-watch`

**Technical actions:**

1. **Apply drift decisions** — aplicar as decisões do relatório, sem reavaliar
2. **Visual shell** — criar `app/v/layout.tsx` (só `TopNav`, sem `SideNav`) e `app/v/[publicId]/page.tsx` com o desenho lido pelo Chrome: duas colunas, player, título, canal, linha de ações com "Download", cartão com "N views • tempo" e descrição, lateral de sugestões; aplicar a tabela de diferenças aprovadas

**Dependencies:** SI-05.4.0 + SI-05.0.2, SI-05.0.3, SI-05.0.4

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- `app/v/[publicId]/page.tsx` e `app/v/layout.tsx` compilam com `npm run build`
- A tela corresponde ao quadro, com as diferenças aprovadas e sem menu lateral

---

### SI-05.4b — Tela de visualização do vídeo (lógica & wiring)

**Test Specs:** see `next-frontend/specs/pagina-de-visualizacao-do-video.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página de visualização do vídeo`

**Technical actions:**

1. Ligar a página a `lib/watch/public.ts`; `notFound()` quando não encontrado; título da aba com o título do vídeo; canal com link para `/c/<nickname>`; "Download" como link simples para a rota BFF (per `phase-05-video-watch-page-frontend/TD-03`, `TD-04`)
2. Criar `app/v/[publicId]/not-found.tsx` ("Video not found") e `error.tsx` (`LoadError`, "Try again"); não criar `loading.tsx`
3. No `VideoPlayer`, chamar `POST /api/watch/[publicId]/views` uma vez, no primeiro `play`, ignorando falhas (per `phase-05-video-watch-page-frontend/TD-02`)
4. Preparar a reprodução nos testes E2E: servir um vídeo pequeno no host falso `storage.test` (só ali vale `page.route()`); conferir se o Chromium do Playwright toca H.264 e, se não, usar WebM

**Dependencies:**

- `SI-05.4a`
- `SI-05.1`, `SI-05.2`, `SI-05.3`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `components/watch/video-player.tsx` | Unit: uma única chamada de visualização; falha não afeta o player | `components/watch/__tests__/video-player.test.tsx` |

**Acceptance criteria:**

- Um visitante sem login abre `/v/<public_id>` de um vídeo público ou não listado e assiste
- Um vídeo inexistente ou não publicado responde com status `404` e a tela "Video not found"
- Uma falha ao carregar mostra a tela de erro com "Try again"
- O primeiro play registra uma visualização; pausar e tocar de novo não registra outra
- Sem sugestões, ou com falha nelas, a lateral fica vazia e o vídeo funciona

---

## Technical Specifications

### API Contracts

> _BFF tier — contrato exposto ao navegador. A fonte do contrato é `nestjs-project/openapi.json`, copiado para `next-frontend/openapi.json` (SI-05.0.1)._

#### POST /api/watch/[publicId]/views (SI-05.2)

**forwards-to:** `POST /watch/{publicId}/views` *(derived: project contract source)*

**Request headers:**
- X-Viewer-Id: não vem do navegador; a rota o monta com `session.userId` ou com o id anônimo do cookie, criado se faltar *(per phase-05-video-watch-page-frontend/TD-02)*

**Request body:** nenhum *(derived: project contract source)*

**Response 204 (FE-facing):** sem corpo *(derived: project contract source; reshape: none)*

**Set-Cookie / session side-effect:** para visitante sem login e sem cookie, grava o cookie do id anônimo *(per phase-05-video-watch-page-frontend/TD-02)*

**Error responses (FE-facing):**
- 404 VIDEO_NOT_FOUND: pass-through *(derived: project contract source)*
- 400 VALIDATION_ERROR: pass-through *(derived: project contract source)*

---

#### GET /api/watch/[publicId]/download (SI-05.3)

**forwards-to:** `GET /watch/{publicId}/download` *(derived: project contract source)*

**Response 302 (FE-facing):** `Location` com a `url` assinada devolvida pela API *(per phase-05-video-watch-page-frontend/TD-03)*

**Error responses (FE-facing):**
- qualquer falha da API: 302 para `/v/<publicId>`, que mostra o estado da própria página (404 quando o vídeo não está disponível) *(per phase-05-video-watch-page-frontend/TD-03)*

---

#### Leituras no servidor (sem rota BFF)

`GET /watch/{publicId}` e `GET /watch/{publicId}/suggestions` são lidos pelo Server Component através de um módulo `server-only`, por requisição, com `no-store` e sem token *(per phase-05-video-watch-page-frontend/TD-04)*.

### UI Contracts

#### Screen: Página de visualização do vídeo

**Route:** `/v/[publicId]`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-2219 (node `GQWfeZlsBgxDq1AZLuOzI2:152:2219`). Ler a tela pelo Chrome, não pelo MCP do Figma (regra do usuário).
**Purpose:** "Layout da página: vídeo principal + informações + sidebar com sugestões"

**Auth requirement:** Anonymous _(source: phase-05-video-watch-page/TD-01)_

**Rendering strategy:** Server Component (RSC); player e descrição são Client Components _(source: phase-05-video-watch-page-frontend/TD-04)_

**Reused DS components:**
- `components/layout/top-nav.tsx` — TopNav — como está hoje: "Sign in" para visitante; sem busca nem microfone
- `components/ui/button.tsx` — DownloadButton — link no estilo do "Share", na linha de ações
- `components/watch/video-player.tsx` (new) — VideoPlayer — Media Chrome sobre `<video>`; estado de reprodução
- `components/icons/download-icon.tsx` (new) — DownloadIcon — ícone do botão
- `components/watch/video-description.tsx` (new) — VideoDescription — estado recolhida/expandida
- `components/watch/suggestion-list.tsx` (new) — SuggestionList — até 12 itens, sem os filtros do desenho
- `components/watch/suggestion-item.tsx` (new) — SuggestionItem — miniatura com duração, título, canal, visualizações e tempo; sem selo

**Server-connected components:**
- `VideoPlayer` — verbs: reproduzir, pausar, ajustar volume, avançar; registrar a visualização | endpoint: `POST /api/watch/[publicId]/views` (§API Contracts → BFF tier) | reuse: new
- `DownloadButton` — verbs: baixar o arquivo | endpoint: `GET /api/watch/[publicId]/download` (§API Contracts → BFF tier) | reuse: `components/ui/button.tsx`
- `ViewsAndDate`, `VideoDescription`, `VideoTitle`, `ChannelName` — dados recebidos do Server Component (§API Contracts → Leituras no servidor) | reuse: new
- `SuggestionList` / `SuggestionItem` — verbs: listar vídeos da mesma categoria | dados do Server Component | reuse: new

**Diferenças aprovadas em relação ao desenho** _(aprovadas pelo usuário em 2027-01-02)_:

| Area | Rule |
|---|---|
| Download | The frame has none: add a "Download" button on the action row, in the style of "Share" |
| Left out | Subscribers, "Subscribe", avatar, likes and dislikes, comments, "Share", the "⋮" menu, search, microphone, sidebar filters, verified badge, chapters |
| Player controls | Play/pause, mute and volume, progress bar, time and fullscreen; no next, autoplay, captions, settings, miniplayer or theater mode |
| Description | Collapsed to 3 lines with "Show more" and "Show less"; plain text with line breaks, no links made from URLs or timestamps |
| Side menu | None, as in the frame |
| Channel name | Opens `/c/<nickname>` |

**Behaviors:**

*Rendered states* _(estados sem desenho, aprovados pelo usuário em 2027-01-02)_:

| State | Behavior |
|-------|----------|
| Video unknown or not published | 404 screen with "Video not found" |
| Page fails to load | Error screen with a "Try again" button |
| Page loading | No loading screen of its own (keeps the real 404); the player shows an indicator while the video loads |
| Playback fails | Message over the player, "This video can't be played. Reload the page.", with a reload button |
| No description | The description block is not shown |
| Short description (up to 3 lines) | Shown in full, without a "Show more" button |
| No suggestions, or reading them fails | Empty sidebar, no message; the video works normally |

*Interactions:*
- primeiro `play` → uma chamada a `POST /api/watch/[publicId]/views`; novos `play` no mesmo vídeo não chamam de novo, e uma falha não afeta a reprodução
- "Show more" / "Show less" → expande ou recolhe a descrição
- item da lateral → abre `/v/<public_id>` do vídeo escolhido
- nome do canal → abre `/c/<nickname>`
- botão de menu do `TopNav` → continua sem ação

**Error Catalog → UX mapping:**

| errorCode | UX treatment |
|-----------|--------------|
| `VIDEO_NOT_FOUND` | Tela 404 "Video not found" |
| `VALIDATION_ERROR` (registro da visualização) | Ignorado; nada é mostrado |

**Client-side validation mirror:** _None._

**Accessibility notes:**
- o botão que expande a descrição indica o estado (`aria-expanded`)
- os controles do player funcionam por teclado

### UI ↔ API Traceability Matrix

| Verb | Component | Screen | Endpoint (from API Contracts) | TD ref |
|------|-----------|--------|-------------------------------|--------|
| Reproduzir, pausar, ajustar o volume e avançar | VideoPlayer | /v/[publicId] | `playback_url` da leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-01, TD-04 |
| Exibir o título e o canal | VideoTitle, ChannelName | /v/[publicId] | leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-04 |
| Exibir a descrição, recolhida ou expandida | VideoDescription | /v/[publicId] | leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-04 |
| Registrar a visualização | VideoPlayer | /v/[publicId] | `POST /api/watch/[publicId]/views` → forwards-to `POST /watch/{publicId}/views` | phase-05-video-watch-page-frontend/TD-02 |
| Exibir o total de visualizações | ViewsAndDate | /v/[publicId] | leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-04 |
| Listar vídeos da mesma categoria | SuggestionList | /v/[publicId] | leitura no servidor `GET /watch/{publicId}/suggestions` | phase-05-video-watch-page-frontend/TD-04 |
| Exibir o vídeo sem login | VideoPlayer | /v/[publicId] | leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-04 |
| Baixar o arquivo | DownloadButton | /v/[publicId] | `GET /api/watch/[publicId]/download` → forwards-to `GET /watch/{publicId}/download` | phase-05-video-watch-page-frontend/TD-03 |
| Abrir um vídeo não listado pelo link | VideoPlayer | /v/[publicId] | leitura no servidor `GET /watch/{publicId}` | phase-05-video-watch-page-frontend/TD-04 |

---

## Dependency Map

```
SI-05.0.1 (root)
├── SI-05.0.2 — usa os tipos das sugestões
├── SI-05.0.3
├── SI-05.0.4
├── SI-05.1 — leitura no servidor
├── SI-05.2 — rota de visualização
└── SI-05.3 — rota de download
SI-05.4.0 (root, independente) — drift audit
└── SI-05.4a — depends on SI-05.4.0 + SI-05.0.2, SI-05.0.3, SI-05.0.4
    └── SI-05.4b — depends on SI-05.4a + SI-05.1, SI-05.2, SI-05.3
```

---

## Deliverables

- [ ] SI-05.0.1 — Contrato da API e upstream falso
- [ ] SI-05.0.2 — Ícone de download e lista de sugestões
- [ ] SI-05.0.3 — VideoDescription
- [ ] SI-05.0.4 — VideoPlayer
- [ ] SI-05.1 — Leitura no servidor
- [ ] SI-05.2 — Rota BFF de visualização
- [ ] SI-05.3 — Rota BFF de download
- [ ] SI-05.4.0 — Drift audit
- [ ] SI-05.4a — Tela (visual shell)
- [ ] SI-05.4b — Tela (lógica & wiring)

**Per-screen deliverables:**

- [ ] Screen Página de visualização do vídeo (/v/[publicId]) is routable
- [ ] Screen Página de visualização do vídeo (/v/[publicId]) renders loading, success, and error states
- [ ] Screen Página de visualização do vídeo (/v/[publicId]) passes component tests (per testing-guide-next-frontend layers)

**Full test suites:**

- [ ] Frontend tests pass (`cd next-frontend && docker compose exec next-frontend npm test`)
- [ ] E2E tests pass (`cd next-frontend && npx playwright test`, com o servidor no container em `MSW_ENABLED=true`)
- [ ] Type check passes (`docker compose exec next-frontend npx tsc --noEmit`)
- [ ] Lint passes (`docker compose exec next-frontend npm run lint`)
- [ ] Project builds successfully (`docker compose exec next-frontend npm run build`)
