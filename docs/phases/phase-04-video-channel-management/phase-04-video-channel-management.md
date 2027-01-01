---
kind: phase
name: phase-04-video-channel-management
test_specs_aware: true
sources_mtime:
  docs/phases/phase-04-video-channel-management/context.md: "2027-01-01T18:41:24-03:00"
  docs/phases/phase-04-video-channel-management/library-refs.md: "2027-01-01T18:41:24-03:00"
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

# Phase 04 — Gerenciamento de Vídeos e Canal

## Objective

Entregar, no `nestjs-project`, categorias, edição de vídeos (título, descrição, categoria, thumbnail customizada e visibilidade), o fluxo rascunho → publicação, o painel de vídeos do canal, a edição do canal e a página pública do canal.

---

## Step Implementations

### SI-04.1 — Criar categorias e o schema de publicação

**Route:** GET /categories
**Test Specs:** see `nestjs-project/specs/categories.plan.md`
**Description:** Tabela de categorias, colunas novas de `videos` e a listagem pública de categorias, base dos demais SIs.

**Technical actions:**

1. Criar `categories/entities/category.entity.ts` conforme Data Model (per `phase-04-video-channel-management/TD-02`)
2. Adicionar a `videos/entities/video.entity.ts` as colunas `description`, `category_id`, `visibility`, `published_at`, `custom_thumbnail_key`, a relação com `Category` e o índice `(channel_id, published_at)` (per `phase-04-video-channel-management/TD-01`)
3. Gerar a migration em `database/migrations/` com o schema e o insert das 8 categorias, com `down` reversível
4. Criar `CategoriesModule` (service e controller `GET /categories`, `@Public()`, `@SkipThrottle()`, decorators OpenAPI) e registrá-lo no `AppModule`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `Category` | Integration: constraints, as 8 categorias na ordem | `categories/entities/category.entity.integration-spec.ts` |
| `Video` | Integration: defaults e FK de categoria | `videos/entities/video.entity.integration-spec.ts` |
| migration | Integration: aplica e reverte | `database/migrations.integration-spec.ts` |
| `CategoriesService` | Integration: contrato com o banco | `categories/categories.service.integration-spec.ts` |
| `CategoriesModule` | Unit: compilação | `categories/categories.module.spec.ts` |

**Dependencies:** none

**Acceptance criteria:**

- `GET /categories` sem token retorna `200` com as 8 categorias na ordem do Data Model
- Depois da migration, um vídeo já existente fica com `visibility: public` e `published_at` nulo

---

### SI-04.2 — Editar informações do vídeo

**Route:** PATCH /videos/:publicId, GET /videos/:publicId
**Test Specs:** see `nestjs-project/specs/video-edit.plan.md`
**Description:** O dono edita título, descrição, categoria e visibilidade.

**Technical actions:**

1. Criar `videos/dto/update-video.dto.ts` com os limites de API Contracts
2. Criar `videos/video-edit.service.ts`: usa `findOwnedVideo`, atualiza só as colunas enviadas (o worker grava no mesmo registro) e recusa tirar a categoria de um publicado
3. Extrair o mapeamento para OwnerVideo, com a thumbnail `custom_thumbnail_key ?? thumbnail_key`, e usá-lo também em `VideoDeliveryService.getVideo`
4. Adicionar `CATEGORY_NOT_FOUND` e `VIDEO_NOT_PUBLISHABLE` em `common/exceptions/domain.exception.ts`
5. Expor `PATCH /videos/:publicId` no `VideosController`, com decorators OpenAPI

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `VideoEditService` | Unit: ramos (categoria inexistente, publicado) | `videos/video-edit.service.spec.ts` |
| `VideoEditService` | Integration: atualização parcial preserva as colunas do worker | `videos/video-edit.service.integration-spec.ts` |
| `VideoDeliveryService` | Integration: campos novos e escolha da thumbnail | `videos/video-delivery.service.integration-spec.ts` |

**Dependencies:** SI-04.1

**Acceptance criteria:**

- `PATCH /videos/:publicId` com `title` e `category_id` válidos retorna `200` com os novos valores
- Com título vazio ou campo desconhecido retorna `400 VALIDATION_ERROR`
- Com `category_id` inexistente retorna `400 CATEGORY_NOT_FOUND`
- Em vídeo de outro canal retorna `404 VIDEO_NOT_FOUND`
- `category_id: null` em vídeo publicado retorna `409 VIDEO_NOT_PUBLISHABLE`

---

### SI-04.3 — Publicar e despublicar vídeo

**Route:** PUT /videos/:publicId/publication, DELETE /videos/:publicId/publication
**Test Specs:** see `nestjs-project/specs/video-publication.plan.md`
**Description:** Fluxo rascunho → publicação e a volta.

**Technical actions:**

1. Implementar `publish` em `VideoEditService`: exige `status = ready`, título e categoria, com update condicional para não publicar sobre um estado que mudou (per `phase-04-video-channel-management/TD-01`)
2. Implementar `unpublish`, que zera `published_at`
3. Expor `PUT` e `DELETE /videos/:publicId/publication` no `VideosController`, com decorators OpenAPI

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `VideoEditService` | Unit: cada motivo de recusa | `videos/video-edit.service.spec.ts` |
| `VideoEditService` | Integration: `published_at` mantido ao repetir | `videos/video-edit.service.integration-spec.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `PUT .../publication` em vídeo `ready` com título e categoria retorna `200` com `published_at` preenchido
- Em vídeo não `ready` ou sem categoria retorna `409 VIDEO_NOT_PUBLISHABLE`
- Repetir o `PUT` mantém o mesmo `published_at`
- `DELETE .../publication` retorna `200` com `published_at: null`

---

### SI-04.4 — Enviar thumbnail customizada

**Route:** PUT /videos/:publicId/thumbnail
**Test Specs:** see `nestjs-project/specs/video-thumbnail.plan.md`
**Description:** O dono substitui a thumbnail gerada por uma imagem sua.

**Technical actions:**

1. Instalar `@types/multer` (dev) e adicionar `StorageService.putObject(key, buffer, contentType)`
2. Implementar `setThumbnail` em `VideoEditService`: grava em `videos/{id}/custom-thumbnail-{aleatório}.{ext}`, salva `custom_thumbnail_key` e apaga o objeto anterior
3. Expor a rota com `FileInterceptor('file', { limits: { fileSize } })` e `ParseFilePipe` com `FileTypeValidator` para JPEG, PNG e WebP (per `phase-04-video-channel-management/TD-03`). Conferir que a checagem pelo conteúdo roda sob Jest, sem usar `fallbackToMimetype`
4. Converter o estouro de tamanho do Multer em `THUMBNAIL_TOO_LARGE`, no formato de erro do projeto
5. Apagar a thumbnail customizada junto com o rascunho em `VideoUploadService.abort` e em `UploadCleanupProcessor`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `StorageService` | Integration: `putObject` no SeaweedFS | `storage/storage.service.integration-spec.ts` |
| `VideoEditService` | Integration: troca da imagem apaga a anterior | `videos/video-edit.service.integration-spec.ts` |
| `VideoUploadService` | Integration: abort apaga a thumbnail | `videos/video-upload.service.integration-spec.ts` |
| `UploadCleanupProcessor` | Integration: limpeza apaga a thumbnail | `videos/processing/upload-cleanup.processor.integration-spec.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `PUT .../thumbnail` com PNG válido retorna `200` e o `thumbnail_url` entrega a imagem enviada
- Arquivo que não é imagem, mesmo declarado como `image/png`, retorna `400 VALIDATION_ERROR`
- Arquivo acima de 2 MB retorna `413 THUMBNAIL_TOO_LARGE`
- Requisição sem arquivo retorna `400 VALIDATION_ERROR`
- O processamento do vídeo terminado depois do envio não troca a thumbnail exibida

---

### SI-04.5 — Listar os vídeos do painel

**Route:** GET /channels/me/videos
**Test Specs:** see `nestjs-project/specs/channel-videos-dashboard.plan.md`
**Description:** Lista paginada de todos os vídeos do canal do usuário.

**Technical actions:**

1. Criar `common/dto/pagination-query.dto.ts` com os limites de API Contracts (per `phase-04-video-channel-management/TD-06`)
2. Criar `videos/channel-videos.service.ts` com a consulta do painel, contadores `0` e URL assinada por item (per `phase-04-video-channel-management/TD-05` e `TD-04`)
3. Criar `videos/channel-videos.controller.ts` (`@Controller('channels')`, `@SkipThrottle()`, decorators OpenAPI) e registrá-lo no `VideosModule`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `ChannelVideosService` | Integration: ordem, paginação e isolamento entre canais | `videos/channel-videos.service.integration-spec.ts` |
| `VideosModule` | Unit: compilação | `videos/videos.module.spec.ts` |

**Dependencies:** SI-04.2

**Acceptance criteria:**

- `GET /channels/me/videos` retorna `200` com `{ items, page, limit, total }`, só com vídeos do próprio canal, incluindo rascunhos e falhos
- Cada item traz `views_count`, `likes_count` e `comments_count` iguais a `0`
- `limit=51` ou `page=0` retorna `400 VALIDATION_ERROR`
- Sem token retorna `401`

---

### SI-04.6 — Editar o canal

**Route:** GET /channels/me, PATCH /channels/me
**Test Specs:** see `nestjs-project/specs/channel-edit.plan.md`
**Description:** O dono vê e edita nickname, nome e descrição.

**Technical actions:**

1. Criar `channels/dto/update-channel.dto.ts` e `channel-response.dto.ts` (nickname pela regra de `phase-02-auth/TD-10`, sem `me`)
2. Implementar `update` em `ChannelsService`, convertendo a violação de unicidade em `NICKNAME_ALREADY_EXISTS` (per `phase-04-video-channel-management/TD-07`)
3. Em `ChannelsService.createChannel`, tratar `me` como já usado
4. Adicionar `CHANNEL_NOT_FOUND` e `NICKNAME_ALREADY_EXISTS` em `common/exceptions/domain.exception.ts`
5. Criar `channels/channels.controller.ts` (`@SkipThrottle()`, decorators OpenAPI) e registrá-lo no `ChannelsModule`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `ChannelsService` | Unit: ramos de erro e `me` reservado | `channels/channels.service.spec.ts` |
| `ChannelsService` | Integration: unicidade do nickname | `channels/channels.service.integration-spec.ts` |
| `ChannelsModule` | Unit: compilação | `channels/channels.module.spec.ts` |

**Dependencies:** none

**Acceptance criteria:**

- `PATCH /channels/me` com dados válidos retorna `200` com os novos valores
- Nickname de outro canal retorna `409 NICKNAME_ALREADY_EXISTS`
- Nickname com maiúscula, espaço ou igual a `me` retorna `400 VALIDATION_ERROR`
- Cadastrar uma conta com e-mail `me@...` gera um canal com nickname diferente de `me`

---

### SI-04.7 — Expor a página pública do canal

**Route:** GET /channels/:nickname, GET /channels/:nickname/videos
**Test Specs:** see `nestjs-project/specs/channel-public-page.plan.md`
**Description:** Visitantes anônimos veem o canal e seus vídeos públicos.

**Technical actions:**

1. Adicionar `GET /channels/:nickname` (`@Public()`) ao `ChannelsController`, declarado depois das rotas `me`
2. Implementar a listagem pública em `ChannelVideosService`: publicados, `public` e `ready`
3. Adicionar `GET /channels/:nickname/videos` (`@Public()`) ao `ChannelVideosController`
4. Regenerar o `openapi.json` versionado (per `openapi-docs-nestjs/TD-02`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `ChannelVideosService` | Integration: filtro de rascunho, unlisted e não pronto | `videos/channel-videos.service.integration-spec.ts` |

**Dependencies:** SI-04.5, SI-04.6

**Acceptance criteria:**

- `GET /channels/:nickname` sem token retorna `200` com `name`, `nickname` e `description`, sem `user_id` nem e-mail
- `GET /channels/:nickname/videos` não traz rascunhos, despublicados, unlisted nem vídeos não prontos
- Nickname inexistente retorna `404 CHANNEL_NOT_FOUND`
- Depois de uma troca de nickname, o endereço novo responde `200` e o antigo `404`

---

## Technical Specifications

### Data Model

#### Category _(new, table `categories`)_

| Field | Type | Constraints |
|-------|------|-------------|
| id | uuid | PK, generated |
| name | varchar(50) | unique, not null |
| position | smallint | not null — ordem de exibição |
| created_at | timestamp | default now() |

Inseridas pela migration, nesta ordem: Música, Jogos, Educação, Entretenimento, Esportes, Notícias, Tecnologia, Outros *(per phase-04-video-channel-management/TD-02)*.

#### Video _(new columns)_

| Field | Type | Constraints |
|-------|------|-------------|
| description | text | nullable |
| category_id | uuid | nullable, FK `categories.id` |
| visibility | enum `public` \| `unlisted` | not null, default `public` |
| published_at | timestamptz | nullable — `null` significa não publicado |
| custom_thumbnail_key | varchar(255) | nullable |

**Relations:** `Video` many-to-one `Category`.
**Indexes:** `(channel_id, published_at)`.
**Notas:** `status` continua descrevendo só o processamento *(per phase-04-video-channel-management/TD-01)*. A thumbnail exibida é `custom_thumbnail_key`, se houver, senão `thumbnail_key`.

#### Channel _(sem mudança de schema)_

`nickname` segue a regra `[a-z0-9_]` *(per phase-02-auth/TD-10)*, até 50 caracteres. `me` é reservado, por causa das rotas `/channels/me`.

### API Contracts

Todos os endpoints novos e o `VideosController` existente usam `@SkipThrottle()` *(per phase-04-video-channel-management/TD-08)*. Paginação: query `page` (inteiro ≥ 1, default 1) e `limit` (1–50, default 20); resposta `{ items, page, limit, total }` *(per phase-04-video-channel-management/TD-06)*.

**OwnerVideo:** `public_id`, `title`, `description`, `category` (`{ id, name }` ou `null`), `visibility`, `status`, `failure_reason`, `published_at`, `duration_seconds`, `width`, `height`, `video_codec`, `audio_codec`, `thumbnail_url`, `created_at`.

#### GET /categories (SI-04.1) — público

**Response 200:** `[{ id, name }]`, ordenado por `position`.

---

#### PATCH /videos/:publicId (SI-04.2)

**Request body** (todos opcionais):
- title: string — 1 a 255 caracteres, não vazio
- description: string ou null — até 5000 caracteres
- category_id: uuid ou null
- visibility: `public` | `unlisted`

**Response 200:** OwnerVideo.

**Error responses:** 400 VALIDATION_ERROR · 400 CATEGORY_NOT_FOUND · 404 VIDEO_NOT_FOUND · 409 VIDEO_NOT_PUBLISHABLE (tirar a categoria de um vídeo publicado)

---

#### GET /videos/:publicId _(existente, SI-04.2)_

**Response 200:** OwnerVideo (ganha `description`, `category`, `visibility`, `published_at`).

---

#### PUT /videos/:publicId/publication (SI-04.3)

**Response 200:** OwnerVideo. Repetir a chamada mantém o `published_at` original.

**Error responses:** 404 VIDEO_NOT_FOUND · 409 VIDEO_NOT_PUBLISHABLE (processamento não concluído, ou sem título ou categoria)

---

#### DELETE /videos/:publicId/publication (SI-04.3)

**Response 200:** OwnerVideo com `published_at: null`. Idempotente.

**Error responses:** 404 VIDEO_NOT_FOUND

---

#### PUT /videos/:publicId/thumbnail (SI-04.4)

**Request body:** `multipart/form-data`, campo `file` — JPEG, PNG ou WebP, até 2 MB, conferido pelo conteúdo do arquivo *(per phase-04-video-channel-management/TD-03)*.

**Response 200:** OwnerVideo.

**Error responses:** 400 VALIDATION_ERROR (sem arquivo ou tipo não aceito) · 404 VIDEO_NOT_FOUND · 413 THUMBNAIL_TOO_LARGE

---

#### GET /channels/me/videos (SI-04.5)

**Response 200:** página de `{ public_id, title, thumbnail_url, status, visibility, published_at, created_at, views_count, likes_count, comments_count }`, do mais novo para o mais antigo. Os três contadores são sempre `0` *(per phase-04-video-channel-management/TD-05)*. `thumbnail_url` é URL assinada *(per phase-04-video-channel-management/TD-04)*.

---

#### GET /channels/me (SI-04.6)

**Response 200:** `{ name, nickname, description }`.

**Error responses:** 404 CHANNEL_NOT_FOUND

---

#### PATCH /channels/me (SI-04.6)

**Request body** (todos opcionais):
- name: string — 1 a 50 caracteres
- nickname: string — `^[a-z0-9_]{1,50}$`, diferente de `me`
- description: string ou null — até 1000 caracteres

**Response 200:** `{ name, nickname, description }`.

**Error responses:** 400 VALIDATION_ERROR · 404 CHANNEL_NOT_FOUND · 409 NICKNAME_ALREADY_EXISTS

---

#### GET /channels/:nickname (SI-04.7) — público

**Response 200:** `{ name, nickname, description }`.

**Error responses:** 404 CHANNEL_NOT_FOUND

---

#### GET /channels/:nickname/videos (SI-04.7) — público

**Response 200:** página de `{ public_id, title, thumbnail_url, duration_seconds, published_at }`, só com vídeos publicados, `visibility: public` e `status: ready`, do publicado mais recentemente para o mais antigo.

**Error responses:** 404 CHANNEL_NOT_FOUND

O endereço é o `nickname` atual; depois de uma troca, o antigo responde 404 até outro canal usá-lo *(per phase-04-video-channel-management/TD-07)*.

### Authorization Matrix

| Endpoint | Anonymous | Authenticated | Owner |
|----------|-----------|---------------|-------|
| GET /categories | ✓ | ✓ | ✓ |
| GET /channels/:nickname | ✓ | ✓ | ✓ |
| GET /channels/:nickname/videos | ✓ | ✓ | ✓ |
| GET, PATCH /channels/me | ✗ | ✓ (o próprio) | ✓ |
| GET /channels/me/videos | ✗ | ✓ (o próprio) | ✓ |
| PATCH /videos/:publicId | ✗ | ✗ | ✓ |
| PUT, DELETE /videos/:publicId/publication | ✗ | ✗ | ✓ |
| PUT /videos/:publicId/thumbnail | ✗ | ✗ | ✓ |

Vídeo de outro canal responde 404 `VIDEO_NOT_FOUND`, como na Fase 03.

### Error Catalog

Formato `{ statusCode, error, message }` *(per phase-02-auth/TD-07)*.

| errorCode | HTTP | Trigger |
|-----------|------|---------|
| CATEGORY_NOT_FOUND | 400 | `category_id` inexistente |
| VIDEO_NOT_PUBLISHABLE | 409 | Publicar sem processamento concluído, título ou categoria; tirar a categoria de um publicado |
| THUMBNAIL_TOO_LARGE | 413 | Thumbnail acima de 2 MB |
| CHANNEL_NOT_FOUND | 404 | Nickname sem canal, ou usuário sem canal |
| NICKNAME_ALREADY_EXISTS | 409 | Nickname em uso por outro canal |

---

## Dependency Map

SI-04.1 (root)
└── SI-04.2 — depends on SI-04.1 (colunas e categorias)
    ├── SI-04.3 — depends on SI-04.2 (VideoEditService)
    ├── SI-04.4 — depends on SI-04.2 (VideoEditService e mapeamento)
    └── SI-04.5 — depends on SI-04.2 (escolha da thumbnail)
SI-04.6 (root, independent)
SI-04.7 — depends on SI-04.5 + SI-04.6

---

## Deliverables

- [ ] SI-04.1 — Criar categorias e o schema de publicação
- [ ] SI-04.2 — Editar informações do vídeo
- [ ] SI-04.3 — Publicar e despublicar vídeo
- [ ] SI-04.4 — Enviar thumbnail customizada
- [ ] SI-04.5 — Listar os vídeos do painel
- [ ] SI-04.6 — Editar o canal
- [ ] SI-04.7 — Expor a página pública do canal

**Full test suites:**

- [ ] Backend tests pass (`cd nestjs-project && docker compose exec nestjs-api npm test -- --runInBand`)
- [ ] E2E tests pass (`cd nestjs-project && docker compose exec nestjs-api npm run test:e2e`)
- [ ] Type check passes (`cd nestjs-project && docker compose exec nestjs-api npx tsc --noEmit`)
- [ ] Lint passes (`cd nestjs-project && docker compose exec nestjs-api npm run lint`)
