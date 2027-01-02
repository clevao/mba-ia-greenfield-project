---
subproject: backend
runner: jest+supertest
scope: phase-05-video-watch-page
si: SI-05.3
target_file: nestjs-project/test/watch-download.e2e-spec.ts
---

# GET /watch/:publicId/download — Test Plan

## Application Overview

Qualquer visitante baixa o arquivo original de um vídeo publicado.

## Test Scenarios

### 1. Download anônimo

**Setup:** `createE2eContext` com `reset` em `beforeEach`; vídeo criado com `seedReadyVideo` e publicado.

#### 1.1. returns-download-url

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId}/download sem token, para um vídeo `public` e para um `unlisted`
    - expect: 200 com `url` e `expires_at` cerca de 1 hora à frente

#### 1.2. downloads-original-as-attachment

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. Definir `original_filename` como `pasta/minha aula.mp4`, pedir o download e ler a `url`
    - expect: o conteúdo é o do arquivo original
    - expect: `Content-Disposition` é `attachment` e o nome não tem `/`

#### 1.3. hides-unwatchable-videos

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-02T14:18:00Z

**Steps:**
  1. GET /watch/{publicId}/download para um rascunho, um não publicado e um publicado em processamento
    - expect: 404 com `error: "VIDEO_NOT_FOUND"` em todos
