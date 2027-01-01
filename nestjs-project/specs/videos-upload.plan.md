---
subproject: backend
runner: jest+supertest
scope: phase-03-video-upload
si: SI-03.4
target_file: nestjs-project/test/videos-upload.e2e-spec.ts
---

# Upload de vídeos — Test Plan

## Application Overview

O usuário autenticado inicia o upload e a API cria um rascunho e devolve URLs assinadas. O cliente envia as partes direto ao armazenamento e conclui o upload, que coloca o vídeo em `processing` e publica o job `video.process`.

## Test Scenarios

### 1. Upload

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL, SeaweedFS (bucket de teste) e Redis reais, sem worker em execução; `STORAGE_PUBLIC_ENDPOINT` igual ao endereço interno e parte de 5 MiB; `beforeEach` limpa as tabelas (incluindo `videos`, antes de `channels`), a fila e o `ThrottlerStorage`; usuários criados por registro, confirmação e login, como em `auth.e2e-spec.ts`.

#### 1.1. creates-draft-and-returns-part-urls

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. POST /videos com `filename: "aula.mp4"`, `content_type: "video/mp4"`, `size_bytes` de 11 MiB
    - expect: 201 com `public_id` de 11 caracteres, `status: "draft"`, `part_size` de 5 MiB, `part_count: 3`, 3 itens em `parts` e `expires_at`
    - expect: um registro em `videos` no canal do usuário, com `title: "aula"` e status `draft`
  2. DELETE /videos/{public_id}/upload
    - expect: 204, e o registro deixa de existir
  3. POST /videos com o corpo sem `filename`
    - expect: 400 e nenhum registro criado
  4. POST /videos sem token
    - expect: 401

#### 1.2. rejects-unsupported-format

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. POST /videos com `filename: "aula.avi"`, `content_type: "video/x-msvideo"`
    - expect: 415 com `error: "UNSUPPORTED_VIDEO_FORMAT"`
    - expect: nenhum registro em `videos`

#### 1.3. rejects-too-large-file

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. POST /videos com `size_bytes: 10737418241`
    - expect: 413 com `error: "VIDEO_TOO_LARGE"`
    - expect: nenhum registro em `videos`

#### 1.4. resumes-interrupted-upload

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Criar o upload de 11 MiB e enviar apenas a parte 1 pela URL assinada
    - expect: o armazenamento responde 200 com `ETag`
  2. GET /videos/{public_id}/upload/parts
    - expect: 200 com exatamente a parte 1, seu `etag` e `size_bytes`
  3. POST /videos/{public_id}/upload/part-urls com `part_numbers: [2, 3]`
    - expect: 200 com URLs novas para as partes 2 e 3
    - expect: o envio das partes 2 e 3 por essas URLs funciona

#### 1.5. completes-upload-and-queues-processing

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Criar o upload e enviar as 3 partes
  2. POST /videos/{public_id}/upload/complete com os `part_number` e `etag`
    - expect: 202 com `status: "processing"`
    - expect: o objeto armazenado tem o tamanho declarado e `upload_id` fica nulo
    - expect: um job `video.process` com o `videoId`
  3. GET /videos/{public_id}/upload/parts
    - expect: 409 com `error: "INVALID_UPLOAD_STATE"`

#### 1.6. rejects-incomplete-upload

**Covers AC:** #6
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Criar o upload de 3 partes e enviar apenas 2
  2. POST /videos/{public_id}/upload/complete com 3 partes, sendo a terceira com `etag` inventado
    - expect: 409 com `error: "UPLOAD_INCOMPLETE"`
    - expect: o vídeo continua `draft` e nenhum job é criado

#### 1.7. concurrent-completion-creates-one-job

**Covers AC:** #7
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Criar o upload, enviar as 3 partes e disparar duas conclusões em paralelo
    - expect: uma resposta 202 e outra 409
    - expect: um único job `video.process`

#### 1.8. hides-video-from-other-users

**Covers AC:** #8
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. O usuário A cria um upload; o usuário B chama parts, part-urls, complete e DELETE com o `public_id` de A
    - expect: 404 com `error: "VIDEO_NOT_FOUND"` em todas
    - expect: o vídeo de A continua `draft`

#### 1.9. video-endpoints-are-not-throttled

**Covers AC:** #9
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Fazer 15 chamadas seguidas a POST /videos com o mesmo usuário
    - expect: todas retornam 201, nenhuma 429
