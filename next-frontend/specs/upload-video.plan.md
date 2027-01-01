---
subproject: frontend
runner: playwright
scope: phase-03-video-upload-frontend
si: SI-03.9b
target_file: tests/upload-video.e2e-spec.ts
---

# Tela de upload de vídeo — Test Plan

## Application Overview

A tela `/upload` é autenticada. O usuário solta ou escolhe um arquivo de vídeo, a validação roda no navegador, o BFF cria o rascunho (`POST /api/videos`) e o envio em partes começa, direto ao armazenamento. Um envio interrompido é retomado quando o mesmo arquivo é escolhido de novo.

## Test Scenarios

### 1. Enviar um vídeo a partir da zona de upload

**Setup:** `next-frontend/tests/fixtures.ts`; a API é falsificada no servidor por `mocks/` (`instrumentation.ts`). Sem `page.route()` em `/api/**`.

- **Sessão:** entrar por `/login?returnTo=/upload` com `user@example.com` / `secret123`.
- **Armazenamento:** `page.route("http://storage.test/**")` responde `200` com os headers `ETag`, `Access-Control-Allow-Origin: *` e `Access-Control-Expose-Headers: ETag` (TD-06).
- **Contrato do mock `mocks/handlers/videos.ts`:** `part_size` de 1 MiB, `part_count` calculado a partir de `size_bytes`, URLs de parte em `http://storage.test/`, `public_id` derivado do nome do arquivo sem extensão. `resume-video.mp4`: a consulta de partes devolve a parte 1 como já armazenada.
- **Arquivos:** gravados em disco com `testInfo.outputPath()`, para nome, tamanho e data de modificação não mudarem entre escolhas.

#### 1.1. upload-arquivo-invalido-nao-cria-rascunho

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário autenticado abre `/upload` e escolhe `notes.txt` em "Select files"
    - expect: a zona mostra uma mensagem de formato não aceito
    - expect: nenhuma requisição `POST /api/videos` é disparada
  2. Usuário escolhe `empty.mp4`, com 0 bytes
    - expect: a zona mostra uma mensagem de arquivo vazio
    - expect: nenhuma requisição `POST /api/videos` é disparada

O limite de 10 GiB não é exercitado no navegador; fica no teste unitário de `validate-file.ts`.

#### 1.2. upload-arquivo-valido-cria-rascunho-e-envia

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário autenticado abre `/upload`
    - expect: aparecem "Drag and drop video files to upload" e o botão "Select files"
  2. Usuário solta `ready-video-start.mp4` (3 MiB) na zona, com o armazenamento segurando as respostas
    - expect: `POST /api/videos` é disparado com `filename`, `content_type: "video/mp4"` e `size_bytes`
    - expect: a tela passa para a visão de envio, com o nome do arquivo e o percentual
    - expect: o armazenamento recebe requisições `PUT` em `http://storage.test/`

#### 1.3. upload-retoma-envio-interrompido

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário escolhe `resume-video.mp4` (3 MiB) com o armazenamento segurando as respostas e recarrega a página, aceitando o aviso de saída
    - expect: a tela pede o mesmo arquivo ou "Discard"
  2. Usuário escolhe o mesmo arquivo, com o armazenamento respondendo
    - expect: a parte 1 não é enviada de novo
    - expect: as partes 2 e 3 são enviadas e o envio é concluído

#### 1.4. upload-exige-login-e-volta

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Visitante sem sessão abre `/upload`
    - expect: é redirecionado para `/login` com `returnTo=/upload`
  2. Visitante entra com `user@example.com` / `secret123`
    - expect: volta para `/upload` e vê o botão "Select files"

#### 1.5. upload-selecao-pelo-teclado

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário autenticado navega com Tab até "Select files" e pressiona Enter
    - expect: o seletor de arquivos abre (evento `filechooser`)
