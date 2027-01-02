---
subproject: frontend
runner: playwright
scope: phase-04-video-channel-management-frontend
si: SI-04.11b
target_file: next-frontend/tests/tela-de-edicao-e-publicacao-do-video.e2e-spec.ts
---

# Tela de edição e publicação do vídeo Test Plan

## Application Overview

Em `/videos/[publicId]/edit`, o dono ajusta um vídeo já enviado, com o mesmo formulário do envio e um cartão lateral com a prévia.

## Test Scenarios

### 1. Edição de um vídeo existente

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). `published-video*` devolve um vídeo pronto e publicado, com título, descrição e categoria; `missing-video*` devolve 404 `VIDEO_NOT_FOUND`.

#### 1.1. abre-com-os-dados-atuais

**Covers AC:** #1, #3
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e abre `/videos/published-video-edit/edit`
    - expect: título, descrição, categoria e visibilidade vêm preenchidos
    - expect: o botão de publicação é "Unpublish"
    - expect: o cartão lateral mostra o link do vídeo e não mostra "Filename"

#### 1.2. video-inexistente

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e abre `/videos/missing-video-edit/edit`
    - expect: aparece "Video not found"
    - expect: há um link para "Your videos" que leva a `/my-videos`
