---
kind: phase
name: phase-04-video-channel-management-frontend
test_specs_aware: true
sources_mtime:
  docs/phases/phase-04-video-channel-management-frontend/context.md: "2027-01-01T20:34:31.936174-03:00"
  docs/decisions/technical-decisions-video-channel-management-frontend.md: "2027-01-01T20:33:59.876842-03:00"
  docs/inventories/screen-inventory-phase-04-video-channel-management-frontend.md: "2027-01-01T20:26:49.694038-03:00"
  docs/phases/phase-04-video-channel-management/library-refs.md: "2027-01-01T20:14:48.872601-03:00"
---

# Phase 04 — Gerenciamento de Vídeos e Canal (frontend)

## Objective

Entregar no `next-frontend` as telas de edição e publicação de vídeo, o painel de vídeos do canal, as configurações do canal, a página pública do canal e o logout, sobre o backend da fase 04 já mergeado, com o único acréscimo de `description` e `duration_seconds` na listagem do painel.

---

## Step Implementations

### SI-04.0.1 — Infra: install batch shadcn primitives

**Description:** Instalar pela CLI do shadcn os primitivos que as telas novas usam.

**Technical actions:**

1. No container, rodar `npx shadcn@latest add pagination radio-group select textarea`; conferir que `components/ui/button.tsx` não foi sobrescrito
2. Ajustar os arquivos gerados aos tokens de `app/globals.css`

**Tests:** _(empty — Infra)_

**Dependencies:** none

**Acceptance criteria:**

- `components/ui/pagination.tsx` existe
- `components/ui/radio-group.tsx` existe
- `components/ui/select.tsx` existe
- `components/ui/textarea.tsx` existe
- `npx tsc --noEmit` e `npm run lint` passam

---

### SI-04.0.2 — Tests shadcn batch

**Description:** Testes unitários dos primitivos instalados.

**Technical actions:**

1. Escrever um arquivo de teste por primitivo

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `pagination.tsx` | Unit (jsdom): variantes, a11y, data-slot, eventos | `next-frontend/components/ui/__tests__/pagination.test.tsx` |
| `radio-group.tsx` | Unit (jsdom): variantes, a11y, data-slot, eventos | `next-frontend/components/ui/__tests__/radio-group.test.tsx` |
| `select.tsx` | Unit (jsdom): variantes, a11y, data-slot, eventos | `next-frontend/components/ui/__tests__/select.test.tsx` |
| `textarea.tsx` | Unit (jsdom): variantes, a11y, data-slot, eventos | `next-frontend/components/ui/__tests__/textarea.test.tsx` |

**Dependencies:** SI-04.0.1

**Acceptance criteria:**

- Cada primitivo tem teste de variantes, atributos ARIA e eventos

---

### SI-04.0.3 — Componentes de vídeo e paginação de listas

**Description:** Componentes de apresentação: recebem dados e callbacks por props; a ligação com a API é feita nos SIs de tela.

**Technical actions:**

1. Criar `next-frontend/components/videos/video-form.tsx` conforme o UI Contract
2. Criar `next-frontend/components/videos/thumbnail-field.tsx` conforme o UI Contract
3. Criar `next-frontend/components/videos/channel-video-row.tsx` conforme o UI Contract
4. Criar `next-frontend/components/videos/video-card.tsx` conforme o UI Contract
5. Criar `next-frontend/components/layout/account-menu.tsx` conforme o UI Contract

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `video-form.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/videos/__tests__/video-form.test.tsx` |
| `thumbnail-field.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/videos/__tests__/thumbnail-field.test.tsx` |
| `channel-video-row.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/videos/__tests__/channel-video-row.test.tsx` |
| `video-card.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/videos/__tests__/video-card.test.tsx` |
| `account-menu.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/layout/__tests__/account-menu.test.tsx` |

**Dependencies:** SI-04.0.1

**Acceptance criteria:**

- Cada componente existe no caminho declarado e mostra os dados e estados do seu UI Contract
- Nenhum deles chama a API

---

### SI-04.0.4 — Componentes de canal

**Description:** Componentes de apresentação: recebem dados e callbacks por props; a ligação com a API é feita nos SIs de tela.

**Technical actions:**

1. Criar `next-frontend/components/channel/channel-header.tsx` conforme o UI Contract
2. Criar `next-frontend/components/channel/channel-form.tsx` conforme o UI Contract

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `channel-header.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/channel/__tests__/channel-header.test.tsx` |
| `channel-form.tsx` | Unit (jsdom): renderização e props | `next-frontend/components/channel/__tests__/channel-form.test.tsx` |

**Dependencies:** SI-04.0.1

**Acceptance criteria:**

- Cada componente existe no caminho declarado e mostra os dados e estados do seu UI Contract
- Nenhum deles chama a API

---

### SI-04.1 — Descrição e duração na listagem do painel (backend)

**Description:** Acrescentar `description` e `duration_seconds` aos itens de `GET /channels/me/videos`.

**Technical actions:**

1. Adicionar os dois campos a `ChannelVideoDto` em `nestjs-project/src/videos/dto/channel-video-response.dto.ts` (per `video-channel-management-frontend/TD-06`)
2. Preencher os campos em `toDashboardItem` de `nestjs-project/src/videos/channel-videos.service.ts`
3. Regenerar `nestjs-project/openapi.json` com `npm run openapi:export` e conferir que os campos saem como anuláveis

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `ChannelVideosService` | Integration: os campos vêm do banco, inclusive nulos | `nestjs-project/src/videos/channel-videos.service.integration-spec.ts` |
| `GET /channels/me/videos` | E2E: cada item traz `description` e `duration_seconds` | `nestjs-project/test/channel-videos-dashboard.e2e-spec.ts` |

**Dependencies:** none

**Acceptance criteria:**

- `GET /channels/me/videos` retorna `200` e cada item tem `description` (string ou null) e `duration_seconds` (number ou null)
- Os demais campos e a ordenação não mudam
- `openapi.json` descreve os dois campos

---

### SI-04.2 — Infra: sincronizar o contrato e os mocks

**Description:** Levar o contrato da fase 04 ao frontend e criar os handlers MSW usados por todos os testes.

**Technical actions:**

1. Rodar `scripts/sync-openapi.sh` e, no container, `npm run openapi:types`
2. Acrescentar a `next-frontend/lib/api/contracts.ts` os aliases de categorias, edição, publicação, thumbnail, canal e listagens
3. Criar `next-frontend/mocks/handlers/channels.ts` e `categories.ts`, e ampliar `videos.ts`, com fixtures tipadas por `paths`
4. Implementar os gatilhos reservados descritos no `Setup:` de cada spec dos SIs 04.10b a 04.14b (prefixos de vídeo, nicknames, `empty@example.com` no login)
5. Registrar os novos handlers em `next-frontend/mocks/handlers/index.ts`

**Tests:** _(empty — Infra; os handlers são exercitados pelos testes dos SIs seguintes)_

**Dependencies:** SI-04.1

**Acceptance criteria:**

- `types.gen.ts` contém os endpoints da fase 04, com `description` e `duration_seconds` na listagem do painel
- `npx tsc --noEmit` passa
- Os testes que já existiam continuam passando

---

### SI-04.3 — Rotas BFF de categorias, edição, publicação e thumbnail

**Description:** Expor ao browser as chamadas do formulário de vídeo (`### API Contracts` → BFF tier).

**Technical actions:**

1. Criar `next-frontend/app/api/categories/route.ts` (GET, sem token)
2. Adicionar `PATCH` a `next-frontend/app/api/videos/[publicId]/route.ts` com `forwardAsUser`
3. Criar `next-frontend/app/api/videos/[publicId]/publication/route.ts` (PUT, DELETE)
4. Criar `next-frontend/app/api/videos/[publicId]/thumbnail/route.ts` (PUT): ler o `formData()` antes de chamar o upstream e repassar como multipart

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `categories` route | Integration (MSW): repasse | `next-frontend/app/api/categories/__tests__/route.integration.test.ts` |
| `videos/[publicId]` route | Integration (MSW): PATCH e erros repassados | `next-frontend/app/api/videos/[publicId]/__tests__/route.integration.test.ts` |
| `publication` route | Integration (MSW): PUT, DELETE, 409 | `next-frontend/app/api/videos/[publicId]/publication/__tests__/route.integration.test.ts` |
| `thumbnail` route | Integration (MSW): multipart, 413, repetição após renovação no 401 | `next-frontend/app/api/videos/[publicId]/thumbnail/__tests__/route.integration.test.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `GET /api/categories` retorna `200` com `[{ id, name }]`
- `PATCH /api/videos/[publicId]` sem sessão retorna `401` com `error: "UNAUTHORIZED"`
- `PUT /api/videos/[publicId]/publication` repassa `409 VIDEO_NOT_PUBLISHABLE`
- `PUT /api/videos/[publicId]/thumbnail` envia o arquivo ao upstream no campo `file` e repassa `413 THUMBNAIL_TOO_LARGE`
- Depois de um `401` do upstream, a renovação repete a chamada com o mesmo corpo

---

### SI-04.4 — Loading data on signed-in screens (Setup)

**Description:** Criar o hook de carregamento das telas logadas e os blocos de carregando e erro.

**Frontend Runtime spec:** see `## Technical Specifications` → `### Frontend Runtime` → `#### video-channel-management-frontend/TD-01 — Loading data on signed-in screens`

**Technical actions:**

1. Criar `next-frontend/hooks/use-api-resource.ts`: carregando, erro, pronto e `reload()`; `401` leva a `/login?returnTo=` da página atual (per `video-channel-management-frontend/TD-01`)
2. Criar `next-frontend/components/layout/load-error.tsx` (mensagem e "Try again")
3. Usar esqueletos com a forma do conteúdo em cada tela, a partir de um bloco `Skeleton` simples em `components/layout/skeleton.tsx`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `use-api-resource` | Unit (jsdom): carregando, erro, recarga, 401 | `next-frontend/hooks/__tests__/use-api-resource.test.tsx` |

**Dependencies:** none

**Acceptance criteria:**

- O hook só chama caminhos `/api/**`
- Um `401` leva ao login com o `returnTo` da página atual
- "Try again" refaz a chamada

---

### SI-04.5 — Proteção por segmento e casca para visitante

**Description:** Fazer o retorno do login seguir a página e permitir o cabeçalho sem sessão.

**Technical actions:**

1. Criar `next-frontend/lib/auth/require-session.ts`: redireciona para `/login?returnTo=<caminho>` quando não há sessão
2. Em `next-frontend/app/(app)/layout.tsx`, deixar de redirecionar; cada segmento (`upload`, `my-videos`, `settings/channel`, `videos/[publicId]/edit`) ganha um `layout.tsx` que chama o guard com o próprio caminho (per `phase-03-video-upload-frontend/TD-05`)
3. Em `next-frontend/components/layout/top-nav.tsx`, tornar `email` opcional: sem sessão, mostrar o botão "Sign in" no lugar do "+" e do avatar

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `require-session` | Unit: com e sem sessão, caminho no `returnTo` | `next-frontend/lib/auth/__tests__/require-session.test.ts` |
| `top-nav.tsx` | Unit (jsdom): variantes logada e anônima | `next-frontend/components/layout/__tests__/top-nav.test.tsx` |

**Dependencies:** none

**Acceptance criteria:**

- Acessar `/my-videos` sem sessão leva a `/login?returnTo=/my-videos`
- Acessar `/upload` sem sessão continua levando a `/login?returnTo=/upload`
- Depois do login, o usuário volta à página que pediu

---

### SI-04.6 — Rota BFF da listagem do painel

**Description:** Expor a listagem paginada dos vídeos do próprio canal.

**Technical actions:**

1. Criar `next-frontend/app/api/channels/me/videos/route.ts` (GET) com `forwardAsUser`, repassando `page` e `limit`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `channels/me/videos` route | Integration (MSW): repasse da query, 401, renovação | `next-frontend/app/api/channels/me/videos/__tests__/route.integration.test.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `GET /api/channels/me/videos?page=2` repassa `page=2` e retorna `{ items, page, limit, total }`
- Sem sessão retorna `401` com `error: "UNAUTHORIZED"`

---

### SI-04.7 — Rota BFF do canal do usuário

**Description:** Expor a leitura e a edição do próprio canal.

**Technical actions:**

1. Criar `next-frontend/app/api/channels/me/route.ts` (GET, PATCH) com `forwardAsUser`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `channels/me` route | Integration (MSW): GET, PATCH, 409, 400 | `next-frontend/app/api/channels/me/__tests__/route.integration.test.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `GET /api/channels/me` retorna `200` com `{ name, nickname, description }`
- `PATCH /api/channels/me` repassa `409 NICKNAME_ALREADY_EXISTS`

---

### SI-04.8 — Menu da conta, logout e navegação

**Description:** Ligar o menu da conta em todas as telas logadas.

**Technical actions:**

1. Em `next-frontend/components/layout/top-nav.tsx`, o avatar abre `account-menu.tsx`
2. No menu, carregar `GET /api/channels/me` com `use-api-resource`; o nome abre `/c/<nickname>` e "Edit Channel" vai para `/settings/channel`
3. "Sign Out" chama `POST /api/auth/logout`, navega para `/login` e atualiza o roteador
4. Em `next-frontend/components/layout/side-nav.tsx`, ligar "Your videos" a `/my-videos`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `account-menu.tsx` | Unit (jsdom): dados do canal, links, logout, Esc | `next-frontend/components/layout/__tests__/account-menu.test.tsx` |

**Dependencies:** SI-04.0.3, SI-04.4, SI-04.5, SI-04.7

**Acceptance criteria:**

- O menu mostra o nome e o `@nickname` do canal
- "Sign Out" chama `POST /api/auth/logout` e, depois, uma página protegida leva ao login
- O menu prende o foco e fecha com Esc

---

### SI-04.9 — Leitura pública do canal no servidor

**Description:** Ler o canal e seus vídeos públicos sem token, só no servidor.

**Technical actions:**

1. Criar `next-frontend/lib/channels/public.ts` com `import "server-only"`, usando `upstream` sem cabeçalho de autorização (per `video-channel-management-frontend/TD-02`)
2. Devolver canal inexistente como resultado distinto de falha; não usar cache entre requisições
3. Em `next-frontend/lib/video/format.ts`, criar a formatação de tempo desde a publicação (reutilizada pelo painel)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `lib/channels/public.ts` | Integration (MSW): dados, 404, falha, sem `Authorization` | `next-frontend/lib/channels/__tests__/public.integration.test.ts` |
| `lib/video/format.ts` | Unit: tempo relativo | `next-frontend/lib/video/__tests__/format.test.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- As duas leituras não enviam `Authorization`
- Nickname sem canal é distinguível de falha do upstream
- Nenhum componente de cliente consegue importar o módulo

---

### SI-04.10.0 — Drift audit: Tela de envio com o formulário

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio com o formulário`

**Technical actions:**

1. **Drift audit** — ler o frame no Figma pelo Chrome (preferência do usuário; sem o MCP do Figma) e comparar com o disco cada componente reutilizado: `upload-info-row.tsx`, `video-preview-card.tsx`, `video-form.tsx`, `thumbnail-field.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `radio-group.tsx`, `button.tsx`. Componentes conectados (sem endpoints): VideoForm, CategorySelect, ThumbnailPreview, Publish/Unpublish. Alvos só para leitura: `next-frontend/app/(app)/upload/page.tsx`. Classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e gravar a seção `## Screen: tela-de-envio-com-o-formulario — audited at SI-04.10.0 (data)` em `frontend-drift-report.md`, conforme `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. Nenhuma edição de código.

**Dependencies:** SI-04.0.3

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- A seção da tela existe no relatório, com uma linha e uma Decision por componente reutilizado
- Toda `exception` tem justificativa de uma linha
- `git diff --name-only HEAD -- next-frontend` não mostra mudança feita por este SI

---

### SI-04.10a — Tela de envio com o formulário (visual shell)

**Route:** /upload
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio com o formulário`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: tela-de-envio-com-o-formulario`

**Technical actions:**

1. **Apply drift decisions** — aplicar mecanicamente as decisões da seção desta tela no relatório.
2. **Visual shell** — montar `next-frontend/app/(app)/upload/page.tsx` com os componentes reutilizados, conferindo o frame pelo Chrome e respeitando as diferenças aprovadas; sem chamadas à API.

**Dependencies:** SI-04.10.0 + SI-04.0.3

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- A rota existe, compila e passa no lint
- A aparência confere com o frame, dentro das diferenças aprovadas
- A casca não importa nada além dos componentes reutilizados

---

### SI-04.10b — Tela de envio com o formulário (lógica & wiring)

**Test Specs:** see `next-frontend/specs/tela-de-envio-com-o-formulario.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de envio com o formulário`

**Technical actions:**

1. Criar `next-frontend/components/videos/video-editor.tsx`: carrega vídeo e categorias (`use-api-resource`) e liga o formulário (react-hook-form + Zod com as Validation Rules), sem perder o digitado quando o status é consultado de novo (per `video-channel-management-frontend/TD-04`)
2. Salvar envia `PATCH`; "Publish" salva o pendente e chama `PUT .../publication`; "Unpublish" chama `DELETE`; escolher imagem envia o `PUT .../thumbnail` na hora (per `video-channel-management-frontend/TD-05`)
3. Aplicar estados e mapeamento de erros do UI Contract, a linha de checagem e os nomes de categoria em inglês (`lib/video/categories.ts`)
4. Em `next-frontend/components/upload/upload-screen.tsx`, mostrar o editor ao lado do progresso assim que houver `publicId`

**Dependencies:** SI-04.10a, SI-04.3, SI-04.4, SI-04.5, SI-04.0.4

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `video-editor.tsx` | Unit (jsdom): salvar, publicar, despublicar, thumbnail, cada erro da tabela, validação | `next-frontend/components/videos/__tests__/video-editor.test.tsx` |
| `lib/video/categories.ts` | Unit: mapeamento e nome desconhecido | `next-frontend/lib/video/__tests__/categories.test.ts` |
| `upload-screen.tsx` | Unit (jsdom): editor aparece com `publicId` e o progresso continua | `next-frontend/components/upload/__tests__/upload-screen.test.tsx` |

**Acceptance criteria:**

- Salvar manda título, descrição, categoria e visibilidade e mostra "Changes saved"
- "Publish" fica desabilitado, com o motivo, enquanto o vídeo processa, falhou ou está sem título ou categoria
- Publicar e despublicar trocam o botão e mostram o aviso correspondente
- Thumbnail inválida mostra a mensagem abaixo da miniatura e mantém a atual
- O envio em andamento não é interrompido ao usar o formulário

---

### SI-04.11.0 — Drift audit: Tela de edição e publicação do vídeo

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2790
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de edição e publicação do vídeo`

**Technical actions:**

1. **Drift audit** — ler o frame no Figma pelo Chrome (preferência do usuário; sem o MCP do Figma) e comparar com o disco cada componente reutilizado: `video-form.tsx`, `video-preview-card.tsx`. Componentes conectados (sem endpoints): VideoForm, VideoPreviewCard. Alvos só para leitura: `next-frontend/app/(app)/videos/[publicId]/edit/page.tsx`. Classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e gravar a seção `## Screen: tela-de-edicao-e-publicacao-do-video — audited at SI-04.11.0 (data)` em `frontend-drift-report.md`, conforme `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. Nenhuma edição de código.

**Dependencies:** SI-04.0.3

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- A seção da tela existe no relatório, com uma linha e uma Decision por componente reutilizado
- Toda `exception` tem justificativa de uma linha
- `git diff --name-only HEAD -- next-frontend` não mostra mudança feita por este SI

---

### SI-04.11a — Tela de edição e publicação do vídeo (visual shell)

**Route:** /videos/[publicId]/edit
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2790
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de edição e publicação do vídeo`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: tela-de-edicao-e-publicacao-do-video`

**Technical actions:**

1. **Apply drift decisions** — aplicar mecanicamente as decisões da seção desta tela no relatório.
2. **Visual shell** — montar `next-frontend/app/(app)/videos/[publicId]/edit/page.tsx` com os componentes reutilizados, conferindo o frame pelo Chrome e respeitando as diferenças aprovadas; sem chamadas à API.

**Dependencies:** SI-04.11.0 + SI-04.0.3

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- A rota existe, compila e passa no lint
- A aparência confere com o frame, dentro das diferenças aprovadas
- A casca não importa nada além dos componentes reutilizados

---

### SI-04.11b — Tela de edição e publicação do vídeo (lógica & wiring)

**Test Specs:** see `next-frontend/specs/tela-de-edicao-e-publicacao-do-video.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Tela de edição e publicação do vídeo`

**Technical actions:**

1. Ligar a página ao `video-editor.tsx` com o `publicId` da rota
2. Em `next-frontend/components/videos/video-preview-card.tsx`, tornar `fileName` opcional e alimentar o cartão com link, prévia, duração e qualidade
3. Mostrar esqueleto, erro com "Try again" e "Video not found" com link para "Your videos"

**Dependencies:** SI-04.11a, SI-04.10b

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `video-preview-card.tsx` | Unit (jsdom): com e sem `fileName` | `next-frontend/components/videos/__tests__/video-preview-card.test.tsx` |

**Acceptance criteria:**

- O formulário abre com os dados atuais do vídeo
- Vídeo inexistente ou de outro canal mostra "Video not found"
- O cartão lateral não mostra "Filename"

---

### SI-04.12.0 — Drift audit: Painel de vídeos do canal

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-1824
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Painel de vídeos do canal`

**Technical actions:**

1. **Drift audit** — ler o frame no Figma pelo Chrome (preferência do usuário; sem o MCP do Figma) e comparar com o disco cada componente reutilizado: `top-nav.tsx`, `side-nav.tsx`, `button.tsx`, `channel-video-row.tsx`, `pagination.tsx`, `account-menu.tsx`. Componentes conectados (sem endpoints): VideoRow, VideoCount, AccountMenu. Alvos só para leitura: `next-frontend/app/(app)/my-videos/page.tsx`. Classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e gravar a seção `## Screen: painel-de-videos-do-canal — audited at SI-04.12.0 (data)` em `frontend-drift-report.md`, conforme `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. Nenhuma edição de código.

**Dependencies:** SI-04.0.3

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- A seção da tela existe no relatório, com uma linha e uma Decision por componente reutilizado
- Toda `exception` tem justificativa de uma linha
- `git diff --name-only HEAD -- next-frontend` não mostra mudança feita por este SI

---

### SI-04.12a — Painel de vídeos do canal (visual shell)

**Route:** /my-videos
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-1824
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Painel de vídeos do canal`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: painel-de-videos-do-canal`

**Technical actions:**

1. **Apply drift decisions** — aplicar mecanicamente as decisões da seção desta tela no relatório.
2. **Visual shell** — montar `next-frontend/app/(app)/my-videos/page.tsx` com os componentes reutilizados, conferindo o frame pelo Chrome e respeitando as diferenças aprovadas; sem chamadas à API.

**Dependencies:** SI-04.12.0 + SI-04.0.3

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- A rota existe, compila e passa no lint
- A aparência confere com o frame, dentro das diferenças aprovadas
- A casca não importa nada além dos componentes reutilizados

---

### SI-04.12b — Painel de vídeos do canal (lógica & wiring)

**Test Specs:** see `next-frontend/specs/painel-de-videos-do-canal.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Painel de vídeos do canal`

**Technical actions:**

1. Criar `next-frontend/components/videos/channel-video-list.tsx`: carrega `GET /api/channels/me/videos?page=` e mostra total, linhas e paginação
2. Preencher a linha com miniatura (ou bloco cinza), duração, descrição, métricas, tempo desde a publicação, visibilidade e status
3. Miniatura e título abrem `/videos/<public_id>/edit`
4. Mostrar esqueletos, "No videos yet" com "Upload video" e erro com "Try again"

**Dependencies:** SI-04.12a, SI-04.4, SI-04.5, SI-04.6, SI-04.8, SI-04.9

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `channel-video-list.tsx` | Unit (jsdom): lista, vazio, erro, paginação, links | `next-frontend/components/videos/__tests__/channel-video-list.test.tsx` |

**Acceptance criteria:**

- A lista mostra os vídeos em qualquer status, do mais novo para o mais antigo
- Trocar de página pede a página correspondente
- Canal sem vídeos mostra "No videos yet"
- Clicar na miniatura ou no título abre a edição

---

### SI-04.13.0 — Drift audit: Página pública do canal

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=155-1926
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página pública do canal`

**Technical actions:**

1. **Drift audit** — ler o frame no Figma pelo Chrome (preferência do usuário; sem o MCP do Figma) e comparar com o disco cada componente reutilizado: `channel-header.tsx`, `video-card.tsx`, `pagination.tsx`, `button.tsx`, `top-nav.tsx`. Componentes conectados (sem endpoints): ChannelHeader, VideoGrid. Alvos só para leitura: `next-frontend/app/c/[nickname]/page.tsx`. Classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e gravar a seção `## Screen: pagina-publica-do-canal — audited at SI-04.13.0 (data)` em `frontend-drift-report.md`, conforme `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. Nenhuma edição de código.

**Dependencies:** SI-04.0.3, SI-04.0.4

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- A seção da tela existe no relatório, com uma linha e uma Decision por componente reutilizado
- Toda `exception` tem justificativa de uma linha
- `git diff --name-only HEAD -- next-frontend` não mostra mudança feita por este SI

---

### SI-04.13a — Página pública do canal (visual shell)

**Route:** /c/[nickname]
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=155-1926
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página pública do canal`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: pagina-publica-do-canal`

**Technical actions:**

1. **Apply drift decisions** — aplicar mecanicamente as decisões da seção desta tela no relatório.
2. **Visual shell** — montar `next-frontend/app/c/[nickname]/page.tsx` com os componentes reutilizados, conferindo o frame pelo Chrome e respeitando as diferenças aprovadas; sem chamadas à API.

**Dependencies:** SI-04.13.0 + SI-04.0.3, SI-04.0.4

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- A rota existe, compila e passa no lint
- A aparência confere com o frame, dentro das diferenças aprovadas
- A casca não importa nada além dos componentes reutilizados

---

### SI-04.13b — Página pública do canal (lógica & wiring)

**Test Specs:** see `next-frontend/specs/pagina-publica-do-canal.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Página pública do canal`

**Technical actions:**

1. Página Server Component sem guard, com a casca que aceita visitante (per `video-channel-management-frontend/TD-03`)
2. Ler canal e vídeos com `lib/channels/public.ts`, usando `?page=` (per `video-channel-management-frontend/TD-02`)
3. Canal inexistente chama `notFound()` e `not-found.tsx` mostra "Channel not found"; `error.tsx` mostra "Try again"
4. Mostrar "This channel has no videos yet" e a paginação por URL; cada cartão aponta para `/v/<public_id>`

**Dependencies:** SI-04.13a, SI-04.5, SI-04.8, SI-04.9

**Tests:** _(empty — página async, coberta só por E2E; componentes testados em SI-04.0.3/0.4 e o módulo em SI-04.9)_

**Acceptance criteria:**

- `/c/<nickname>` abre sem sessão e traz nome, `@nickname`, total e descrição no primeiro HTML
- Nickname sem canal responde 404 "Channel not found"
- Só vídeos publicados e públicos aparecem
- Visitante vê "Sign in"; usuário logado vê "+" e o avatar

---

### SI-04.14.0 — Drift audit: Configurações do canal

**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1367
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Configurações do canal`

**Technical actions:**

1. **Drift audit** — ler o frame no Figma pelo Chrome (preferência do usuário; sem o MCP do Figma) e comparar com o disco cada componente reutilizado: `card.tsx`, `channel-form.tsx`, `input.tsx`, `textarea.tsx`, `button.tsx`. Componentes conectados (sem endpoints): ChannelForm, ChannelSummaryCard. Alvos só para leitura: `next-frontend/app/(app)/settings/channel/page.tsx`. Classificar cada um (`alinhado` / `drift menor` / `drift relevante` / `componente ausente`) e gravar a seção `## Screen: configuracoes-do-canal — audited at SI-04.14.0 (data)` em `frontend-drift-report.md`, conforme `.claude/skills/plan-build/references/frontend-drift-report-schema.md`. Nenhuma edição de código.

**Dependencies:** SI-04.0.4

**Tests:** _(empty — audit-only; the report is the deliverable)_

**Acceptance criteria:**

- A seção da tela existe no relatório, com uma linha e uma Decision por componente reutilizado
- Toda `exception` tem justificativa de uma linha
- `git diff --name-only HEAD -- next-frontend` não mostra mudança feita por este SI

---

### SI-04.14a — Configurações do canal (visual shell)

**Route:** /settings/channel
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1367
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Configurações do canal`
**Drift Report:** see `frontend-drift-report.md` → `## Screen: configuracoes-do-canal`

**Technical actions:**

1. **Apply drift decisions** — aplicar mecanicamente as decisões da seção desta tela no relatório.
2. **Visual shell** — montar `next-frontend/app/(app)/settings/channel/page.tsx` com os componentes reutilizados, conferindo o frame pelo Chrome e respeitando as diferenças aprovadas; sem chamadas à API.

**Dependencies:** SI-04.14.0 + SI-04.0.4

**Tests:** _(empty — shell smoke-gated by build AC; Unit tests live in SI-Xb; E2E in /plan-test-specs spec)_

**Acceptance criteria:**

- A rota existe, compila e passa no lint
- A aparência confere com o frame, dentro das diferenças aprovadas
- A casca não importa nada além dos componentes reutilizados

---

### SI-04.14b — Configurações do canal (lógica & wiring)

**Test Specs:** see `next-frontend/specs/configuracoes-do-canal.plan.md`
**UI Contract:** see `## Technical Specifications` → `### UI Contracts` → `#### Screen: Configurações do canal`

**Technical actions:**

1. Criar `next-frontend/components/channel/channel-settings.tsx`: carrega o canal e o `total` de vídeos e preenche resumo e formulário
2. Validar com react-hook-form + Zod conforme as Validation Rules; "Cancel" descarta as alterações
3. Salvar com `PATCH /api/channels/me`, mapear `409` e `400` para o campo e mostrar "Saving..." e "Changes saved"
4. Avisar que trocar o nickname quebra links antigos e atualizar resumo e menu da conta depois de salvar

**Dependencies:** SI-04.14a, SI-04.4, SI-04.5, SI-04.6, SI-04.7, SI-04.8

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `channel-settings.tsx` | Unit (jsdom): carregar, salvar, 409, validação, cancelar | `next-frontend/components/channel/__tests__/channel-settings.test.tsx` |

**Acceptance criteria:**

- O formulário abre com os dados atuais do canal
- Nickname em uso mostra "This handle is already taken" abaixo do campo
- Formato inválido ou `me` é barrado antes do envio
- Falha ao salvar mantém o que foi digitado

---

## Technical Specifications

### API Contracts

#### GET /channels/me/videos (SI-04.1) — backend, mudança aditiva

Cada item ganha dois campos; o restante do contrato não muda *(per video-channel-management-frontend/TD-06)*.

**Response 200:** página `{ items, page, limit, total }`; cada item passa a ter também:
- description: string ou null
- duration_seconds: number ou null

---

> _BFF tier — contrato exposto ao frontend. O browser chama a rota de `/api/**`; a rota faz o proxy ao NestJS. Fonte dos contratos: `nestjs-project/openapi.json` → `next-frontend/openapi.json` → `lib/api/types.gen.ts` → `lib/api/contracts.ts`. Rotas autenticadas usam `forwardAsUser`, que repassa status e corpo._

**Comum às rotas autenticadas:** 401 `UNAUTHORIZED` ("Not signed in" ou "Session expired", depois de uma tentativa de renovação) *(per phase-02-auth-frontend/TD-03)*.

#### GET /api/categories (SI-04.3)

**forwards-to:** `GET /categories` *(derived: project contract source)*

**Response 200 (FE-facing):** `[{ id, name }]` — pass-through *(derived: project contract source)*

---

#### GET /api/videos/[publicId] (já existe, SI-04.3)

**forwards-to:** `GET /videos/{publicId}` *(derived: project contract source)*

**Response 200 (FE-facing):** `{ public_id, title, description, category, visibility, status, failure_reason, published_at, duration_seconds, width, height, video_codec, audio_codec, thumbnail_url, created_at }` — pass-through *(derived: project contract source)*

**Error responses (FE-facing):**
- 404 VIDEO_NOT_FOUND: pass-through *(derived: project contract source)*

---

#### PATCH /api/videos/[publicId] (SI-04.3)

**forwards-to:** `PATCH /videos/{publicId}` *(derived: project contract source)*

**Request headers:**
- Content-Type: application/json *(derived: project contract source)*

**Request body:** `UpdateVideoDto` *(derived: project contract source — campos na fonte, não reescritos aqui)*

**Response 200 (FE-facing):** o mesmo vídeo do GET — pass-through *(derived: project contract source)*

**Error responses (FE-facing):**
- 400 VALIDATION_ERROR: pass-through *(derived: project contract source)*
- 400 CATEGORY_NOT_FOUND: pass-through *(derived: project contract source)*
- 404 VIDEO_NOT_FOUND: pass-through *(derived: project contract source)*
- 409 VIDEO_NOT_PUBLISHABLE: pass-through *(derived: project contract source)*

---

#### PUT, DELETE /api/videos/[publicId]/publication (SI-04.3)

**forwards-to:** `PUT, DELETE /videos/{publicId}/publication` *(derived: project contract source)*

**Response 200 (FE-facing):** o vídeo atualizado — pass-through *(derived: project contract source)*

**Error responses (FE-facing):**
- 404 VIDEO_NOT_FOUND: pass-through *(derived: project contract source)*
- 409 VIDEO_NOT_PUBLISHABLE (só PUT): pass-through *(derived: project contract source)*

---

#### PUT /api/videos/[publicId]/thumbnail (SI-04.3)

**forwards-to:** `PUT /videos/{publicId}/thumbnail` *(derived: project contract source)*

**Request body:** `multipart/form-data`, campo `file` *(derived: project contract source)*. A rota lê o `formData()` inteiro antes de chamar o upstream, para que a repetição depois da renovação tenha o mesmo corpo *(per phase-02-auth-frontend/TD-03)*.

**Response 200 (FE-facing):** o vídeo atualizado — pass-through *(derived: project contract source)*

**Error responses (FE-facing):**
- 400 VALIDATION_ERROR: pass-through *(derived: project contract source)*
- 404 VIDEO_NOT_FOUND: pass-through *(derived: project contract source)*
- 413 THUMBNAIL_TOO_LARGE: pass-through *(derived: project contract source)*

---

#### GET /api/channels/me/videos (SI-04.6)

**forwards-to:** `GET /channels/me/videos` *(derived: project contract source)*

**Request query parameters:** `page`, `limit` — repassados *(derived: project contract source)*

**Response 200 (FE-facing):** `{ items, page, limit, total }`; itens `{ public_id, title, thumbnail_url, status, visibility, published_at, created_at, views_count, likes_count, comments_count }` *(derived: project contract source)*, mais `description` e `duration_seconds` *(per video-channel-management-frontend/TD-06)*

**Error responses (FE-facing):**
- 400 VALIDATION_ERROR: pass-through *(derived: project contract source)*

---

#### GET, PATCH /api/channels/me (SI-04.7)

**forwards-to:** `GET, PATCH /channels/me` *(derived: project contract source)*

**Request body:** `UpdateChannelDto` (só PATCH) *(derived: project contract source)*

**Response 200 (FE-facing):** `{ name, nickname, description }` — pass-through *(derived: project contract source)*

**Error responses (FE-facing):**
- 400 VALIDATION_ERROR (só PATCH): pass-through *(derived: project contract source)*
- 404 CHANNEL_NOT_FOUND: pass-through *(derived: project contract source)*
- 409 NICKNAME_ALREADY_EXISTS (só PATCH): pass-through *(derived: project contract source)*

---

#### POST /api/auth/logout (já existe, SI-04.8)

**forwards-to:** `POST /auth/logout` *(derived: project contract source)*

**Response 204 (FE-facing):** sem corpo, mesmo se o upstream falhar *(derived: project contract source)*

**Set-Cookie / session side-effect:** destrói a sessão `iron-session` *(per phase-02-auth-frontend/TD-02)*

---

#### Leitura pública no servidor (SI-04.9) — sem rota BFF

A página `/c/[nickname]` chama o NestJS por um módulo `server-only`, sem token *(per video-channel-management-frontend/TD-02)*.

**forwards-to:** `GET /channels/{nickname}` e `GET /channels/{nickname}/videos` *(derived: project contract source)*

**Request query parameters:** `page`, `limit` *(derived: project contract source)*

**Response 200:** canal `{ name, nickname, description }`; vídeos `{ items, page, limit, total }`, itens `{ public_id, title, thumbnail_url, duration_seconds, published_at }` *(derived: project contract source)*

**Error responses:**
- 404 CHANNEL_NOT_FOUND: a página chama `notFound()` *(per video-channel-management-frontend/TD-02)*

#### Validation Rules

- `title`: 1 a 255 caracteres, não vazio
- `description` (vídeo): até 5000 caracteres, ou null
- `category_id`: id de uma categoria, ou null
- `visibility`: `public` | `unlisted`
- `file` (thumbnail): JPEG, PNG ou WebP, até 2 MB
- `name`: 1 a 50 caracteres, não vazio
- `nickname`: `^[a-z0-9_]{1,50}$`, diferente de `me`
- `description` (canal): até 1000 caracteres, ou null
- `page`: inteiro ≥ 1 (default 1); `limit`: 1 a 50 (default 20)

### Authorization Matrix

Autorização conferida pelo NestJS; o BFF exige sessão nas rotas não públicas e as páginas redirecionam só para navegação *(per phase-03-video-upload-frontend/TD-05)*.

| Endpoint | Anonymous | Authenticated | Owner |
|----------|-----------|---------------|-------|
| GET /api/categories | ✓ | ✓ | ✓ |
| GET, PATCH /api/videos/[publicId] | ✗ | ✗ | ✓ |
| PUT, DELETE /api/videos/[publicId]/publication | ✗ | ✗ | ✓ |
| PUT /api/videos/[publicId]/thumbnail | ✗ | ✗ | ✓ |
| GET /api/channels/me/videos | ✗ | ✓ (o próprio) | ✓ |
| GET, PATCH /api/channels/me | ✗ | ✓ (o próprio) | ✓ |
| POST /api/auth/logout | ✓ | ✓ | ✓ |
| Página `/c/[nickname]` | ✓ | ✓ | ✓ |

Vídeo de outro canal responde 404 `VIDEO_NOT_FOUND`.

### Error Catalog

Formato `{ statusCode, error, message }` *(per phase-02-auth/TD-07)*. Nenhum código novo nesta fase.

| errorCode | HTTP | Trigger |
|-----------|------|---------|
| UNAUTHORIZED | 401 | Sem sessão, ou sessão que não pôde ser renovada |
| VALIDATION_ERROR | 400 | Campo inválido, arquivo ausente ou tipo de imagem não aceito |
| CATEGORY_NOT_FOUND | 400 | `category_id` inexistente |
| VIDEO_NOT_FOUND | 404 | Vídeo inexistente ou de outro canal |
| VIDEO_NOT_PUBLISHABLE | 409 | Publicar sem processamento concluído, título ou categoria; tirar a categoria de um publicado |
| THUMBNAIL_TOO_LARGE | 413 | Thumbnail acima de 2 MB |
| CHANNEL_NOT_FOUND | 404 | Nickname sem canal, ou usuário sem canal |
| NICKNAME_ALREADY_EXISTS | 409 | Nickname em uso por outro canal |

### UI Contracts

#### Regras comuns (diferenças aprovadas em relação ao desenho, 2027-01-01)

- Fica fora o que a API não tem: banner, avatar, inscritos e "Subscribe", filtros, busca, ordenação, visualizações na página pública e "Last updated".
- Telas logadas: carregando → esqueletos com a forma do conteúdo; falha ao carregar → mensagem no lugar do conteúdo e botão "Try again"; sessão expirada → `/login` com `returnTo` e volta para a mesma página.
- O `returnTo` segue a página: o layout `(app)` hoje fixa `/upload`. Cada segmento protegido passa o próprio caminho ao guard do seu layout.
- A sessão guarda `channelSlug: ""`; o nickname vem de `GET /api/channels/me`.
- Menu da conta (frame `150:1267`), em todas as telas logadas: painel "Account" com fechar, inicial, nome e `@nickname`; o nome do canal abre `/c/<nickname>`; "Edit Channel" vai para `/settings/channel`; "Sign Out" usa a rota de logout. Prende o foco e fecha com Esc.

#### Screen: Tela de envio com o formulário

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2110`)
**Purpose:** "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada"

**Auth requirement:** Authenticated+Owner _(source: §Authorization Matrix — PATCH /api/videos/[publicId])_

**Rendering strategy:** Client Component dentro do layout protegido _(source: video-channel-management-frontend/TD-01)_

**Reused DS components:**
- `components/videos/upload-info-row.tsx` — UploadInfoRow — Da fase 03, sem mudança
- `components/videos/video-preview-card.tsx` — VideoPreviewCard — Da fase 03; lateral do formulário
- `components/ui/input.tsx` — TitleField — Rótulo com `components/ui/label.tsx`
- `components/ui/button.tsx` — "Change Thumbnail", "Cancel"/"Discard changes", "Save Changes", "Publish"/"Unpublish"
- `components/videos/video-form.tsx (new)` — VideoForm — Formulário compartilhado com a edição (TD-04, TD-05)
- `components/videos/thumbnail-field.tsx (new)` — ThumbnailPreview — Miniatura atual, cantos arredondados
- `components/ui/textarea.tsx (new)` — DescriptionField — Várias linhas
- `components/ui/select.tsx (new)` — CategorySelect — Opções vêm da API; nomes exibidos em inglês
- `components/ui/radio-group.tsx (new)` — VisibilityOptions — Dois cartões com ícone, título e explicação; o selecionado fica com fundo cinza
- `new` — SectionHeading, ChecksStatus

**Server-connected components:**
- `VideoForm` — verbs: salvar título, descrição, categoria e visibilidade | endpoint: `GET, PATCH /api/videos/[publicId]` (§API Contracts → BFF tier) | reuse: new
- `CategorySelect` — verbs: listar as categorias | endpoint: `GET /api/categories` (§API Contracts → BFF tier) | reuse: new
- `ThumbnailPreview` + `Button "Change Thumbnail"` — verbs: substituir a thumbnail | endpoint: `PUT /api/videos/[publicId]/thumbnail` (§API Contracts → BFF tier) | reuse: new
- `Button "Publish" / "Unpublish"` — verbs: publicar, voltar para rascunho | endpoint: `PUT, DELETE /api/videos/[publicId]/publication` (§API Contracts → BFF tier) | reuse: `components/ui/button.tsx`

**Behaviors:**

*Rendered states:*
- Loading: esqueleto do formulário até o vídeo e as categorias chegarem; antes de escolher o arquivo, a dropzone da fase 03 continua como está.
- Empty: não se aplica.
- Success: "Changes saved" perto dos botões; "Video published" ou "Video moved to draft", e o botão troca.
- Saving: botões desabilitados, "Saving...".
- Processing: formulário editável; "Publish" desabilitado, com o motivo.
- Failed: aviso de que o processamento falhou; dá para editar, não para publicar.
- Missing title or category: "Publish" desabilitado; a linha de checagem diz o que falta.
- Error: ver mapeamento abaixo.

*Interactions:*
- O formulário aparece assim que o vídeo existe (`publicId`), ao lado do progresso, e não perde o que foi digitado quando a consulta de status atualiza o vídeo.
- Escolher uma imagem envia na hora (TD-05), independente do "Save Changes".
- "Save Changes" envia os campos; "Publish" salva o pendente e depois publica.
- O envio mantém o "Cancel" na barra de progresso; o botão do formulário é "Discard changes" e desfaz as alterações não salvas.
- A linha de checagem ("Checks complete…") diz se o vídeo pode ser publicado e o que falta.

*Layout:* a barra de envio fica no topo do cartão, acima de "Details"; o cartão lateral fica à direita. O título continua "Upload Video" (o "Channel Settings" do frame é erro do desenho).

*Categorias:* nomes exibidos em inglês, mapeados do nome da API: Música→Music, Jogos→Gaming, Educação→Education, Entretenimento→Entertainment, Esportes→Sports, Notícias→News, Tecnologia→Technology, Outros→Other; nome desconhecido aparece como veio.

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `VALIDATION_ERROR` (campos) | Mensagem abaixo do campo; falha de salvar ou publicar mostra mensagem perto dos botões e mantém o digitado |
| `VALIDATION_ERROR` / `THUMBNAIL_TOO_LARGE` (thumbnail) | Mensagem abaixo da miniatura; a atual é mantida |
| `CATEGORY_NOT_FOUND` | Mensagem abaixo da categoria |
| `VIDEO_NOT_PUBLISHABLE` | Mensagem perto dos botões |
| `UNAUTHORIZED` | `/login?returnTo=` da página atual |

**Client-side validation mirror:** _(source: §API Contracts → Validation Rules)_

- `title`: 1 a 255 caracteres, não vazio
- `description`: até 5000 caracteres
- `visibility`: `public` | `unlisted`
- `file`: JPEG, PNG ou WebP, até 2 MB

**Accessibility notes:**
- Os cartões de visibilidade formam um grupo de opções navegável por teclado.

#### Screen: Tela de edição e publicação do vídeo

**Route:** `/videos/[publicId]/edit`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2790 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2790`)
**Purpose:** "Edição de vídeos a partir do painel"

**Auth requirement:** Authenticated+Owner _(source: §Authorization Matrix — GET, PATCH /api/videos/[publicId])_

**Rendering strategy:** Client Component dentro do layout protegido _(source: video-channel-management-frontend/TD-01)_

**Reused DS components:**
- `components/videos/video-form.tsx (new)` — VideoForm — see screen: Tela de envio com o formulário (todos os campos e botões)
- `components/videos/video-preview-card.tsx` — VideoPreviewCard — Sem "Filename" (a API não devolve); link, prévia com duração e qualidade. `fileName` passa a ser opcional
- `new` — PageTitle (não copiar "Channel Settings" do frame)

**Server-connected components:**
- `VideoForm` — verbs: carregar o vídeo, salvar as alterações, publicar, despublicar, trocar thumbnail | endpoint: `GET, PATCH /api/videos/[publicId]` e rotas de publicação e thumbnail (§API Contracts → BFF tier) | reuse: new
- `VideoPreviewCard` — verbs: exibir o vídeo | endpoint: `GET /api/videos/[publicId]` (§API Contracts → BFF tier) | reuse: `components/videos/video-preview-card.tsx`

**Behaviors:**

*Rendered states:*
- Loading: esqueleto do formulário e do cartão lateral.
- Empty: não se aplica.
- Success, Saving, Processing, Failed, Missing title or category: como na tela de envio.
- Not found: "Video not found" (inexistente ou de outro usuário) e link para "Your videos".
- Error: falha ao carregar mostra mensagem e "Try again".

*Interactions:* as mesmas do formulário da tela de envio.

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `VIDEO_NOT_FOUND` | Estado "Video not found" |
| demais códigos do formulário | Como na tela de envio |

**Client-side validation mirror:** a mesma da tela de envio.

**Accessibility notes:**
- Os cartões de visibilidade formam um grupo de opções navegável por teclado.

#### Screen: Painel de vídeos do canal

**Route:** `/my-videos`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-1824 (node `GQWfeZlsBgxDq1AZLuOzI2:152:1824`)
**Purpose:** "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)"

**Auth requirement:** Authenticated _(source: §Authorization Matrix — GET /api/channels/me/videos)_

**Rendering strategy:** Client Component dentro do layout protegido _(source: video-channel-management-frontend/TD-01)_

**Reused DS components:**
- `components/layout/top-nav.tsx` — TopNav — Da fase 03; o avatar passa a abrir o menu da conta
- `components/layout/side-nav.tsx` — SideNav — "Your videos" deixa de ser desabilitado e aponta para `/my-videos`
- `components/ui/button.tsx` — "Upload video" — Vai para `/upload`
- `components/videos/channel-video-row.tsx (new)` — VideoRow — Miniatura, título, descrição e métricas; separador entre linhas
- `components/ui/pagination.tsx (new)` — Pagination — Acréscimo aprovado: paginação por número
- `components/layout/account-menu.tsx (new)` — AccountMenu — vale para todas as telas logadas
- `new` — PageHeader "Channel content" / "Manage your videos and content", VideoCount, thumbnail com duração, VideoStats, PublishedAgo, VisibilityLabel, StatusLabel

**Server-connected components:**
- `VideoRow` — verbs: exibir a lista paginada; abrir a edição | endpoint: `GET /api/channels/me/videos` (§API Contracts → BFF tier) | reuse: new
- `VideoCount "24 videos"` — verbs: exibir o total | endpoint: `GET /api/channels/me/videos` (§API Contracts → BFF tier) | reuse: new
- `AccountMenu` — verbs: exibir nome e nickname | endpoint: `GET /api/channels/me` (§API Contracts → BFF tier) | reuse: new
- `AccountMenuItem "Sign Out"` — verbs: encerrar a sessão | endpoint: `POST /api/auth/logout` (§API Contracts → BFF tier) | reuse: new

**Behaviors:**

*Rendered states:*
- Loading: esqueletos de linhas.
- Empty: "No videos yet" e botão "Upload video".
- Success: linhas com miniatura, duração, título, descrição, visualizações, likes, comentários (zero nesta fase), tempo de publicação (só publicados), visibilidade ("Public" em verde) e status (rascunho, processando, falhou, publicado). Total de vídeos e paginação por número.
- Row without thumbnail: bloco cinza com ícone de vídeo.
- Error: mensagem e "Try again".

*Interactions:*
- Clicar na miniatura ou no título abre `/videos/<public_id>/edit`.
- Trocar de página recarrega a lista.
- "Sign Out" encerra a sessão e sai das telas logadas.

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `UNAUTHORIZED` | `/login?returnTo=/my-videos` |
| `VALIDATION_ERROR` (page) | Estado de erro com "Try again" |

**Client-side validation mirror:** `page`: inteiro ≥ 1.

**Accessibility notes:**
- O menu da conta prende o foco e fecha com Esc.

#### Screen: Página pública do canal

**Route:** `/c/[nickname]`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=155-1926 (node `GQWfeZlsBgxDq1AZLuOzI2:155:1926`)
**Purpose:** "Página pública do canal com informações e listagem de vídeos"

**Auth requirement:** Anonymous _(source: §Authorization Matrix — Página `/c/[nickname]`)_

**Rendering strategy:** Server Component por requisição, lendo o NestJS por módulo `server-only` _(source: video-channel-management-frontend/TD-02)_

**Reused DS components:**
- `components/channel/channel-header.tsx (new)` — ChannelHeader — Nome, `@nickname`, número de vídeos e descrição
- `components/ui/button.tsx` — SignInButton (não desenhado) — Para visitante sem login, no lugar do "+" e do avatar
- `components/videos/video-card.tsx (new)` — VideoCard — Miniatura, título, nome do canal e tempo desde a publicação
- `components/ui/pagination.tsx (new)` — Pagination — Número da página na URL (TD-02)
- `new` — VideoGrid (quatro colunas no desenho)

**Server-connected components:**
- `ChannelHeader` — verbs: exibir as informações públicas | endpoint: leitura no servidor de `GET /channels/{nickname}` (§API Contracts → BFF tier) | reuse: new
- `VideoGrid` / `VideoCard` — verbs: listar os vídeos publicados e públicos, por página | endpoint: leitura no servidor de `GET /channels/{nickname}/videos` (§API Contracts → BFF tier) | reuse: new

**Behaviors:**

*Rendered states:*
- Loading: não se aplica (conteúdo no primeiro HTML).
- Empty: cabeçalho normal e "This channel has no videos yet".
- Success: cabeçalho, grade e paginação. Sem abas "Video" / "About".
- Not found: página 404 "Channel not found" com link para a home.
- Error: tela de erro com "Try again".

*Interactions:*
- A paginação muda `?page=` na URL.
- O cartão aponta para `/v/<public_id>`, que só existe na fase 05.
- A casca da página funciona sem login: o `TopNav` hoje exige e-mail e precisa aceitar visitante, com "Sign in".

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `CHANNEL_NOT_FOUND` | 404 "Channel not found" |

**Client-side validation mirror:** `page`: inteiro ≥ 1.

**Accessibility notes:**
- follow DS defaults

#### Screen: Configurações do canal

**Route:** `/settings/channel`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1367 (node `GQWfeZlsBgxDq1AZLuOzI2:154:1367`)
**Purpose:** "Edição das informações do canal: nickname, nome e descrição"

**Auth requirement:** Authenticated _(source: §Authorization Matrix — GET, PATCH /api/channels/me)_

**Rendering strategy:** Client Component dentro do layout protegido _(source: video-channel-management-frontend/TD-01)_

**Reused DS components:**
- `components/ui/card.tsx` — Card — Resumo e "Basic Information"
- `components/channel/channel-form.tsx (new)` — ChannelForm — "Basic Information"
- `components/ui/input.tsx` — "Channel handle" (`nickname`) e "Display name" (`name`; o `@` no valor desenhado é erro do desenho)
- `components/ui/textarea.tsx (new)` — DescriptionField — Até 1000 caracteres
- `components/ui/button.tsx` — "Cancel" (descarta as alterações) e "Save Changes"
- `new` — PageTitle "Channel Settings", ChannelSummaryCard (nome, `@nickname` e número de vídeos; sem banner, avatar e inscritos)

**Server-connected components:**
- `ChannelForm` — verbs: carregar e salvar os dados do canal | endpoint: `GET, PATCH /api/channels/me` (§API Contracts → BFF tier) | reuse: new
- `ChannelSummaryCard` — verbs: exibir o resumo | endpoint: `GET /api/channels/me`; a contagem vem do `total` de `GET /api/channels/me/videos` (§API Contracts → BFF tier) | reuse: new

**Behaviors:**

*Rendered states:*
- Loading: esqueletos do resumo e do formulário.
- Empty: não se aplica.
- Saving: botões desabilitados, "Saving...".
- Success: "Changes saved" perto dos botões.
- Error: ver mapeamento abaixo; o formulário mantém o digitado.

*Interactions:*
- O campo de handle avisa que trocar o nickname quebra os links antigos do canal.
- Depois de salvar, resumo e menu da conta mostram os novos valores.

**Error Catalog → UX mapping:**

| errorCode (from §Error Catalog) | UX treatment |
|---------------------------------|--------------|
| `NICKNAME_ALREADY_EXISTS` | "This handle is already taken" abaixo do campo |
| `VALIDATION_ERROR` (nickname) | "Use 1–50 lowercase letters, numbers or _" abaixo do campo; `me` é reservado |
| `CHANNEL_NOT_FOUND` | Estado de erro com "Try again" |
| `UNAUTHORIZED` | `/login?returnTo=/settings/channel` |

**Client-side validation mirror:** _(source: §API Contracts → Validation Rules)_

- `name`: 1 a 50 caracteres, não vazio
- `nickname`: `^[a-z0-9_]{1,50}$`, diferente de `me`
- `description`: até 1000 caracteres

**Accessibility notes:**
- follow DS defaults

### Frontend Runtime

#### video-channel-management-frontend/TD-01 — Loading data on signed-in screens

**Pattern:** Client fetch through Route Handlers, own hook: a página renderiza a moldura; um Client Component chama `GET /api/...` e cuida de carregamento, erro e recarga depois de uma mutação. Mantém a renovação de sessão em um só lugar (`forwardAsUser`/`withRefresh`); sem biblioteca nova.

**Setup:** um hook próprio em `hooks/`, no padrão de `use-video-status`.

```ts
// next-frontend/hooks/use-api-resource.ts
// fetch("/api/...") somente (mesma origem)
// estados: loading | error | ready, mais reload()
// 401 → router.push(`/login?returnTo=${caminhoAtual}`)
```

**Aplicação:**
- **Adopts the pattern:** os componentes conectados de `/videos/[publicId]/edit`, `/my-videos`, `/settings/channel`, o formulário em `/upload` e o menu da conta.
- **Excludes / boundaries:**
  - `ChannelHeader`, `VideoGrid`, `VideoCard` — Server Component por requisição (TD-02).
  - `use-video-status` e `use-upload` — já existem e continuam como estão.

**Migração:** _No existing files require refactor — Setup SI is the only application of this pattern in the current phase._

**Verificação:**
- **Unit:** o hook cobre carregando, erro, recarga e o redirecionamento no 401.
- **Integration:** cada rota BFF nova testada como função, com MSW, incluindo a renovação no 401.
- **E2E:** sessão expirada leva ao login e volta para a mesma página.
- **Regression guards:** os testes de upload da fase 03 continuam passando.

### UI ↔ API Traceability Matrix

| Verb | Component | Screen | Endpoint (from API Contracts) | TD ref |
|------|-----------|--------|-------------------------------|--------|
| Listar as categorias disponíveis para escolha | CategorySelect | /upload | GET /api/categories → forwards-to GET /categories | video-channel-management-frontend/TD-04 |
| Salvar título, descrição e categoria do vídeo | Button "Save Changes" | /upload | PATCH /api/videos/[publicId] → forwards-to PATCH /videos/{publicId} | video-channel-management-frontend/TD-05 |
| Substituir a thumbnail por uma imagem do usuário | Button "Change Thumbnail" | /upload | PUT /api/videos/[publicId]/thumbnail → forwards-to PUT /videos/{publicId}/thumbnail | video-channel-management-frontend/TD-05 |
| Salvar a visibilidade escolhida | Button "Save Changes" | /upload | PATCH /api/videos/[publicId] → forwards-to PATCH /videos/{publicId} | video-channel-management-frontend/TD-05 |
| Publicar o vídeo em rascunho | Button "Publish" | /upload | PUT /api/videos/[publicId]/publication → forwards-to PUT /videos/{publicId}/publication | video-channel-management-frontend/TD-05 |
| Voltar um vídeo publicado para rascunho | Button "Unpublish" | /upload | DELETE /api/videos/[publicId]/publication → forwards-to DELETE /videos/{publicId}/publication | video-channel-management-frontend/TD-05 |
| Carregar os dados atuais do vídeo escolhido no painel | VideoForm | /videos/[publicId]/edit | GET /api/videos/[publicId] → forwards-to GET /videos/{publicId} | video-channel-management-frontend/TD-04 |
| Salvar as alterações de um vídeo já enviado | VideoForm | /videos/[publicId]/edit | PATCH /api/videos/[publicId] → forwards-to PATCH /videos/{publicId} | video-channel-management-frontend/TD-05 |
| Exibir a lista paginada dos vídeos do canal com métricas, data e status | VideoRow | /my-videos | GET /api/channels/me/videos → forwards-to GET /channels/me/videos | video-channel-management-frontend/TD-06 |
| Abrir a edição de um vídeo da lista | VideoRow | /my-videos | — (navegação para /videos/[publicId]/edit) | video-channel-management-frontend/TD-04 |
| Exibir o nome e o nickname do canal no menu da conta | AccountMenu | /my-videos | GET /api/channels/me → forwards-to GET /channels/me | video-channel-management-frontend/TD-01 |
| Encerrar a sessão | AccountMenuItem "Sign Out" | /my-videos | POST /api/auth/logout → forwards-to POST /auth/logout | video-channel-management-frontend/TD-01 |
| Exibir as informações públicas do canal | ChannelHeader | /c/[nickname] | Leitura no servidor → GET /channels/{nickname} | video-channel-management-frontend/TD-02 |
| Listar os vídeos publicados e públicos do canal, por página | VideoGrid | /c/[nickname] | Leitura no servidor → GET /channels/{nickname}/videos | video-channel-management-frontend/TD-02 |
| Carregar os dados atuais do canal | ChannelForm | /settings/channel | GET /api/channels/me → forwards-to GET /channels/me | video-channel-management-frontend/TD-01 |
| Salvar nickname, nome e descrição do canal | Button "Save Changes" | /settings/channel | PATCH /api/channels/me → forwards-to PATCH /channels/me | video-channel-management-frontend/TD-01 |

---

## Dependency Map

_Cada linha lista o SI e os SIs de que ele depende (`←`)._

```text
SI-04.0.1 (root)
SI-04.0.2 ← SI-04.0.1
SI-04.0.3 ← SI-04.0.1
SI-04.0.4 ← SI-04.0.1
SI-04.1 (root)
SI-04.2 ← SI-04.1
SI-04.3 ← SI-04.2
SI-04.4 (root)
SI-04.5 (root)
SI-04.6 ← SI-04.2
SI-04.7 ← SI-04.2
SI-04.8 ← SI-04.0.3, SI-04.4, SI-04.5, SI-04.7
SI-04.9 ← SI-04.2
SI-04.10.0 ← SI-04.0.3
SI-04.10a ← SI-04.10.0, SI-04.0.3
SI-04.10b ← SI-04.10a, SI-04.3, SI-04.4, SI-04.5, SI-04.0.4
SI-04.11.0 ← SI-04.0.3
SI-04.11a ← SI-04.11.0, SI-04.0.3
SI-04.11b ← SI-04.11a, SI-04.10b
SI-04.12.0 ← SI-04.0.3
SI-04.12a ← SI-04.12.0, SI-04.0.3
SI-04.12b ← SI-04.12a, SI-04.4, SI-04.5, SI-04.6, SI-04.8, SI-04.9
SI-04.13.0 ← SI-04.0.3, SI-04.0.4
SI-04.13a ← SI-04.13.0, SI-04.0.3, SI-04.0.4
SI-04.13b ← SI-04.13a, SI-04.5, SI-04.8, SI-04.9
SI-04.14.0 ← SI-04.0.4
SI-04.14a ← SI-04.14.0, SI-04.0.4
SI-04.14b ← SI-04.14a, SI-04.4, SI-04.5, SI-04.6, SI-04.7, SI-04.8
```

**Ordem de execução sugerida:** SI-04.0.1 → SI-04.1 → SI-04.4 → SI-04.5 → SI-04.0.2 → SI-04.0.3 → SI-04.0.4 → SI-04.2 → SI-04.3 → SI-04.6 → SI-04.7 → SI-04.9 → SI-04.10.0 → SI-04.11.0 → SI-04.12.0 → SI-04.13.0 → SI-04.14.0 → SI-04.8 → SI-04.10a → SI-04.11a → SI-04.12a → SI-04.13a → SI-04.14a → SI-04.10b → SI-04.12b → SI-04.13b → SI-04.14b → SI-04.11b

---

## Deliverables

- [ ] SI-04.0.1 — Infra: install batch shadcn primitives
- [ ] SI-04.0.2 — Tests shadcn batch
- [ ] SI-04.0.3 — Componentes de vídeo e paginação de listas
- [ ] SI-04.0.4 — Componentes de canal
- [ ] SI-04.1 — Descrição e duração na listagem do painel (backend)
- [ ] SI-04.2 — Infra: sincronizar o contrato e os mocks
- [ ] SI-04.3 — Rotas BFF de categorias, edição, publicação e thumbnail
- [ ] SI-04.4 — Loading data on signed-in screens (Setup)
- [ ] SI-04.5 — Proteção por segmento e casca para visitante
- [ ] SI-04.6 — Rota BFF da listagem do painel
- [ ] SI-04.7 — Rota BFF do canal do usuário
- [ ] SI-04.8 — Menu da conta, logout e navegação
- [ ] SI-04.9 — Leitura pública do canal no servidor
- [ ] SI-04.10.0 — Drift audit: Tela de envio com o formulário
- [ ] SI-04.10a — Tela de envio com o formulário (visual shell)
- [ ] SI-04.10b — Tela de envio com o formulário (lógica & wiring)
- [ ] SI-04.11.0 — Drift audit: Tela de edição e publicação do vídeo
- [ ] SI-04.11a — Tela de edição e publicação do vídeo (visual shell)
- [ ] SI-04.11b — Tela de edição e publicação do vídeo (lógica & wiring)
- [ ] SI-04.12.0 — Drift audit: Painel de vídeos do canal
- [ ] SI-04.12a — Painel de vídeos do canal (visual shell)
- [ ] SI-04.12b — Painel de vídeos do canal (lógica & wiring)
- [ ] SI-04.13.0 — Drift audit: Página pública do canal
- [ ] SI-04.13a — Página pública do canal (visual shell)
- [ ] SI-04.13b — Página pública do canal (lógica & wiring)
- [ ] SI-04.14.0 — Drift audit: Configurações do canal
- [ ] SI-04.14a — Configurações do canal (visual shell)
- [ ] SI-04.14b — Configurações do canal (lógica & wiring)

**Per-screen deliverables:**

- [ ] Screen Tela de envio com o formulário (/upload) is routable
- [ ] Screen Tela de envio com o formulário (/upload) renders loading, success, and error states
- [ ] Screen Tela de envio com o formulário (/upload) passes component and E2E tests
- [ ] Screen Tela de edição e publicação do vídeo (/videos/[publicId]/edit) is routable
- [ ] Screen Tela de edição e publicação do vídeo (/videos/[publicId]/edit) renders loading, success, and error states
- [ ] Screen Tela de edição e publicação do vídeo (/videos/[publicId]/edit) passes component and E2E tests
- [ ] Screen Painel de vídeos do canal (/my-videos) is routable
- [ ] Screen Painel de vídeos do canal (/my-videos) renders loading, success, and error states
- [ ] Screen Painel de vídeos do canal (/my-videos) passes component and E2E tests
- [ ] Screen Página pública do canal (/c/[nickname]) is routable
- [ ] Screen Página pública do canal (/c/[nickname]) renders loading, success, and error states
- [ ] Screen Página pública do canal (/c/[nickname]) passes component and E2E tests
- [ ] Screen Configurações do canal (/settings/channel) is routable
- [ ] Screen Configurações do canal (/settings/channel) renders loading, success, and error states
- [ ] Screen Configurações do canal (/settings/channel) passes component and E2E tests

**Full test suites:**

- [ ] Backend tests pass (`docker compose exec nestjs-api npm test -- --runInBand`)
- [ ] Backend E2E tests pass (`docker compose exec nestjs-api npm run test:e2e`)
- [ ] Backend type check and lint pass (`docker compose exec nestjs-api npx tsc --noEmit`, `npm run lint`)
- [ ] Frontend tests pass (`docker compose exec next-frontend npm test`)
- [ ] Frontend type check and lint pass (`docker compose exec next-frontend npx tsc --noEmit`, `npm run lint`)
- [ ] Frontend E2E tests pass (`cd next-frontend && npx playwright test`, no host, com o dev server em `MSW_ENABLED=true`)
- [ ] Conferência manual contra a pilha real: editar, publicar, trocar thumbnail e abrir a página pública
