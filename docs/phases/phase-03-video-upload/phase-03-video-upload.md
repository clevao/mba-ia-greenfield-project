---
kind: phase
name: phase-03-video-upload
test_specs_aware: true
sources_mtime:
  docs/phases/phase-03-video-upload/context.md: "2027-01-01T11:30:00.790931600-03:00"
  docs/decisions/technical-decisions-phase-03-video-upload.md: "2027-01-01T11:24:52.011611900-03:00"
  docs/decisions/technical-decisions-openapi-docs-nestjs.md: "2026-12-31T17:44:08.400139600-03:00"
---

# Phase 03 — Upload e Processamento de Vídeos

## Objective

Deliver, in the backend only, upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance, with automatic draft pre-registration, processamento automático (duração, metadados, thumbnail), URL única por vídeo, reprodução via streaming and download, so that upload, processing and streaming work with unique URLs.

---

## Step Implementations

### SI-03.1 — Preparar armazenamento, fila e configuração

**Description:** Infraestrutura que os demais passos usam: SeaweedFS, Redis, dependências e variáveis de ambiente.

**Technical actions:**

1. Adicionar os serviços `storage` (SeaweedFS com API S3 na porta `8333`, com credenciais) e `redis` ao `nestjs-project/compose.yaml`, com healthcheck e volume (per `phase-03-video-upload/TD-01`, `phase-03-video-upload/TD-02`)
2. Instalar `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `bullmq` e `@nestjs/bullmq`, consultando a documentação das versões via context7
3. Criar `src/config/storage.config.ts` e `src/config/queue.config.ts` com `registerAs`, com `STORAGE_ENDPOINT` (`http://storage:8333`), `STORAGE_PUBLIC_ENDPOINT` (endereço usado nas URLs assinadas; `http://localhost:8333` em desenvolvimento, porque o cliente está fora do Docker), credenciais, bucket, tamanho da parte (padrão 100 MiB, mínimo 5 MiB), validade das URLs (3600 s), `REDIS_HOST=redis` e `REDIS_PORT`
4. Validar as variáveis em `env.validation.ts` e documentá-las no `.env.example`
5. Registrar `BullModule.forRootAsync` no `AppModule`, lendo `queueConfig`

**Tests:** _(empty — Infra)_

**Dependencies:** none

**Acceptance criteria:**

- `docker compose ps` mostra `storage` e `redis` em execução
- A aplicação falha na inicialização quando falta uma credencial de armazenamento obrigatória

---

### SI-03.2 — Implementar o serviço de armazenamento

**Description:** Único ponto de acesso ao armazenamento S3, para vídeos e thumbnails.

**Technical actions:**

1. Criar `src/storage/storage.module.ts` e `storage.service.ts` com dois clientes S3: um no endereço interno para as operações e outro no público apenas para assinar URLs (per `phase-03-video-upload/TD-01`)
2. Implementar o multipart: criar, assinar partes, listar partes, concluir e abortar (per `phase-03-video-upload/TD-03`)
3. Implementar URL assinada de leitura (com `Content-Disposition` opcional), envio e download de arquivos em stream, consulta de tamanho e remoção (per `phase-03-video-upload/TD-05`)
4. Garantir na inicialização que o bucket existe, com CORS que exponha o header `ETag`
5. Configurar os testes para usar o mesmo SeaweedFS com um bucket de teste separado (per `phase-03-video-upload/TD-01`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `StorageModule` | Unit: compilation test | `src/storage/storage.module.spec.ts` |
| `StorageService` | Integration: multipart assinado de ~11 MiB (3 partes de 5 MiB), download com `Range`, abort | `src/storage/storage.service.integration-spec.ts` |

**Dependencies:** SI-03.1 — serviço `storage` e configuração

**Acceptance criteria:**

- Um arquivo enviado em 3 partes por URLs assinadas e concluído tem o mesmo tamanho e conteúdo do original
- Uma requisição com `Range` a uma URL de leitura retorna `206` com o trecho pedido
- Uma URL de leitura expirada é recusada pelo armazenamento
- Depois do abort, o upload não aceita a conclusão

---

### SI-03.3 — Criar a entidade Video

**Description:** Modelo de dados do vídeo, com rascunho, status e identificador público.

**Technical actions:**

1. Criar `src/videos/entities/video.entity.ts` conforme o Data Model e a relação um-para-muitos em `Channel`
2. Gerar a migration em `src/database/migrations/` com os índices listados no Data Model
3. Criar `src/videos/public-id.util.ts`: 11 caracteres seguros para URL a partir de `crypto.randomBytes`, com nova tentativa em caso de colisão sem abortar a transação (per `phase-03-video-upload/TD-07`)
4. Expor em `ChannelsService` a busca do canal pelo `user_id`
5. Criar `VideosModule` com `TypeOrmModule.forFeature([Video])` e registrá-lo no `AppModule`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `Video` | Integration: constraints, defaults, unicidade de `public_id` | `src/videos/entities/video.entity.integration-spec.ts` |
| `generatePublicId` | Unit: tamanho e alfabeto | `src/videos/public-id.util.spec.ts` |
| `VideosModule` | Unit: compilation test | `src/videos/videos.module.spec.ts` |

**Dependencies:** none

**Acceptance criteria:**

- A migration aplica e reverte sem erro
- Gravar dois vídeos com o mesmo `public_id` viola a restrição de unicidade
- Um vídeo gravado sem status fica com `draft`

---

### SI-03.4 — Implementar o upload com pré-cadastro em rascunho

**Route:** POST /videos, GET /videos/{publicId}/upload/parts, POST /videos/{publicId}/upload/part-urls, POST /videos/{publicId}/upload/complete, DELETE /videos/{publicId}/upload
**Test Specs:** see `nestjs-project/specs/videos-upload.plan.md`
**Authorization:** Authenticated (POST /videos); Owner (demais)

**Description:** Fluxo em que o cliente envia o arquivo direto ao armazenamento e a API só coordena.

**Technical actions:**

1. Criar os DTOs em `src/videos/dto/` com as Validation Rules e as exceções do Error Catalog em `domain.exception.ts`
2. Implementar em `VideoUploadService` a criação: valida formato e tamanho antes de qualquer envio, grava o rascunho, abre o multipart e devolve as URLs (per `phase-03-video-upload/TD-03`)
3. Implementar consulta de partes, renovação de URLs e abort, sempre restritos ao canal do usuário
4. Implementar a conclusão: conferir partes e tamanho armazenado, mudar `draft` → `processing` com atualização condicional e publicar `video.process`; se a publicação falhar, marcar `failed` (per `phase-03-video-upload/TD-02`)
5. Criar `VideosController` com `@SkipThrottle()` e decorators OpenAPI, e atualizar o `openapi.json`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `VideoUploadService` | Unit: formato, tamanho, posse, estado, falha na publicação | `src/videos/video-upload.service.spec.ts` |
| `VideoUploadService` | Integration: banco, armazenamento e fila reais | `src/videos/video-upload.service.integration-spec.ts` |

**Dependencies:** SI-03.2 — operações multipart; SI-03.3 — entidade

**Acceptance criteria:**

- `POST /videos` com arquivo `.mp4` válido retorna `201` com `public_id`, `status: draft` e as URLs das partes
- `POST /videos` com `.avi` retorna `415` `UNSUPPORTED_VIDEO_FORMAT` e nada é gravado
- `POST /videos` com `size_bytes` acima de 10 GiB retorna `413` `VIDEO_TOO_LARGE`
- `GET /videos/{publicId}/upload/parts` lista as partes já enviadas, permitindo retomar
- Concluir com todas as partes retorna `202` com `status: processing` e cria um job
- Concluir com parte faltando retorna `409` `UPLOAD_INCOMPLETE`
- Duas conclusões simultâneas geram um único job
- Operar sobre o vídeo de outro usuário retorna `404` `VIDEO_NOT_FOUND`
- Mais de 10 chamadas por minuto aos endpoints de vídeo não retornam `429`

---

### SI-03.5 — Processar o vídeo no worker

**Description:** Processo separado que extrai metadados, prepara o MP4 de reprodução e gera a thumbnail.

**Technical actions:**

1. Instalar `ffmpeg` no `Dockerfile.dev`
2. Criar `src/worker.ts`, `src/worker.module.ts`, o script `start:worker` e o serviço `video-worker` no `compose.yaml`, com a mesma imagem (per `phase-03-video-upload/TD-06`)
3. Criar `src/videos/processing/ffmpeg.service.ts` chamando `ffprobe` e `ffmpeg` como processos filhos com argumentos em lista, sem shell
4. Criar `VideoProcessor`: baixa o original para um diretório temporário, executa o Processing de `video.process`, envia os resultados, marca `ready` e apaga os temporários (per `phase-03-video-upload/TD-04`)
5. Tratar falhas: arquivo inválido vai direto a `failed`; erro transitório tem 3 tentativas com backoff

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `FfmpegService` | Integration: `ffmpeg` real com vídeos curtos gerados no teste | `src/videos/processing/ffmpeg.service.integration-spec.ts` |
| `VideoProcessor` | Unit: remux vs. transcode, falha definitiva vs. transitória | `src/videos/processing/video.processor.spec.ts` |
| `VideoProcessor` | Integration: banco e armazenamento reais | `src/videos/processing/video.processor.integration-spec.ts` |
| `WorkerModule` | Unit: compilation test | `src/worker.module.spec.ts` |

**Dependencies:** SI-03.4 — publica o job `video.process`

**Acceptance criteria:**

- Um MP4 H.264/AAC processado termina `ready` com duração, dimensões, codecs e thumbnail
- Um WebM termina `ready` com um MP4 H.264/AAC de reprodução
- O MP4 de reprodução tem o índice (`moov`) no início do arquivo
- Um arquivo que não é vídeo termina `failed` com `failure_reason`, mantendo o registro e o original
- Processar o mesmo job duas vezes deixa o mesmo resultado
- O original permanece inalterado no armazenamento

---

### SI-03.6 — Expor consulta, streaming e download

**Route:** GET /videos/{publicId}, GET /videos/{publicId}/stream, GET /videos/{publicId}/download
**Test Specs:** see `nestjs-project/specs/videos-delivery.plan.md`
**Authorization:** Owner

**Description:** Entrega ao dono o status do vídeo e URLs temporárias de reprodução e download.

**Technical actions:**

1. Implementar `VideoDeliveryService` com a busca restrita ao canal do usuário
2. Gerar a URL de `thumbnail_url` e a de reprodução do `playback_key` (per `phase-03-video-upload/TD-05`)
3. Gerar a URL de download do `original_key` com `Content-Disposition: attachment` e o nome original sanitizado
4. Adicionar os três endpoints ao `VideosController`, com decorators OpenAPI, e atualizar o `openapi.json`

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `VideoDeliveryService` | Unit: posse e estado | `src/videos/video-delivery.service.spec.ts` |
| `VideoDeliveryService` | Integration: banco e armazenamento reais | `src/videos/video-delivery.service.integration-spec.ts` |

**Dependencies:** SI-03.4 — controller e vídeos criados

**Acceptance criteria:**

- `GET /videos/{publicId}` do dono retorna `200` com status e metadados
- `GET /videos/{publicId}/stream` de vídeo `ready` retorna uma URL que responde `206` a `Range`
- `GET /videos/{publicId}/download` retorna uma URL que baixa o original como anexo
- Stream ou download antes de `ready` retorna `409` `VIDEO_NOT_READY`
- Requisição sem token retorna `401`
- Outro usuário autenticado recebe `404` `VIDEO_NOT_FOUND`

---

### SI-03.7 — Limpar uploads abandonados

**Description:** Remove rascunhos cujo upload não foi concluído, para não acumular partes no armazenamento.

**Technical actions:**

1. Registrar no worker o job repetido `uploads.cleanup`, de hora em hora (per `phase-03-video-upload/TD-02`)
2. Criar `UploadCleanupProcessor`: aborta o multipart e remove rascunhos com mais de 24 horas (per `phase-03-video-upload/TD-03`)

**Tests:**

| Artifact | Layer | Test file |
|----------|-------|-----------|
| `UploadCleanupProcessor` | Integration: banco e armazenamento reais | `src/videos/processing/upload-cleanup.processor.integration-spec.ts` |

**Dependencies:** SI-03.5 — worker

**Acceptance criteria:**

- Um rascunho com mais de 24 horas é removido e seu multipart abortado
- Rascunhos recentes e vídeos em outros status não são alterados

---

## Technical Specifications

### Data Model

#### Video

| Field | Type | Constraints |
|-------|------|-------------|
| id | uuid | PK, generated |
| public_id | varchar(11) | unique, not null — random, URL-safe, from `crypto.randomBytes` (per phase-03-video-upload/TD-07) |
| channel_id | uuid | FK → channels.id, not null |
| title | varchar(255) | not null — starts as the file name without extension |
| status | enum `draft`, `processing`, `ready`, `failed` | not null, default `draft` |
| failure_reason | varchar(255) | nullable |
| original_filename | varchar(255) | not null |
| content_type | varchar(100) | not null |
| size_bytes | bigint | not null |
| upload_id | text | nullable — S3 multipart upload id, cleared on completion |
| original_key | varchar(255) | not null — `videos/{id}/original` |
| playback_key | varchar(255) | nullable — `videos/{id}/playback.mp4` |
| thumbnail_key | varchar(255) | nullable — `videos/{id}/thumbnail.jpg` |
| duration_seconds | numeric(10,3) | nullable |
| width | integer | nullable |
| height | integer | nullable |
| video_codec | varchar(50) | nullable |
| audio_codec | varchar(50) | nullable |
| created_at | timestamp | default now() |
| updated_at | timestamp | default now() |

**Relations:** `Channel` has many `Video` (one-to-many)
**Indexes:** unique on `public_id`; index on `channel_id`; index on (`status`, `created_at`)
**Status flow:** `draft` (upload in progress) → `processing` → `ready` or `failed`. Publication and visibility belong to Phase 04.

### API Contracts

All endpoints require `Authorization: Bearer <access token>` and act only on videos of the caller's channel. The video controller is exempt from the request throttler: `ThrottlerGuard` is registered as `APP_GUARD` (10 requests per minute), which applies to the whole application.

#### POST /videos (SI-03.4)

**Request headers:**
- Content-Type: application/json

**Request body:**
- filename: string, required
- content_type: string, required
- size_bytes: integer, required

**Response 201:**
- public_id: string
- status: `draft`
- part_size: integer (bytes)
- part_count: integer
- parts: array of `{ part_number, url }` — presigned PUT URLs
- expires_at: string (ISO-8601)

**Error responses:**
- 415 UNSUPPORTED_VIDEO_FORMAT: format outside MP4, MOV, MKV, WebM
- 413 VIDEO_TOO_LARGE: `size_bytes` above 10 GiB
- 400 validation error

---

#### GET /videos/{publicId}/upload/parts (SI-03.4)

**Response 200:**
- parts: array of `{ part_number, etag, size_bytes }` already stored

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 INVALID_UPLOAD_STATE: video is not `draft`

---

#### POST /videos/{publicId}/upload/part-urls (SI-03.4)

**Request body:**
- part_numbers: integer[], required

**Response 200:**
- parts: array of `{ part_number, url }`
- expires_at: string (ISO-8601)

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 INVALID_UPLOAD_STATE
- 400 validation error

---

#### POST /videos/{publicId}/upload/complete (SI-03.4)

**Request body:**
- parts: array of `{ part_number, etag }`, required

**Response 202:**
- public_id: string
- status: `processing`

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 INVALID_UPLOAD_STATE
- 409 UPLOAD_INCOMPLETE: missing parts, wrong ETag, or stored size different from `size_bytes`

---

#### DELETE /videos/{publicId}/upload (SI-03.4)

**Response 204:** No content. Aborts the multipart upload and removes the draft.

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 INVALID_UPLOAD_STATE

---

#### GET /videos/{publicId} (SI-03.6)

**Response 200:**
- public_id, title: string
- status: `draft` | `processing` | `ready` | `failed`
- failure_reason: string | null
- duration_seconds, width, height: number | null
- video_codec, audio_codec: string | null
- thumbnail_url: string | null — presigned GET
- created_at: string

**Error responses:**
- 404 VIDEO_NOT_FOUND

---

#### GET /videos/{publicId}/stream (SI-03.6)

**Response 200:**
- url: string — presigned GET of the playback MP4; storage serves Range requests
- expires_at: string

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 VIDEO_NOT_READY

---

#### GET /videos/{publicId}/download (SI-03.6)

**Response 200:**
- url: string — presigned GET of the original file, with `Content-Disposition: attachment`
- expires_at: string

**Error responses:**
- 404 VIDEO_NOT_FOUND
- 409 VIDEO_NOT_READY

---

#### Validation Rules — videos

- `filename`: required, 1–255 characters, extension `.mp4`, `.mov`, `.mkv` or `.webm`
- `content_type`: `video/mp4`, `video/quicktime`, `video/x-matroska` or `video/webm`
- `size_bytes`: integer from 1 to 10737418240
- `part_numbers`: 1 to 100 items, each between 1 and `part_count`
- `parts`: exactly `part_count` items, ascending `part_number`

### Authorization Matrix

| Endpoint | Anonymous | Authenticated | Owner |
|----------|-----------|---------------|-------|
| POST /videos | ✗ | ✓ | ✓ |
| GET /videos/{publicId} | ✗ | ✗ | ✓ |
| GET /videos/{publicId}/upload/parts | ✗ | ✗ | ✓ |
| POST /videos/{publicId}/upload/part-urls | ✗ | ✗ | ✓ |
| POST /videos/{publicId}/upload/complete | ✗ | ✗ | ✓ |
| DELETE /videos/{publicId}/upload | ✗ | ✗ | ✓ |
| GET /videos/{publicId}/stream | ✗ | ✗ | ✓ |
| GET /videos/{publicId}/download | ✗ | ✗ | ✓ |

An authenticated user who is not the owner receives 404 VIDEO_NOT_FOUND, so the existence of a video is not revealed.

### Error Catalog

Response shape inherited from phase-02-auth/TD-07: `{ statusCode, error, message }`.

| errorCode | HTTP | Trigger |
|-----------|------|---------|
| VIDEO_NOT_FOUND | 404 | Unknown `publicId`, or the video belongs to another channel |
| UNSUPPORTED_VIDEO_FORMAT | 415 | Extension or content type outside the accepted list |
| VIDEO_TOO_LARGE | 413 | Declared size above 10 GiB |
| INVALID_UPLOAD_STATE | 409 | Upload operation on a video that is not `draft` |
| UPLOAD_INCOMPLETE | 409 | Completion with missing or mismatched parts, or stored size different from the declared one |
| VIDEO_NOT_READY | 409 | Stream or download before `status` is `ready` |

### Events/Messages

#### video.process

**Payload:**

```json
{ "videoId": "uuid" }
```

**Producer:** `VideoUploadService` (per `phase-03-video-upload/TD-02`)
**Consumer:** `VideoProcessor` in the worker container (per `phase-03-video-upload/TD-06`)
**Trigger:** multipart upload completed
**Delivery semantics:** at-least-once; job id = `videoId`; 3 attempts with exponential backoff; processing must be safe to repeat

**Processing (per `phase-03-video-upload/TD-04`):** read metadata with `ffprobe`; H.264 video with AAC or no audio is remuxed to MP4 with faststart, anything else is transcoded to H.264/AAC; one JPEG frame at 10% of the duration becomes the thumbnail. An invalid video fails at once, without retries. After the last attempt the video is `failed` with `failure_reason`, and the draft and original file are kept.

#### uploads.cleanup

**Payload:**

```json
{}
```

**Producer:** job scheduler in the worker (per `phase-03-video-upload/TD-02`)
**Consumer:** `UploadCleanupProcessor` (per `phase-03-video-upload/TD-06`)
**Trigger:** every hour
**Delivery semantics:** best-effort; aborts multipart uploads of `draft` videos older than 24 hours and removes the draft (per `phase-03-video-upload/TD-03`)

---

## Dependency Map

SI-03.1 (root)
└── SI-03.2 — depends on SI-03.1 (storage service and config)
SI-03.3 (root, independent)
└── SI-03.4 — depends on SI-03.2 + SI-03.3 (multipart operations and entity)
    ├── SI-03.5 — depends on SI-03.4 (consumes the published job)
    │   └── SI-03.7 — depends on SI-03.5 (runs in the worker)
    └── SI-03.6 — depends on SI-03.4 (controller and videos exist)

---

## Deliverables

- [ ] SI-03.1 — Preparar armazenamento, fila e configuração
- [ ] SI-03.2 — Implementar o serviço de armazenamento
- [ ] SI-03.3 — Criar a entidade Video
- [ ] SI-03.4 — Implementar o upload com pré-cadastro em rascunho
- [ ] SI-03.5 — Processar o vídeo no worker
- [ ] SI-03.6 — Expor consulta, streaming e download
- [ ] SI-03.7 — Limpar uploads abandonados

**Full test suites:**

- [ ] Backend tests pass (`cd nestjs-project && docker compose exec nestjs-api npm test -- --runInBand`)
- [ ] E2E tests pass (`cd nestjs-project && docker compose exec nestjs-api npm run test:e2e`)
- [ ] Type/compilation checks pass (`cd nestjs-project && docker compose exec nestjs-api npx tsc --noEmit`)
- [ ] Lint passes (`cd nestjs-project && docker compose exec nestjs-api npm run lint`)
- [ ] Upload de um arquivo próximo de 10 GB conferido manualmente
