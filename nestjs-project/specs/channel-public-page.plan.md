---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.7
target_file: nestjs-project/test/channel-public-page.e2e-spec.ts
---

# Página pública do canal — Test Plan

## Application Overview

Visitantes anônimos veem o canal e seus vídeos públicos.

## Test Scenarios

### 1. Acesso anônimo

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. Vídeos semeados direto no banco: um público publicado, um unlisted, um rascunho, um despublicado e um publicado não `ready`.

#### 1.1. shows-channel

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/{nickname} sem token
    - expect: 200 só com `name`, `nickname` e `description`

#### 1.2. lists-only-public-videos

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/{nickname}/videos sem token
    - expect: 200 com um único item, o público publicado, e `total: 1`

#### 1.3. returns-not-found

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/inexistente e /channels/inexistente/videos
    - expect: 404 `CHANNEL_NOT_FOUND` nos dois

#### 1.4. follows-nickname-change

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH /channels/me trocando o nickname; depois GET no endereço novo e no antigo
    - expect: 200 no novo e 404 no antigo
