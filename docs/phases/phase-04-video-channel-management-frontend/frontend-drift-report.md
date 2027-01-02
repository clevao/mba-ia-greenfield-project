---
kind: drift-report
phase: phase-04-video-channel-management-frontend
plan_mtime: "2027-01-01T20:42:12-03:00"
---

# phase-04-video-channel-management-frontend — Drift Report

> Frames lidos pelo Chrome em modo protótipo, na largura da janela (escala 0,95).
> As medidas vêm da imagem, com margem de 1 a 2 px; os nomes de variantes do Figma não foram lidos.

## Screen: tela-de-envio-com-o-formulario — audited at SI-04.10.0 (2027-01-02)

**Quick scan:** 3 alinhado · 4 drift menor · 2 drift relevante · 0 ausente

- UploadInfoRow (`upload-info-row.tsx`) → `alinhado`
- VideoPreviewCard (`video-preview-card.tsx`) → `alinhado`
- VideoForm (`video-form.tsx`) → `drift relevante` (6 changes)
- ThumbnailField (`thumbnail-field.tsx`) → `drift menor` (2 changes)
- Input (`input.tsx`) → `alinhado`
- Textarea (`textarea.tsx`) → `drift menor` (3 changes)
- Select (`select.tsx`) → `drift menor` (3 changes)
- RadioGroup (`radio-group.tsx`) → `drift relevante` (3 changes)
- Button (`button.tsx`) → `drift menor`

### next-frontend/components/videos/upload-info-row.tsx — UploadInfoRow

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/videos/video-preview-card.tsx — VideoPreviewCard

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/videos/video-form.tsx — VideoForm

- **Status:** drift relevante
- **Decision:** `auto-Edit`
  - form column up to 680px (max-w-170); section headings Details, Thumbnail, Category and Visibility use text-h2
  - add helper texts: 'Select or upload a picture that shows what's in your video.', 'Add your video to a category so viewers can find it more easily.', 'Choose who can see your video.'
  - Category is a section heading with its helper text; the select keeps the accessible name 'Category' and is up to 448px (max-w-md)
  - visibility cards: max-w-xl, radius-1, gap-6 between them, globe and link icons before the titles (new components/icons/globe-icon.tsx and link-icon.tsx); selected card has a foreground border and the grey background
  - footer: checks line in caption grey with a green check-circle icon when publishable (new components/icons/check-circle-icon.tsx)
  - buttons: 'Save Changes' is the primary one and 'Discard changes' is outline, as drawn; 'Publish'/'Unpublish', not drawn, are outline
- **Prior:** _(none)_

### next-frontend/components/videos/thumbnail-field.tsx — ThumbnailField

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - preview w-60 to w-66 (264px) and radius-2 to radius-3
  - button beside the preview instead of below it, with the upload icon
- **Prior:** _(none)_

### next-frontend/components/ui/input.tsx — Input

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/textarea.tsx — Textarea

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - retune padding: default — py-2 → py-3
  - retune min-height: default — min-h-16 → min-h-30
  - drop variant override: dark:aria-invalid:border-destructive/50 and dark:aria-invalid:ring-destructive/40 (input.tsx, aligned before, has neither)
- **Prior:** _(none)_

### next-frontend/components/ui/select.tsx — Select

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - retune padding of SelectTrigger: default — pl-4 → pl-3
  - retune chevron color: text-muted-foreground → text-foreground
  - drop variant override: dark:aria-invalid:border-destructive/50 and dark:aria-invalid:ring-destructive/40
- **Prior:** _(none)_

### next-frontend/components/ui/radio-group.tsx — RadioGroup

- **Status:** drift relevante
- **Decision:** `auto-Edit`
  - retune unchecked border: border-input → border-border
  - retune checked state: filled circle with white dot → transparent circle, primary border and primary dot (data-checked:bg-primary → data-checked:bg-transparent; indicator bg-primary-foreground → bg-primary)
  - drop variant override: dark:data-checked:bg-primary, dark:aria-invalid:border-destructive/50 and dark:aria-invalid:ring-destructive/40
- **Prior:** _(none)_

### next-frontend/components/ui/button.tsx — Button

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - retune border of variant outline: border-foreground → border-border (every drawn outline button has the light border; also applies to the upload screens of phase 03)
- **Prior:** _(none)_

## Screen: tela-de-edicao-e-publicacao-do-video — audited at SI-04.11.0 (2027-01-02)

**Quick scan:** 2 alinhado · 0 drift menor · 0 drift relevante · 0 ausente

- VideoForm (`video-form.tsx`) → `alinhado`
- VideoPreviewCard (`video-preview-card.tsx`) → `alinhado`

### next-frontend/components/videos/video-form.tsx — VideoForm

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** "decisão at SI-04.10.0 honored"

### next-frontend/components/videos/video-preview-card.tsx — VideoPreviewCard

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

## Screen: painel-de-videos-do-canal — audited at SI-04.12.0 (2027-01-02)

**Quick scan:** 2 alinhado · 3 drift menor · 1 drift relevante · 0 ausente

- TopNav (`top-nav.tsx`) → `drift menor` (exception)
- SideNav (`side-nav.tsx`) → `alinhado`
- Button (`button.tsx`) → `drift menor` (exception)
- ChannelVideoRow (`channel-video-row.tsx`) → `drift relevante` (3 changes)
- Pagination (`pagination.tsx`) → `alinhado`
- AccountMenu (`account-menu.tsx`) → `drift menor` (3 changes)

### next-frontend/components/layout/top-nav.tsx — TopNav

- **Status:** drift menor
- **Decision:** `exception`
  - reason: altura h-16 no lugar de 62px; busca e microfone ficam fora pelo plano
- **Prior:** "exception at SI-03.9.0 — altura fora da escala"

### next-frontend/components/layout/side-nav.tsx — SideNav

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/button.tsx — Button

- **Status:** drift menor
- **Decision:** `exception`
  - reason: o 'Upload video' desenhado é um pill; o tamanho sm é compartilhado com todas as telas e não vale uma variante nova
- **Prior:** _(none)_

### next-frontend/components/videos/channel-video-row.tsx — ChannelVideoRow

- **Status:** drift relevante
- **Decision:** `auto-Edit`
  - thumbnail w-40 to w-64 (256px), radius-2
  - title in text-body-lg (regular) instead of label-lg; description on one line
  - one metrics line with eye, thumbs-up and new comment icon (components/icons/comment-icon.tsx), then time, visibility and status separated by '•'; the right column goes away
- **Prior:** _(none)_

### next-frontend/components/ui/pagination.tsx — Pagination

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/layout/account-menu.tsx — AccountMenu

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - panel w-72 to w-80, no inner padding: header, channel block and each item are full-width rows with a bottom border
  - avatar of the channel block 64px; title 'Account' in label-lg
  - items are 56px high with an icon: new components/icons/edit-icon.tsx and sign-out-icon.tsx; close button with a new close-icon.tsx
- **Prior:** _(none)_

## Screen: pagina-publica-do-canal — audited at SI-04.13.0 (2027-01-02)

**Quick scan:** 2 alinhado · 3 drift menor · 0 drift relevante · 0 ausente

- ChannelHeader (`channel-header.tsx`) → `drift menor`
- VideoCard (`video-card.tsx`) → `drift menor` (2 changes)
- Pagination (`pagination.tsx`) → `alinhado`
- Button (`button.tsx`) → `alinhado`
- TopNav (`top-nav.tsx`) → `drift menor` (exception)

### next-frontend/components/channel/channel-header.tsx — ChannelHeader

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - meta line in text-body-lg with '•' as separator
- **Prior:** _(none)_

### next-frontend/components/videos/video-card.tsx — VideoCard

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - title in text-body-lg instead of label-md; channel name and time in text-body-lg muted
  - remove the duration badge: neither the frame nor the UI contract has it
- **Prior:** _(none)_

### next-frontend/components/ui/pagination.tsx — Pagination

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** "decisão at SI-04.12.0 honored"

### next-frontend/components/ui/button.tsx — Button

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/layout/top-nav.tsx — TopNav

- **Status:** drift menor
- **Decision:** `exception`
  - reason: altura h-16 no lugar de 62px; busca e microfone ficam fora pelo plano
- **Prior:** "exception at SI-04.12.0 — altura fora da escala"

## Screen: configuracoes-do-canal — audited at SI-04.14.0 (2027-01-02)

**Quick scan:** 4 alinhado · 1 drift menor · 0 drift relevante · 0 ausente

- Card (`card.tsx`) → `alinhado`
- ChannelForm (`channel-form.tsx`) → `drift menor` (3 changes)
- Input (`input.tsx`) → `alinhado`
- Textarea (`textarea.tsx`) → `alinhado`
- Button (`button.tsx`) → `alinhado`

### next-frontend/components/ui/card.tsx — Card

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/channel/channel-form.tsx — ChannelForm

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - card padding 32px; 'Basic Information' and 'Description' in text-h2
  - handle and display name side by side on wide screens
  - footer separated by a top border; 'Cancel' is outline instead of ghost
- **Prior:** _(none)_

### next-frontend/components/ui/input.tsx — Input

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** "alinhado at SI-04.10.0 honored"

### next-frontend/components/ui/textarea.tsx — Textarea

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** "decisão at SI-04.10.0 honored"

### next-frontend/components/ui/button.tsx — Button

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** "decisão at SI-04.10.0 honored"
