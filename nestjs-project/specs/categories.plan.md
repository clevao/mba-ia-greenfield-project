---
subproject: backend
runner: jest+supertest
scope: phase-04-video-channel-management
si: SI-04.1
target_file: nestjs-project/test/categories.e2e-spec.ts
---

# Categorias — Test Plan

## Application Overview

Qualquer pessoa lista as categorias de vídeo da plataforma.

## Test Scenarios

### 1. Listagem pública

**Setup:** bootstrap do `AppModule` com o `ValidationPipe` e os filtros de `main.ts`; PostgreSQL (com as migrations aplicadas) e SeaweedFS reais; `beforeEach` usa `cleanAllTables` e limpa o `ThrottlerStorage`; usuários criados como em `auth.e2e-spec.ts`. O `beforeAll` insere as 8 categorias se faltarem (`ON CONFLICT DO NOTHING`), porque os testes de integração recriam o schema com `synchronize`.

#### 1.1. lists-categories-without-token

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T21:45:41Z

**Steps:**
  1. GET /categories sem token
    - expect: 200 com 8 itens `{ id, name }`: Música, Jogos, Educação, Entretenimento, Esportes, Notícias, Tecnologia, Outros, nesta ordem
  2. GET /categories 11 vezes seguidas
    - expect: todas 200 (sem rate limit)
