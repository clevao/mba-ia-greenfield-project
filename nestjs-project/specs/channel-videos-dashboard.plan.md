---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.5
target_file: nestjs-project/test/channel-videos-dashboard.e2e-spec.ts
---

# Painel de vídeos — Test Plan

## Application Overview

O dono lista todos os vídeos do seu canal.

## Test Scenarios

### 1. Listagem do painel

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. Dois canais, com vídeos em rascunho, falhos e publicados, semeados direto no banco.

#### 1.1. lists-own-videos

**Covers AC:** #1, #2
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/me/videos
    - expect: 200 com `{ items, page: 1, limit: 20, total }`, do mais novo para o mais antigo, só do próprio canal, incluindo rascunhos e falhos
    - expect: cada item com `views_count`, `likes_count` e `comments_count` iguais a 0
  2. GET /channels/me/videos?page=2&limit=2
    - expect: a segunda fatia, com o mesmo `total`

#### 1.2. rejects-invalid-pagination

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET com `limit=51` e depois com `page=0`
    - expect: 400 `VALIDATION_ERROR` nos dois

#### 1.3. requires-authentication

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/me/videos sem token
    - expect: 401
