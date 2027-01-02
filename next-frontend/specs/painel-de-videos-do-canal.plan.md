---
subproject: frontend
runner: playwright
scope: phase-04-video-channel-management-frontend
si: SI-04.12b
target_file: next-frontend/tests/painel-de-videos-do-canal.e2e-spec.ts
---

# Painel de vídeos do canal Test Plan

## Application Overview

Em `/my-videos`, o dono vê os vídeos do canal com métricas e status e abre a edição de cada um.

## Test Scenarios

### 1. Lista do canal

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). `user@example.com` tem 24 vídeos (20 na primeira página), com os status rascunho, processando, falhou e publicado, um deles sem miniatura. `empty@example.com` entra num canal sem vídeos (gatilho no mock de login, criado no SI-04.2).

#### 1.1. lista-videos-de-todos-os-status

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e abre `/my-videos`
    - expect: aparece o total "24 videos"
    - expect: as linhas seguem a ordem da API, do mais novo para o mais antigo
    - expect: há linhas em rascunho, processando, com falha e publicadas
    - expect: o vídeo sem miniatura mostra o bloco cinza com ícone

#### 1.2. troca-de-pagina

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com`, abre `/my-videos` e vai para a página 2
    - expect: o pedido `GET /api/channels/me/videos` leva `page=2`
    - expect: aparecem os 4 vídeos restantes

#### 1.3. canal-sem-videos

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra como `empty@example.com` e abre `/my-videos`
    - expect: aparece "No videos yet"
    - expect: o botão "Upload video" leva a `/upload`

#### 1.4. abre-a-edicao-pela-linha

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com`, abre `/my-videos` e clica no título de um vídeo
    - expect: a URL passa a `/videos/<public_id>/edit`
  2. Volta e clica na miniatura do mesmo vídeo
    - expect: a URL passa a `/videos/<public_id>/edit`
