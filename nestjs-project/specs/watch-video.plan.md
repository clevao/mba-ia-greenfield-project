---
subproject: backend
runner: jest+supertest
scope: phase-05-video-watch-page
si: SI-05.2
target_file: nestjs-project/test/watch-video.e2e-spec.ts
---

# GET /watch/:publicId — Test Plan

## Application Overview

Qualquer visitante lê os dados de um vídeo publicado e recebe a URL de reprodução.

## Test Scenarios

### 1. Acesso anônimo

**Setup:** `createE2eContext` de `test/support/e2e-app.ts`, com `beforeEach` em `reset`; PostgreSQL, SeaweedFS e Redis reais. Vídeos criados com `seedReadyVideo` (com arquivos) ou `seedVideo` (só a linha), definindo `published_at` e, onde preciso, categoria.

#### 1.1. returns-published-video

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId} sem token, para um vídeo `public` publicado, com descrição e categoria
    - expect: 200 com `public_id`, `title`, `description`, `category` (`id`, `name`), `channel` (`name`, `nickname`), `duration_seconds`, `width`, `height`, `thumbnail_url`, `published_at`, `views_count: 0`, `playback_url` e `playback_expires_at`
    - expect: sem chaves de armazenamento, `status` ou nome do arquivo original

#### 1.2. returns-unlisted-video-by-link

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId} sem token, para um vídeo `unlisted` publicado
    - expect: 200

#### 1.3. hides-unwatchable-videos

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId} para um rascunho, um vídeo pronto não publicado, um publicado em processamento e um `public_id` inexistente
    - expect: 404 com `error: "VIDEO_NOT_FOUND"` em todos
  2. Repetir o rascunho com o token do dono
    - expect: 404 com `error: "VIDEO_NOT_FOUND"`

#### 1.4. serves-playback-url-for-six-hours

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId} de um vídeo com arquivos
    - expect: `playback_expires_at` cerca de 6 horas à frente
  2. Ler a `playback_url` com o cabeçalho `Range: bytes=0-7`
    - expect: 206 com os primeiros 8 bytes do arquivo de reprodução

#### 1.5. is-not-rate-limited

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Doze chamadas seguidas a GET /watch/{publicId}
    - expect: 200 em todas

#### 1.6. reading-does-not-count-a-view

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId} duas vezes
    - expect: `views_count: 0` nas duas e `view_count` 0 no banco
