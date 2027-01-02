---
subproject: backend
runner: jest+supertest
scope: phase-05-video-watch-page
si: SI-05.4
target_file: nestjs-project/test/watch-views.e2e-spec.ts
---

# POST /watch/:publicId/views — Test Plan

## Application Overview

Conta a visualização quando a reprodução começa, ignorando repetições do mesmo visitante por 1 hora.

## Test Scenarios

### 1. Contagem

**Setup:** `createE2eContext` com `reset` em `beforeEach`; Redis real. Cada teste cria o próprio vídeo publicado com `seedVideo`: o `public_id` aleatório isola as chaves do Redis, que o `reset` não apaga. O total é conferido na coluna `view_count`.

#### 1.1. counts-a-view

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. POST /watch/{publicId}/views com `X-Viewer-Id: visitante-1`, sem token
    - expect: 204 sem corpo
    - expect: `view_count` 1 e `views_count: 1` em GET /watch/{publicId}

#### 1.2. ignores-repeated-view

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Dois POST com o mesmo `X-Viewer-Id`
    - expect: 204 nos dois e `view_count` 1
    - expect: a chave `{QUEUE_PREFIX}:view:{public_id}:{viewer_id}` tem TTL entre 1 e 3600 segundos

#### 1.3. counts-another-viewer

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. POST com `visitante-1` e depois com `visitante-2`
    - expect: `view_count` 2

#### 1.4. rejects-invalid-viewer-id

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. POST sem o cabeçalho, com 65 caracteres e com `a:b`
    - expect: 400 com `error: "VALIDATION_ERROR"` em todos
    - expect: `view_count` 0

#### 1.5. hides-unwatchable-videos

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. POST com `X-Viewer-Id` válido para um vídeo não publicado
    - expect: 404 com `error: "VIDEO_NOT_FOUND"` e `view_count` 0

#### 1.6. shows-total-in-dashboard

**Covers AC:** #6
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Criar o dono com `createUser`, contar duas visualizações de visitantes diferentes e chamar GET /channels/me/videos com o token
    - expect: o item do vídeo tem `views_count: 2`
