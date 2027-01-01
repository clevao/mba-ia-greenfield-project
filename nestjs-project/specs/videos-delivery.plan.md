---
subproject: backend
runner: jest+supertest
scope: phase-03-video-upload
si: SI-03.6
target_file: nestjs-project/test/videos-delivery.e2e-spec.ts
---

# Consulta, streaming e download — Test Plan

## Application Overview

O dono consulta o status e os metadados do vídeo e recebe URLs assinadas temporárias para reproduzir o MP4 processado ou baixar o arquivo original.

## Test Scenarios

### 1. Entrega ao dono

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL e SeaweedFS (bucket de teste) reais; `STORAGE_PUBLIC_ENDPOINT` igual ao endereço interno; `beforeEach` limpa as tabelas e o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. O vídeo `ready` é semeado direto no banco, com o original e o MP4 de reprodução (conteúdos diferentes) e a thumbnail gravados no bucket, sem depender do worker.

#### 1.1. returns-status-and-metadata

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. GET /videos/{public_id} de um vídeo `ready`, pelo dono
    - expect: 200 com `title`, `status: "ready"`, duração, dimensões, codecs e `thumbnail_url` que baixa a thumbnail
    - expect: a resposta não expõe `upload_id` nem chaves do armazenamento
  2. GET /videos/{public_id} de um vídeo `draft`
    - expect: 200 com `status: "draft"` e metadados e `thumbnail_url` nulos

#### 1.2. streams-with-range

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. GET /videos/{public_id}/stream pelo dono
    - expect: 200 com `url` e `expires_at`
  2. GET na `url` com `Range: bytes=0-99`
    - expect: 206 com os 100 primeiros bytes do MP4 de reprodução

#### 1.3. downloads-original-as-attachment

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. GET /videos/{public_id}/download pelo dono
    - expect: 200 com `url` e `expires_at`
  2. GET na `url`
    - expect: `Content-Disposition: attachment` com o nome original e o conteúdo do arquivo original

#### 1.4. rejects-delivery-before-ready

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. GET stream e download de vídeos em `draft`, `processing` e `failed`
    - expect: 409 com `error: "VIDEO_NOT_READY"` em todos

#### 1.5. requires-authentication

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. GET /videos/{public_id}, stream e download sem token
    - expect: 401 nas três

#### 1.6. hides-video-from-other-users

**Covers AC:** #6
**Source:** auto
**Last sync:** 2027-01-01T14:47:07Z

**Steps:**
  1. Outro usuário autenticado chama os três endpoints
    - expect: 404 com `error: "VIDEO_NOT_FOUND"`
  2. O dono chama GET /videos/{public_id} com um identificador inexistente
    - expect: 404 com `error: "VIDEO_NOT_FOUND"`
