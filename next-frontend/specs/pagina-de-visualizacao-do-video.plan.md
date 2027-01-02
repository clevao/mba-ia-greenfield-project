---
subproject: frontend
runner: playwright
scope: phase-05-video-watch-page-frontend
si: SI-05.4b
target_file: next-frontend/tests/pagina-de-visualizacao-do-video.e2e-spec.ts
---

# Página de visualização do vídeo Test Plan

## Application Overview

Em `/v/<public_id>`, qualquer visitante assiste a um vídeo publicado (público ou não listado), lê as informações e a descrição, vê sugestões da mesma categoria e baixa o arquivo.

## Test Scenarios

### 1. Assistir sem login

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). O host falso `storage.test` é servido com `page.route()`: um vídeo pequeno que o Chromium do Playwright toque (conferir H.264; se não, WebM). Gatilhos por `publicId` em `mocks/handlers/watch.ts`: `missing-video` (404), `broken-video` (500), `broken-suggestions`, `no-suggestions`, `no-description`, `short-description`, `unplayable-video` e `unlisted-video`; os demais ids têm descrição longa e sugestões.

#### 1.1. visitante-assiste-video-publico

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Sem login, abre `/v/watch-video`
    - expect: título, canal, "views" e tempo aparecem, e o título da aba tem o título do vídeo
    - expect: "Sign in" no topo e nenhum menu lateral
    - expect: a lateral lista as sugestões
  2. Clica no play do player
    - expect: o vídeo avança

#### 1.2. video-nao-listado-abre-pelo-link

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Sem login, abre `/v/unlisted-video`
    - expect: status 200 e o player com o título do vídeo

#### 1.3. descricao-expande-e-recolhe

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/watch-video` e clica em "Show more"
    - expect: o texto inteiro aparece e o botão vira "Show less"
  2. Clica em "Show less"
    - expect: a descrição volta a 3 linhas
  3. Abre `/v/short-description` e depois `/v/no-description`
    - expect: na curta o texto aparece sem "Show more"; sem descrição o bloco não aparece

#### 1.4. navega-pela-sugestao-e-pelo-canal

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/watch-video` e clica na primeira sugestão
    - expect: a URL vira `/v/<public_id>` da sugestão e o título corresponde
  2. Clica no nome do canal
    - expect: abre `/c/<nickname>`

#### 1.5. baixa-o-arquivo

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/watch-video` e clica em "Download" (o `storage.test` responde com `Content-Disposition: attachment`)
    - expect: um download começa e a página continua aberta

### 2. Vídeo indisponível e falhas

**Setup:** o mesmo do grupo 1.

#### 2.1. video-inexistente-responde-404

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/missing-video`
    - expect: status 404 e a tela "Video not found"

#### 2.2. falha-ao-carregar-mostra-try-again

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/broken-video`
    - expect: tela de erro com o botão "Try again"

#### 2.3. falha-na-reproducao

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/unplayable-video` (o `storage.test` responde 404 ao arquivo)
    - expect: sobre o player, "This video can't be played. Reload the page." e um botão de recarregar

### 3. Contagem e sugestões

**Setup:** o mesmo do grupo 1.

#### 3.1. primeiro-play-registra-uma-vez

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/watch-video`, observando (sem interceptar) os pedidos do navegador
    - expect: nenhum `POST /api/watch/watch-video/views` antes do play
  2. Toca, pausa e toca de novo
    - expect: exatamente um `POST`, com resposta 204
    - expect: o cookie `streamtube_viewer` existe

#### 3.2. sem-sugestoes-ou-falha-nelas

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-02T15:40:33Z

**Steps:**
  1. Abre `/v/no-suggestions` e depois `/v/broken-suggestions`
    - expect: lateral vazia, sem mensagem
    - expect: o player e o título aparecem e o vídeo toca
