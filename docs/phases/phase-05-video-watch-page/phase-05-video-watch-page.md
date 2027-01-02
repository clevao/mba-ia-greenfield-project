---
kind: phase
name: phase-05-video-watch-page
test_specs_aware: true
sources_mtime:
  docs/phases/phase-05-video-watch-page/context.md: "2027-01-02T11:08:31.709019500-03:00"
  docs/phases/phase-05-video-watch-page/library-refs.md: "2027-01-02T11:08:31.751941000-03:00"
  docs/decisions/technical-decisions-phase-05-video-watch-page.md: "2027-01-02T11:07:55.552000500-03:00"
  docs/decisions/technical-decisions-openapi-docs-nestjs.md: "2026-12-31T17:44:08.400139600-03:00"
  docs/decisions/technical-decisions-next-frontend-openapi-typing.md: "2026-12-31T17:44:08.398962800-03:00"
---

# Phase 05 — Página de Visualização do Vídeo (backend)

## Objective

Entregar no `nestjs-project` o que a página de visualização precisa: acesso anônimo a um vídeo publicado (inclusive unlisted, por link), URL de reprodução, download, contagem de visualizações e sugestões da mesma categoria. O player, o layout e a descrição expansível ficam no slice de frontend.

---

## Step Implementations

### SI-05.1 — Preparar o schema e a configuração da visualização

**Description:** Contador de visualizações, índice das sugestões e prazo próprio da URL de reprodução, base dos demais SIs.

**Technical actions:**

1. Adicionar a `videos/entities/video.entity.ts` a coluna `view_count` e o índice `(category_id, published_at)` conforme Data Model (per `phase-05-video-watch-page/TD-04`)
2. Gerar a migration em `database/migrations/`, com `down` reversível
3. Criar `STORAGE_PLAYBACK_URL_EXPIRATION_SECONDS` em `config/storage.config.ts`, `config/env.validation.ts` e `.env.example`, com default 21600 e máximo 604800 (per `phase-05-video-watch-page/TD-02`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `Video` | Integration: default de `view_count` | `videos/entities/video.entity.integration-spec.ts` |
| migration | Integration: aplica e reverte | `database/migrations.integration-spec.ts` |
| env validation | Integration: default e máximo da variável nova | `config/env.validation.integration-spec.ts` |

**Dependencies:** none

**Acceptance criteria:**

- Depois da migration, um vídeo já existente fica com `view_count` 0
- Sem a variável nova no ambiente, a aplicação sobe com o prazo de 21600 segundos
- Um valor acima de 604800 impede a aplicação de subir

---

---

### SI-05.2 — Expor os dados do vídeo para assistir

**Route:** GET /watch/:publicId
**Test Specs:** see `nestjs-project/specs/watch-video.plan.md`
**Authorization:** Anonymous
**Description:** Leitura anônima de um vídeo publicado, com a URL de reprodução.

**Technical actions:**

1. Criar `videos/find-watchable-video.ts`, que busca por `public_id` um vídeo `ready` e publicado, com canal e categoria, e lança `VideoNotFoundException` nos demais casos (per `phase-05-video-watch-page/TD-01`)
2. Criar `videos/watch.service.ts` que monta a resposta de API Contracts, assinando `playback_key` com o prazo de reprodução e a thumbnail com o prazo padrão (per `phase-05-video-watch-page/TD-02`)
3. Criar `videos/watch.controller.ts` (`@Controller('watch')`, `@Public()`, `@SkipThrottle()`) com os DTOs e decorators OpenAPI, e registrá-lo no `VideosModule`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `WatchService` | Unit: montagem da resposta e prazos (repositório e storage simulados) | `videos/watch.service.spec.ts` |
| `WatchService` | Integration: filtro de vídeo assistível no banco | `videos/watch.service.integration-spec.ts` |
| `VideosModule` | Unit: compilação | `videos/videos.module.spec.ts` |

**Dependencies:** SI-05.1 — coluna `view_count` e prazo de reprodução

**Acceptance criteria:**

- `GET /watch/:publicId` sem token, para um vídeo publicado `public` ou `unlisted`, retorna `200` com os campos de API Contracts
- Rascunho, vídeo ainda em processamento e `public_id` inexistente retornam `404` com `error: "VIDEO_NOT_FOUND"`, inclusive com o token do dono
- `playback_url` permite ler o arquivo com `Range` e `playback_expires_at` fica 6 horas à frente
- Doze chamadas seguidas no mesmo minuto respondem sem `429`
- Ler o endpoint não altera `views_count`

---

### SI-05.3 — Baixar o vídeo sem login

**Route:** GET /watch/:publicId/download
**Test Specs:** see `nestjs-project/specs/watch-download.plan.md`
**Authorization:** Anonymous
**Description:** Download do arquivo original por qualquer visitante de um vídeo publicado.

**Technical actions:**

1. Mover `sanitizeFilename` de `videos/video-delivery.service.ts` para um módulo próprio em `videos/`, usado pelos dois serviços
2. Adicionar a `WatchService` a URL de download do `original_key`, com o nome saneado e o prazo padrão de 1 h (per `phase-05-video-watch-page/TD-02`)
3. Adicionar a rota ao `WatchController`, com decorators OpenAPI (per `phase-05-video-watch-page/TD-01`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `WatchService` | Unit: nome saneado e prazo do download | `videos/watch.service.spec.ts` |
| `VideoDeliveryService` | Unit: download do dono continua igual | `videos/video-delivery.service.spec.ts` |

**Dependencies:** SI-05.2 — `WatchService` e busca do vídeo assistível

**Acceptance criteria:**

- `GET /watch/:publicId/download` sem token retorna `200` com `url` e `expires_at` 1 hora à frente
- A `url` responde com `Content-Disposition: attachment` e o nome original saneado
- Vídeo não publicado ou não processado retorna `404` com `error: "VIDEO_NOT_FOUND"`

---

### SI-05.4 — Contar visualizações

**Route:** POST /watch/:publicId/views
**Test Specs:** see `nestjs-project/specs/watch-views.plan.md`
**Authorization:** Anonymous
**Description:** Registro da visualização com janela de 1 hora por visitante e exibição do total no painel do canal.

**Technical actions:**

1. Declarar `ioredis` 5.11.1 como dependência direta e criar em `videos/` o provider do cliente Redis a partir de `queueConfig`, fechando a conexão no desligamento (per `phase-05-video-watch-page/TD-04`)
2. Criar `videos/view-count.service.ts`: `SET ... EX 3600 NX` na chave do Data Model e, só com retorno `OK`, incremento atômico de `view_count` (per `phase-05-video-watch-page/TD-04`)
3. Adicionar a rota ao `WatchController`, validando o cabeçalho `X-Viewer-Id` e respondendo `204` (per `phase-05-video-watch-page/TD-03`)
4. Devolver `view_count` em `views_count` no `toDashboardItem` de `videos/channel-videos.service.ts`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `ViewCountService` | Unit: incrementa só quando a chave é nova | `videos/view-count.service.spec.ts` |
| `ViewCountService` | Integration: Redis e banco reais, incluindo a chave repetida | `videos/view-count.service.integration-spec.ts` |
| `ChannelVideosService` | Integration: `views_count` vem do banco | `videos/channel-videos.service.integration-spec.ts` |
| `VideosModule` | Unit: compilação com o cliente Redis | `videos/videos.module.spec.ts` |

**Dependencies:** SI-05.2 — `WatchController` e busca do vídeo assistível

**Acceptance criteria:**

- `POST /watch/:publicId/views` com `X-Viewer-Id` válido retorna `204` e aumenta `views_count` em 1
- Repetir a chamada com o mesmo `X-Viewer-Id` dentro de 1 hora retorna `204` sem aumentar o total
- Outro `X-Viewer-Id` aumenta o total
- Sem o cabeçalho, ou fora do formato, retorna `400` com `error: "VALIDATION_ERROR"`
- Vídeo não publicado retorna `404` com `error: "VIDEO_NOT_FOUND"`
- `GET /channels/me/videos` mostra em `views_count` o total contado

---

### SI-05.5 — Sugerir vídeos da mesma categoria

**Route:** GET /watch/:publicId/suggestions
**Test Specs:** see `nestjs-project/specs/watch-suggestions.plan.md`
**Authorization:** Anonymous
**Description:** Lista da barra lateral e exportação do contrato OpenAPI com as rotas novas.

**Technical actions:**

1. Adicionar a `WatchService` a consulta de até 12 vídeos `ready`, publicados e `public` da mesma categoria, sem o atual, ordenados por `published_at` e `id` decrescentes (per `phase-05-video-watch-page/TD-05`)
2. Adicionar a rota ao `WatchController`, com DTOs e decorators OpenAPI
3. Regenerar `openapi.json` com `npm run openapi:export` (per `openapi-docs-nestjs/TD-02`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `WatchService` | Integration: categoria, visibilidade, ordem e limite | `videos/watch.service.integration-spec.ts` |

**Dependencies:** SI-05.3 + SI-05.4 — o `openapi.json` precisa conter todas as rotas de `/watch`

**Acceptance criteria:**

- `GET /watch/:publicId/suggestions` retorna `200` com no máximo 12 itens, do mais recente para o mais antigo
- A lista não contém o vídeo atual, vídeos `unlisted`, rascunhos, vídeos em processamento nem de outra categoria
- Sem outro vídeo na categoria, retorna `200` com `items: []`
- Vídeo atual não publicado retorna `404` com `error: "VIDEO_NOT_FOUND"`
- `openapi.json` contém as quatro rotas de `/watch`

---

## Technical Specifications

### Data Model

#### Video _(new column)_

| Field | Type | Constraints |
|-------|------|-------------|
| view_count | integer | not null, default 0 |

**Indexes:** `(category_id, published_at)`, para as sugestões.
**Notas:** o incremento é atômico no banco (`view_count = view_count + 1`), sem ler e regravar a entidade. Não há tabela de visualizações *(per phase-05-video-watch-page/TD-04)*.

#### Janela de visualização repetida _(Redis, sem tabela)_

| Item | Valor |
|------|-------|
| Chave | `{QUEUE_PREFIX}:view:{public_id}:{viewer_id}` |
| Comando | `SET <chave> 1 EX 3600 NX` |
| Efeito | só incrementa `view_count` quando a chave é nova (retorno `OK`) |

O prefixo vem de `queueConfig`, que já isola os testes (`QUEUE_PREFIX=test`) *(per phase-05-video-watch-page/TD-04)*.

#### Configuração _(nova variável)_

| Variável | Default | Uso |
|----------|---------|-----|
| `STORAGE_PLAYBACK_URL_EXPIRATION_SECONDS` | 21600 (6 h), máximo 604800 | só a URL de reprodução; envio, download e thumbnails continuam em `STORAGE_URL_EXPIRATION_SECONDS` *(per phase-05-video-watch-page/TD-02)* |

### API Contracts

Rotas novas em `/watch/:publicId`, todas `@Public()`; os endpoints do dono em `/videos` não mudam de formato *(per phase-05-video-watch-page/TD-01)*. O controller usa `@SkipThrottle()`: as chamadas chegam pelo servidor do Next.js, com o mesmo IP para todos os visitantes *(per phase-04-video-channel-management/TD-08)*.

Um vídeo é servido só com `status = ready` e `published_at` preenchido; `visibility` `public` ou `unlisted`. Qualquer outro caso, inclusive vídeo inexistente ou o próprio rascunho do dono, responde 404 `VIDEO_NOT_FOUND`.

#### GET /watch/:publicId (SI-05.2)

**Response 200:**
- public_id: string
- title: string
- description: string | null
- category: `{ id, name }` | null
- channel: `{ name, nickname }`
- duration_seconds: number | null
- width, height: number | null
- thumbnail_url: string | null
- published_at: string (ISO-8601)
- views_count: number
- playback_url: string — URL assinada do arquivo de reprodução, válida por 6 h
- playback_expires_at: string (ISO-8601)

Ler este endpoint não conta visualização *(per phase-05-video-watch-page/TD-03)*.

**Error responses:** 404 VIDEO_NOT_FOUND

---

#### GET /watch/:publicId/download (SI-05.3)

**Response 200:**
- url: string — URL assinada do arquivo original, com `Content-Disposition: attachment` e o nome original saneado
- expires_at: string (ISO-8601) — 1 h

**Error responses:** 404 VIDEO_NOT_FOUND

---

#### POST /watch/:publicId/views (SI-05.4)

Chamado pelo player no primeiro `play` *(per phase-05-video-watch-page/TD-03)*.

**Request headers:**
- X-Viewer-Id: string, obrigatório — 1 a 64 caracteres `[A-Za-z0-9-]`. O servidor do Next.js envia o id do usuário logado ou um id anônimo guardado em cookie; a API o trata como valor opaco *(per phase-05-video-watch-page/TD-04)*

**Response 204:** sem corpo, contando ou não.

**Error responses:** 400 VALIDATION_ERROR (cabeçalho ausente ou inválido) · 404 VIDEO_NOT_FOUND

---

#### GET /watch/:publicId/suggestions (SI-05.5)

**Response 200:**
- items: até 12, sem paginação, cada um com `public_id`, `title`, `thumbnail_url`, `duration_seconds`, `published_at`, `views_count`, `channel` (`{ name, nickname }`)

Vídeos `ready`, publicados e `public`, da mesma categoria do vídeo atual, sem ele, do mais recente para o mais antigo (`published_at`, depois `id`). Vídeos `unlisted` não aparecem. A lista pode ser vazia *(per phase-05-video-watch-page/TD-05)*.

**Error responses:** 404 VIDEO_NOT_FOUND

#### GET /channels/me/videos _(existente, SI-05.4)_

`views_count`, hoje fixo em 0, passa a ser o valor de `videos.view_count`. O formato da resposta não muda.

---

### Authorization Matrix

| Endpoint | Anonymous | Authenticated | Owner |
|----------|-----------|---------------|-------|
| GET /watch/:publicId | ✓ publicado | ✓ publicado | ✓ publicado |
| GET /watch/:publicId/download | ✓ publicado | ✓ publicado | ✓ publicado |
| POST /watch/:publicId/views | ✓ publicado | ✓ publicado | ✓ publicado |
| GET /watch/:publicId/suggestions | ✓ publicado | ✓ publicado | ✓ publicado |

As rotas ignoram o token: o dono não tem acesso extra nelas.

### Error Catalog

| errorCode | HTTP | Trigger |
|-----------|------|---------|
| VIDEO_NOT_FOUND | 404 | Vídeo inexistente, não publicado ou não processado |
| VALIDATION_ERROR | 400 | `X-Viewer-Id` ausente ou fora do formato |

Nenhum código novo; o formato do erro é o já existente *(per phase-02-auth/TD-07)*.

---

## Dependency Map

SI-05.1 (root)
└── SI-05.2 — depends on SI-05.1 (coluna e prazo de reprodução)
    ├── SI-05.3 — depends on SI-05.2 (WatchService)
    └── SI-05.4 — depends on SI-05.2 (WatchController)
        └── SI-05.5 — depends on SI-05.3 + SI-05.4 (openapi.json com todas as rotas)

---

## Deliverables

- [ ] SI-05.1 — Preparar o schema e a configuração da visualização
- [ ] SI-05.2 — Expor os dados do vídeo para assistir
- [ ] SI-05.3 — Baixar o vídeo sem login
- [ ] SI-05.4 — Contar visualizações
- [ ] SI-05.5 — Sugerir vídeos da mesma categoria

**Full test suites:**

- [ ] Backend tests pass (`cd nestjs-project && docker compose exec nestjs-api npm test -- --runInBand`)
- [ ] E2E tests pass (`cd nestjs-project && docker compose exec nestjs-api npm run test:e2e`)
- [ ] Type check passes (`cd nestjs-project && docker compose exec nestjs-api npx tsc --noEmit`)
- [ ] Lint passes (`cd nestjs-project && docker compose exec nestjs-api npm run lint`)
