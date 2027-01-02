---
subproject: frontend
runner: playwright
scope: phase-04-video-channel-management-frontend
si: SI-04.13b
target_file: next-frontend/tests/pagina-publica-do-canal.e2e-spec.ts
---

# Página pública do canal Test Plan

## Application Overview

Em `/c/[nickname]`, qualquer visitante vê as informações do canal e seus vídeos publicados, renderizados no servidor.

## Test Scenarios

### 1. Visita ao canal

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). `mock_channel` tem vídeos; `empty_channel` não tem; `missing_channel` devolve 404 `CHANNEL_NOT_FOUND`.

#### 1.1. visitante-ve-o-canal

**Covers AC:** #1, #4
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Sem sessão, pede o HTML de `/c/mock_channel` pela API de requisições do Playwright
    - expect: o HTML já traz o nome, `@mock_channel`, o total de vídeos e a descrição
  2. Abre `/c/mock_channel` no browser
    - expect: os cartões apontam para `/v/<public_id>`
    - expect: o cabeçalho mostra "Sign in", sem o "+" nem o avatar

#### 1.2. canal-inexistente

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Abre `/c/missing_channel`
    - expect: a resposta é 404
    - expect: aparece "Channel not found" com um link para a home

#### 1.3. canal-sem-videos

**Source:** manual
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Abre `/c/empty_channel`
    - expect: o cabeçalho do canal aparece
    - expect: aparece "This channel has no videos yet"

#### 1.4. usuario-logado-ve-o-cabecalho-logado

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e abre `/c/mock_channel`
    - expect: o cabeçalho mostra "+" e o avatar, sem "Sign in"
