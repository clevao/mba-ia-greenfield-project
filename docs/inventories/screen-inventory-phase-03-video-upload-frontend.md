# phase-03-video-upload-frontend — Screen Inventory

> **Phase:** Fase 03 — Upload e Processamento de Vídeos
> **Status:** Validated
> **Date:** 2027-01-01
> **Screens in scope:** 2

---

## Screen: Tela de upload de vídeo

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1724 (node `GQWfeZlsBgxDq1AZLuOzI2:154:1724`)
**Purpose (from project-plan.md):** "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| TopNav (154:1726) | Presentational | ✗ | `components/layout/top-nav.tsx (new)` | Compartilhado. Cabeçalho mínimo: menu, logo, criar e avatar |
| MenuTrigger (I154:1726;62:1860) | Local-interactive | ✓ | `components/ui/icon-button.tsx` | Recolhe/expande o SideNav; exige `aria-label` |
| MenuIcon (I154:1726;62:1860) | Presentational | ✗ | `components/icons/menu-icon.tsx (new)` | — |
| BrandLogo (3050:135) | Presentational | ✓ | `components/auth/brand-logo.tsx` | `size="md"` |
| StreamtubeIcon (3050:136) | Presentational | ✓ | `components/icons/streamtube-icon.tsx` | Renderizado pelo BrandLogo |
| CreateButton (I154:1726;70:31) | Local-interactive | ✓ | `components/ui/icon-button.tsx` | "+", navega para `/upload` (destino inferido). 44×40, pill, secondary com borda; o DS não tem essa variante nem o tamanho |
| AddIcon (I154:1726;70:31;156:3581) | Presentational | ✗ | `components/icons/add-icon.tsx (new)` | 24px |
| AccountAvatar (I154:1726;62:1893) | Presentational | ✗ | new | 36px, circular; sem capability de menu de conta |
| SideNav (154:1725) | Presentational | ✗ | `components/layout/side-nav.tsx (new)` | Compartilhado. Largura 256px, borda à direita |
| SideNavItem "Home" (I154:1725;62:1620) | Local-interactive | ✗ | `components/layout/side-nav-item.tsx (new)` | Desenhado como item ativo; aponta para `/` |
| SideNavTitle "You" (I154:1725;62:1637) | Presentational | ✗ | new | 18px semibold |
| SideNavItem "Your videos" (I154:1725;62:1653) | Local-interactive | ✗ | `components/layout/side-nav-item.tsx (new)` | Desabilitado (sem página ainda) |
| SideNavItem "Liked videos" (I154:1725;62:1664) | Local-interactive | ✗ | `components/layout/side-nav-item.tsx (new)` | Desabilitado (sem página ainda) |
| HomeIcon (I154:1725;62:1622) | Presentational | ✗ | `components/icons/home-icon.tsx (new)` | — |
| YourVideosIcon (I154:1725;62:1655) | Presentational | ✗ | `components/icons/your-videos-icon.tsx (new)` | — |
| LikedVideosIcon (I154:1725;62:1666) | Presentational | ✗ | `components/icons/thumbs-up-icon.tsx (new)` | — |
| PageTitle "Upload Video" (154:1728) | Presentational | ✗ | new | h1, 24px bold |
| UploadDropzone (154:1730) | Server-connected | ✗ | `components/upload/upload-dropzone.tsx (new)` | Área de arrastar e soltar |
| Card (154:1731) | Presentational | ✓ | `components/ui/card.tsx` | Fundo do dropzone, raio `--radius-2`; sobrescrever `gap`/`py` padrão |
| UploadIcon (154:1901) | Presentational | ✗ | `components/icons/upload-icon.tsx (new)` | 48px em círculo de 128px |
| DropzoneTitle (154:1911) | Presentational | ✗ | new | "Drag and drop video files to upload", 20px semibold |
| DropzoneHint (154:1912) | Presentational | ✗ | new | "Your videos will be private until you publish them.", 14px muted |
| Button "Select files" (154:1915) | Server-connected | ✓ | `components/ui/button.tsx` | `variant="default" size="sm"`, 169px; aceita um arquivo por vez; o input não está desenhado |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Disparar upload de vídeo ao arrastar e soltar um arquivo | UploadDropzone | "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance" |
| Registrar o vídeo como rascunho ao iniciar o upload do arquivo solto | UploadDropzone | "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload" |
| Disparar upload do vídeo escolhido no seletor de arquivos | Button "Select files" | "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance" |
| Registrar o vídeo como rascunho ao iniciar o upload do arquivo selecionado | Button "Select files" | "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload" |
| Retomar upload interrompido ao selecionar novamente o mesmo arquivo (TD-02 B) | UploadDropzone, Button "Select files" | "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance" |

### Observations

- Fora do escopo, sem linhas: busca e busca por voz no cabeçalho; item e seção "Subscriptions" no menu.
- Sem a busca, o grupo direito do cabeçalho precisa ser alinhado à direita.
- TopNav: altura 62px, padding horizontal 16px, borda inferior, gap 24px entre menu e logo, 22px no grupo direito.
- SideNav: padding vertical 14px; itens com 46px de altura, padding horizontal 14px, gap 28px entre ícone e texto, texto 16/24.
- Conteúdo: padding 32px no topo, 24px nas laterais e embaixo; gap 24px.
- Dropzone: largura total, ~372px de altura, padding 64/24/40px, gap 24px; borda sólida. O círculo do ícone fica invisível no tema claro.
- Não há versão responsiva nem tema escuro desenhados.
- Estados não desenhados: drag-over, formato inválido, arquivo acima de 10 GiB, arquivo vazio, vários arquivos, carregando/erro ao criar o rascunho, sessão expirada, aviso de retomada, aviso ao sair.
- Acessibilidade: o botão "Select files" é a alternativa por teclado ao drop; botões só com ícone precisam de `aria-label`.
- A rota exige login (TD-05).
- Um arquivo por envio, tanto no drop quanto no seletor.
- As interações de protótipo do Figma não foram lidas (cota).
- Assets temporários (expiram em 7 dias), prefixo `https://www.figma.com/api/mcp/asset/9151f759-3e75-4dd3-b958-95ff7f3348d4/`: upload `e3403319e2f9681b.svg`, menu `51834774c3b59335.svg`, add `6b59bb72d6d12da4.svg`, home `4a9f889cc0bd0db6.svg`, your videos `8f17a81378106085.svg`, liked videos `64e5e9fa7a1c792a.svg`.

---

## Screen: Tela de envio e processamento

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2110`)
**Purpose (from project-plan.md):** "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| PageTitle (156:2114) | Presentational | ✗ | new | Usar "Upload Video" (o design diz "Channel Settings", herdado de outra tela) |
| Card (156:2136) | Presentational | ✓ | `components/ui/card.tsx` | Contêiner do estado de envio |
| UploadInfoRow (2772:2085) | Server-connected | ✗ | `components/videos/upload-info-row.tsx (new)` | Ícone, nome do arquivo, percentual, estado e barra (TD-01, TD-04) |
| VideoFileIcon (157:1933) | Presentational | ✗ | `components/icons/video-file-icon.tsx (new)` | 24×24 |
| UploadFileName (157:1936) | Presentational | ✗ | new | Vem do `File` local |
| UploadProgressText (157:1937) | Server-connected | ✗ | new | "Uploading... 84%" |
| UploadStatusLabel (157:1938) | Server-connected | ✗ | new | `--link`; depois reflete `processing`, `ready`, `failed` |
| ProgressLinear (157:1939) | Presentational | ✗ | `components/ui/progress.tsx (new)` | Trilho `--progress-track`, indicador `--primary`; ocupa a largura toda do card |
| CardVideoConfig (156:3170) | Server-connected | ✗ | `components/videos/video-preview-card.tsx (new)` | 328×385 |
| VideoPreviewArea (156:3089) | Server-connected | ✗ | new | `thumbnail_url` e duração; não é player |
| PreviewPlayIcon (156:3093) | Presentational | ✗ | `components/icons/play-icon.tsx (new)` | Decorativo nesta fase |
| PreviewImageIcon (156:3098) | Presentational | ✗ | `components/icons/image-icon.tsx (new)` | 16×16 |
| VideoLink (156:3104) | Server-connected | ✗ | new | "Video link" + `/v/<public_id>` no domínio do app |
| CopyLinkButton (156:3108) | Local-interactive | ✓ | `components/ui/icon-button.tsx` | Copia o link |
| CopyIcon (156:3110) | Presentational | ✗ | `components/icons/copy-icon.tsx (new)` | 16×16 |
| PreviewFileName (156:3114) | Presentational | ✗ | new | "Filename" + nome local |
| VideoQuality (156:3118) | Server-connected | ✗ | new | Ex.: "1080p HD", derivado de `width`/`height` |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Enviar o arquivo em partes direto ao armazenamento e exibir o percentual enviado | UploadInfoRow | "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance" |
| Pré-cadastrar o vídeo como rascunho ao iniciar o envio | UploadInfoRow | "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload" |
| Acompanhar e exibir o estado do vídeo até o fim do processamento | UploadStatusLabel | "Processamento automático do vídeo após upload (extração de duração e metadados)" |
| Exibir a miniatura e a duração extraídas do vídeo | VideoPreviewArea | "Processamento automático do vídeo após upload (extração de duração e metadados)" |
| Exibir a qualidade do vídeo a partir da resolução extraída | VideoQuality | "Processamento automático do vídeo após upload (extração de duração e metadados)" |
| Exibir o link único do vídeo | VideoLink | "URL única por vídeo, sem conflito com outros vídeos" |

### Observations

- Fora do escopo (fase 04), sem linhas: título, descrição, thumbnail e "Change Thumbnail", categoria, visibilidade, linha de verificações, "Cancel", "Save Changes".
- Cabeçalho e menu lateral: see screen: Tela de upload de vídeo.
- Antes de `ready` não há miniatura, duração nem resolução: são necessários estados vazios.
- A qualidade precisa ser derivada de `width`/`height`, inclusive para vídeos verticais ou fora do padrão.
- O link só terá destino na fase 05.
- Conteúdo: padding 32/24px, gap 24px. Card: padding 32px, gap 24px, borda `--border`, raio 8px.
- Linha de envio: 78px, borda inferior, gap 8px; nome 14/20, progresso 12/18 muted, estado 12/18 à direita. Barra: trilho de 4px, raio 2px; no design tem 400px fixos e 80% apesar do texto "84%".
- Card lateral: padding 16px, raio 12px; prévia 296×166 preta; fica à direita, com o card de progresso à esquerda (gap 64px).
- Tema escuro: `--progress-track` e `--primary` são ambos `#ffffff` em `globals.css`, então o indicador ficaria invisível.
- Estados não desenhados: cancelar, erro e nova tentativa, retomada, aviso ao sair, `processing` (inclusive demorado), `ready`, `failed` com `failure_reason`, "link copiado".
- Acessibilidade: `role="progressbar"` com valores, nome no botão de copiar, `aria-live` nas mudanças de estado.
- As interações de protótipo do Figma não foram lidas (cota).

---

## Reconciliation summary

| Capability (project-plan.md) | Covered by | Screens |
|---|---|---|
| "Upload de vídeos com suporte a arquivos de até 10GB sem impacto na performance" | UploadDropzone, Button "Select files", UploadInfoRow | Tela de upload de vídeo; Tela de envio e processamento |
| "Pré-cadastro automático do vídeo como rascunho ao iniciar o upload" | UploadDropzone, Button "Select files", UploadInfoRow | Tela de upload de vídeo; Tela de envio e processamento |
| "Processamento automático do vídeo após upload (extração de duração e metadados)" | UploadStatusLabel, VideoPreviewArea, VideoQuality | Tela de envio e processamento |
| "URL única por vídeo, sem conflito com outros vídeos" | VideoLink | Tela de envio e processamento |

## Open questions

- Estados sem desenho no Figma (drag-over, arquivo inválido, grande ou vazio, erro ao criar o rascunho, sessão expirada, cancelar, erro e nova tentativa, retomada, aviso ao sair, processando, pronto, falhou, link copiado): a implementação precisa de uma proposta aprovada pelo usuário.
- Tema escuro: `--progress-track` e `--primary` têm o mesmo valor em `globals.css`, o que esconde o preenchimento da barra de progresso.
