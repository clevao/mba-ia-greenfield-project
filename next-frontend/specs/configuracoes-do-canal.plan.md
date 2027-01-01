---
subproject: frontend
runner: playwright
scope: phase-04-video-channel-management-frontend
si: SI-04.14b
target_file: next-frontend/tests/configuracoes-do-canal.e2e-spec.ts
---

# Configurações do canal Test Plan

## Application Overview

Em `/settings/channel`, o dono altera o nickname, o nome e a descrição do canal.

## Test Scenarios

### 1. Edição do canal

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). O canal de `user@example.com` é `mock_channel`. No `PATCH`, o nickname `taken_handle` devolve 409 `NICKNAME_ALREADY_EXISTS`; os demais devolvem o que foi enviado.

#### 1.1. carrega-e-salva

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e abre `/settings/channel`
    - expect: handle, nome e descrição vêm preenchidos
  2. Altera o nome e a descrição e clica em "Save Changes"
    - expect: o `PATCH /api/channels/me` leva os novos valores
    - expect: aparece "Changes saved"

#### 1.2. nickname-em-uso-mantem-o-digitado

**Covers AC:** #2, #4
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com`, abre `/settings/channel`, altera o nome, troca o handle para `taken_handle` e salva
    - expect: aparece "This handle is already taken" abaixo do handle
    - expect: o nome e o handle digitados continuam nos campos

#### 1.3. formato-invalido-nao-e-enviado

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com`, abre `/settings/channel`, digita `Bad Handle` no handle e salva
    - expect: aparece "Use 1–50 lowercase letters, numbers or _"
    - expect: nenhum `PATCH` é enviado
  2. Digita `me` e salva
    - expect: o campo mostra erro
    - expect: nenhum `PATCH` é enviado
