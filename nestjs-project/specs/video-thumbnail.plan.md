---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.4
target_file: nestjs-project/test/video-thumbnail.e2e-spec.ts
---

# Thumbnail customizada — Test Plan

## Application Overview

O dono substitui a thumbnail gerada por uma imagem sua.

## Test Scenarios

### 1. Envio da imagem

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. `STORAGE_PUBLIC_ENDPOINT` igual ao endereço interno; vídeos semeados direto no banco; imagens montadas no próprio teste, com os bytes de assinatura corretos.

#### 1.1. replaces-thumbnail

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT /videos/{public_id}/thumbnail com um PNG válido no campo `file`
    - expect: 200 e o GET no `thumbnail_url` devolve os mesmos bytes
  2. Enviar um JPEG em seguida
    - expect: `thumbnail_url` devolve o JPEG e o objeto PNG não existe mais no bucket

#### 1.2. rejects-invalid-files

**Covers AC:** #2, #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT com um arquivo de texto declarado como `image/png`
    - expect: 400 `VALIDATION_ERROR`
  2. PUT sem arquivo
    - expect: 400 `VALIDATION_ERROR`

#### 1.3. rejects-large-file

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT com um PNG de 2 MB mais 1 byte
    - expect: 413 com `error: "THUMBNAIL_TOO_LARGE"`

#### 1.4. survives-processing

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT com um PNG em vídeo `processing`; depois gravar `status: ready` e `thumbnail_key` como o worker faz
    - expect: GET /videos/{public_id} entrega em `thumbnail_url` a imagem enviada
