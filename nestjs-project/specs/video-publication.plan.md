---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.3
target_file: nestjs-project/test/video-publication.e2e-spec.ts
---

# Publicação de vídeo — Test Plan

## Application Overview

O dono publica um rascunho e pode voltar atrás.

## Test Scenarios

### 1. Publicação

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. O `beforeAll` insere as 8 categorias se faltarem (`ON CONFLICT DO NOTHING`), porque os testes de integração recriam o schema com `synchronize`. Os vídeos são semeados direto no banco.

#### 1.1. publishes-ready-video

**Covers AC:** #1, #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT /videos/{public_id}/publication em vídeo `ready` com título e categoria
    - expect: 200 com `published_at` preenchido
  2. Repetir o PUT
    - expect: 200 com o mesmo `published_at`

#### 1.2. refuses-unpublishable-video

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PUT em vídeo `processing`
    - expect: 409 `VIDEO_NOT_PUBLISHABLE`
  2. PUT em vídeo `ready` sem categoria
    - expect: 409 `VIDEO_NOT_PUBLISHABLE` e `published_at` nulo

#### 1.3. unpublishes-video

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. DELETE /videos/{public_id}/publication em vídeo publicado
    - expect: 200 com `published_at: null`
  2. Repetir o DELETE
    - expect: 200
