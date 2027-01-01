---
kind: drift-report
phase: phase-03-video-upload-frontend
plan_mtime: "2027-01-01T16:27:45-03:00"
---

# phase-03-video-upload-frontend — Drift Report

## Screen: upload-dropzone — audited at SI-03.9.0 (2027-01-01)

**Quick scan:** 12 alinhado · 1 drift menor · 0 drift relevante · 0 ausente

- Button (`button.tsx`) → `alinhado`
- Card (`card.tsx`) → `alinhado`
- IconButton (`icon-button.tsx`) → `alinhado`
- BrandLogo (`brand-logo.tsx`) → `alinhado`
- TopNav (`top-nav.tsx`) → `drift menor` (exception)
- SideNav (`side-nav.tsx`) → `alinhado`
- SideNavItem (`side-nav-item.tsx`) → `alinhado`
- MenuIcon (`menu-icon.tsx`) → `alinhado`
- AddIcon (`add-icon.tsx`) → `alinhado`
- HomeIcon (`home-icon.tsx`) → `alinhado`
- YourVideosIcon (`your-videos-icon.tsx`) → `alinhado`
- ThumbsUpIcon (`thumbs-up-icon.tsx`) → `alinhado`
- UploadIcon (`upload-icon.tsx`) → `alinhado`

### next-frontend/components/ui/button.tsx — Button

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/card.tsx — Card

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/icon-button.tsx — IconButton

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/auth/brand-logo.tsx — BrandLogo

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/layout/top-nav.tsx — TopNav

- **Status:** drift menor
- **Decision:** `exception`
  - reason: altura h-16 (64px) no lugar de 62px, fora da escala de espaçamento; busca e microfone ficam fora pelo plano
- **Prior:** _(none)_

### next-frontend/components/layout/side-nav.tsx — SideNav

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/layout/side-nav-item.tsx — SideNavItem

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/menu-icon.tsx — MenuIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/add-icon.tsx — AddIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/home-icon.tsx — HomeIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/your-videos-icon.tsx — YourVideosIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/thumbs-up-icon.tsx — ThumbsUpIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/upload-icon.tsx — UploadIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

> Os ícones foram comparados só visualmente (posição e tamanho). As formas foram desenhadas à mão: os SVGs do Figma não foram baixados.

## Screen: upload-processing — audited at SI-03.10.0 (2027-01-01)

**Quick scan:** 7 alinhado · 2 drift menor · 0 drift relevante · 0 ausente

- Card (`card.tsx`) → `alinhado`
- IconButton (`icon-button.tsx`) → `alinhado`
- Progress (`progress.tsx`) → `alinhado`
- UploadInfoRow (`upload-info-row.tsx`) → `alinhado`
- VideoPreviewCard (`video-preview-card.tsx`) → `drift menor`
- VideoFileIcon (`video-file-icon.tsx`) → `alinhado`
- PlayIcon (`play-icon.tsx`) → `drift menor`
- ImageIcon (`image-icon.tsx`) → `alinhado`
- CopyIcon (`copy-icon.tsx`) → `alinhado`

### next-frontend/components/ui/card.tsx — Card

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/icon-button.tsx — IconButton

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/ui/progress.tsx — Progress

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/videos/upload-info-row.tsx — UploadInfoRow

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/videos/video-preview-card.tsx — VideoPreviewCard

- **Status:** drift menor
- **Decision:** `auto-Edit`
  - center the play icon and make it 36px, muted
  - move the image icon to the top left corner
  - label the quality line "Video Quality" and separate the blocks with top borders
- **Prior:** _(none)_

### next-frontend/components/icons/video-file-icon.tsx — VideoFileIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/play-icon.tsx — PlayIcon

- **Status:** drift menor
- **Decision:** `exception`
  - reason: só o tamanho e a posição mudam, e isso é ajustado no VideoPreviewCard
- **Prior:** _(none)_

### next-frontend/components/icons/image-icon.tsx — ImageIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_

### next-frontend/components/icons/copy-icon.tsx — CopyIcon

- **Status:** alinhado
- **Decision:** `skip`
- **Prior:** _(none)_
