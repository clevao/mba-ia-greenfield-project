---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.2
target_file: nestjs-project/test/video-edit.e2e-spec.ts
---

# Edição de vídeo — Test Plan

## Application Overview

O dono edita as informações de um vídeo seu.

## Test Scenarios

### 1. Edição pelo dono

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. O `beforeAll` insere as 8 categorias se faltarem (`ON CONFLICT DO NOTHING`), porque os testes de integração recriam o schema com `synchronize`. Os vídeos são semeados direto no banco.

#### 1.1. updates-video-information

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH /videos/{public_id} com `title`, `description`, `category_id` e `visibility: "unlisted"`
    - expect: 200 com os novos valores e `category: { id, name }`
  2. GET /videos/{public_id}
    - expect: os mesmos valores
  3. PATCH só com `title`
    - expect: 200 com `description` e categoria inalteradas

#### 1.2. rejects-invalid-payload

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH com `title: ""`
    - expect: 400 `VALIDATION_ERROR`
  2. PATCH com um campo desconhecido, como `status`
    - expect: 400 `VALIDATION_ERROR` e o vídeo inalterado

#### 1.3. rejects-unknown-category

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH com `category_id` de uuid inexistente
    - expect: 400 `CATEGORY_NOT_FOUND`

#### 1.4. hides-video-of-another-channel

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH em vídeo de outro usuário
    - expect: 404 `VIDEO_NOT_FOUND` e o vídeo inalterado

#### 1.5. keeps-category-of-published-video

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH com `category_id: null` em vídeo com `published_at`
    - expect: 409 `VIDEO_NOT_PUBLISHABLE`
