---
subproject: frontend
runner: playwright
scope: phase-04-video-channel-management-frontend
si: SI-04.10b
target_file: next-frontend/tests/tela-de-envio-com-o-formulario.e2e-spec.ts
---

# Tela de envio com o formulário Test Plan

## Application Overview

Em `/upload`, o formulário de detalhes do vídeo aparece ao lado do progresso do envio, para preencher, salvar e publicar sem interromper o upload.

## Test Scenarios

### 1. Formulário durante o envio

**Setup:** `next-frontend/tests/fixtures.ts` (MSW no servidor; `/api/**` nunca é interceptado). Armazenamento falso com `fakeStorage` de `tests/upload-helpers.ts`. O `public_id` é o nome do arquivo sem extensão; o prefixo define o vídeo: `draft-video*` (pronto, rascunho, sem categoria), `processing-video*` (processando). Os mocks de escrita devolvem o que receberam e não guardam estado.

#### 1.1. formulario-aparece-sem-interromper-o-envio

**Covers AC:** #5
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` com o armazenamento segurando as partes e escolhe `processing-video-form.mp4`
    - expect: a barra de progresso e o formulário "Details" aparecem juntos
  2. Digita um título e uma descrição e o armazenamento libera uma parte
    - expect: o progresso avança
    - expect: o texto digitado continua nos campos

#### 1.2. salva-detalhes-e-visibilidade

**Covers AC:** #1
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e envia `draft-video-save.mp4` até o formulário aparecer
    - expect: os campos mostram os dados atuais do vídeo
  2. Preenche título e descrição, escolhe a categoria "Music" e "Unlisted" e clica em "Save Changes"
    - expect: o `PATCH /api/videos/draft-video-save` leva `title`, `description`, `category_id` e `visibility: unlisted`
    - expect: aparece "Changes saved"

#### 1.3. publish-indisponivel-com-motivo

**Covers AC:** #2
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e envia `processing-video-publish.mp4`
    - expect: "Publish" está desabilitado e a tela diz que o processamento não terminou
  2. Volta a `/upload` e envia `draft-video-nocategory.mp4`
    - expect: "Publish" está desabilitado e a linha de checagem diz que falta a categoria

#### 1.4. publica-e-despublica

**Covers AC:** #3
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com`, envia `draft-video-cycle.mp4`, escolhe a categoria "Music" e clica em "Publish"
    - expect: aparece "Video published"
    - expect: o botão passa a "Unpublish"
  2. Clica em "Unpublish"
    - expect: aparece "Video moved to draft"
    - expect: o botão volta a "Publish"

#### 1.5. thumbnail-invalida-mantem-a-atual

**Covers AC:** #4
**Source:** auto
**Last sync:** 2027-01-01T23:42:14Z

**Steps:**
  1. Entra por `/login` como `user@example.com` e envia `draft-video-thumb.mp4`
    - expect: a miniatura atual aparece
  2. Em "Change Thumbnail", escolhe um arquivo `.txt`
    - expect: aparece uma mensagem de erro abaixo da miniatura
    - expect: a miniatura não muda
    - expect: nenhum `PUT .../thumbnail` é enviado
