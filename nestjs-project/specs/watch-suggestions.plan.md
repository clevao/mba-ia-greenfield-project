---
subproject: backend
runner: jest+supertest
scope: phase-05-video-watch-page
si: SI-05.5
target_file: nestjs-project/test/watch-suggestions.e2e-spec.ts
---

# GET /watch/:publicId/suggestions — Test Plan

## Application Overview

Lista vídeos da mesma categoria para a barra lateral.

## Test Scenarios

### 1. Sugestões

**Setup:** `createE2eContext` com `reset` em `beforeEach` (as categorias já vêm semeadas); vídeos criados com `seedVideo`, com `category_id` e `published_at` explícitos.

#### 1.1. lists-newest-twelve

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Criar 14 vídeos publicados na categoria, além do atual, e chamar GET /watch/{publicId}/suggestions sem token
    - expect: 200 com 12 itens, do `published_at` mais recente para o mais antigo
    - expect: cada item tem `public_id`, `title`, `thumbnail_url`, `duration_seconds`, `published_at`, `views_count` e `channel`

#### 1.2. excludes-ineligible-videos

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Com um vídeo elegível, um `unlisted`, um rascunho, um não publicado, um em processamento e um de outra categoria, pedir as sugestões
    - expect: só o elegível, sem o vídeo atual

#### 1.3. returns-empty-list

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Pedir as sugestões de um vídeo sem outro na categoria
    - expect: 200 com `items: []`

#### 1.4. hides-unwatchable-current-video

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Pedir as sugestões de um vídeo não publicado
    - expect: 404 com `error: "VIDEO_NOT_FOUND"`

#### 1.5. openapi-lists-watch-routes

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Ler `openapi.json` do subprojeto
    - expect: `paths` contém `/watch/{publicId}`, `/watch/{publicId}/download`, `/watch/{publicId}/views` e `/watch/{publicId}/suggestions`
