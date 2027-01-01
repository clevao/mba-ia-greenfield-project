---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.6
target_file: nestjs-project/test/channel-edit.e2e-spec.ts
---

# Edição do canal — Test Plan

## Application Overview

O dono vê e edita nickname, nome e descrição do canal.

## Test Scenarios

### 1. Canal do usuário

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`.

#### 1.1. reads-and-updates-channel

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /channels/me
    - expect: 200 com `{ name, nickname, description }`
  2. PATCH /channels/me com os três campos
    - expect: 200 com os novos valores

#### 1.2. refuses-taken-nickname

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH com o nickname de outro canal
    - expect: 409 `NICKNAME_ALREADY_EXISTS`

#### 1.3. rejects-invalid-nickname

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. PATCH com `nickname` igual a `Ana`, `a b` e `me`
    - expect: 400 `VALIDATION_ERROR` em cada um

#### 1.4. reserves-me-on-registration

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. Registrar uma conta com e-mail `me@example.com`
    - expect: o canal criado tem nickname diferente de `me`
