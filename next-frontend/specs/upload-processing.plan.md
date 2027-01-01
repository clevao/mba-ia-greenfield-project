---
subproject: frontend
runner: playwright
scope: phase-03-video-upload-frontend
si: SI-03.10b
target_file: tests/upload-processing.e2e-spec.ts
---

# Tela de envio e processamento — Test Plan

## Application Overview

Visão da rota `/upload` depois que o envio começa. Mostra o percentual enviado, permite cancelar e tentar de novo, acompanha o processamento até pronto ou falha e copia o link do vídeo.

## Test Scenarios

### 1. Acompanhar o envio e o processamento

**Setup:** o mesmo de `upload-video.plan.md` (sessão, armazenamento falso em `http://storage.test/**`, contrato de `mocks/handlers/videos.ts`).

Resultados reservados do mock, pelo começo do nome do arquivo (cada cenário usa um nome próprio, porque os testes rodam em paralelo e o mock conta as consultas por `public_id`, zerando a contagem na criação): `ready-video*` responde `processing` na primeira consulta e `ready` depois, com `thumbnail_url` em `http://storage.test/`, `duration_seconds: 65`, `width: 1920`, `height: 1080`; `failed-video*` responde `failed` com `failure_reason`.

#### 1.1. processamento-percentual-avanca-ate-pronto

**Covers AC:** #1, #2
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário autenticado escolhe `ready-video.mp4` (3 MiB) e o teste libera as partes uma a uma
    - expect: a barra (`role="progressbar"`) e o texto "Uploading... N%" avançam até 100
  2. O envio é concluído
    - expect: aparece o indicador de processamento
  3. A consulta seguinte responde `ready`
    - expect: aparecem a miniatura, a duração de 65 segundos e "1080p HD"
    - expect: "Upload another" volta para a zona de upload

#### 1.2. processamento-falha-mostra-motivo

**Covers AC:** #1, #2
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário autenticado envia `failed-video.mp4`
    - expect: a tela mostra o `failure_reason` do mock
    - expect: há "Upload another" e nenhuma opção de reprocessar

#### 1.3. envio-falha-de-parte-e-tentar-de-novo

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Usuário envia `ready-video-retry.mp4` (1 MiB, uma parte) com o armazenamento falhando o `PUT` nas 4 tentativas
    - expect: aparecem "Retry" e "Cancel"
  2. O armazenamento volta a responder e o usuário clica em "Retry"
    - expect: o envio conclui e passa para o processamento

#### 1.4. envio-cancelar-com-confirmacao

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Com o armazenamento segurando as respostas, usuário envia `ready-video-cancel.mp4` e clica em "Cancel"
    - expect: aparece uma confirmação na própria página, sem diálogo nativo do navegador
  2. Usuário confirma
    - expect: `DELETE /api/videos/ready-video-cancel/upload` é disparado
    - expect: a tela volta para a zona de upload, sem envio interrompido pendente

#### 1.5. processamento-copiar-link

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T18:39:49Z

**Steps:**
  1. Com permissão de área de transferência, usuário envia `ready-video-copy.mp4` e clica no botão de copiar o link
    - expect: aparece "Copied", que some depois de 2 segundos
    - expect: a área de transferência contém `{origem atual}/v/ready-video-copy`
