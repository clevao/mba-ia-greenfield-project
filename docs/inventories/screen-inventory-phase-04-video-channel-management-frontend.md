# phase-04-video-channel-management-frontend — Screen Inventory

> **Phase:** Fase 04 — Gerenciamento de Vídeos e Canal
> **Status:** Validated
> **Date:** 2027-01-01
> **Screens in scope:** 5

Telas lidas pelo Chrome (modo protótipo), a pedido do usuário, sem o MCP do Figma. Os nomes dos componentes são descritivos: os `node-id` por componente não foram capturados, só o de cada tela. As medidas não foram extraídas.

Vale para todas as telas a tabela "Approved differences from the design" de `docs/decisions/technical-decisions-video-channel-management-frontend.md`: ficam fora banner, avatar, inscritos e "Subscribe", filtros, busca, ordenação, visualizações na página pública e "Last updated".

---

## Screen: Tela de envio com o formulário

**Route:** `/upload`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2110 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2110`)
**Purpose (from project-plan.md):** "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| UploadInfoRow | Server-connected | ✓ | `components/videos/upload-info-row.tsx` | Da fase 03, sem mudança |
| VideoPreviewCard | Server-connected | ✓ | `components/videos/video-preview-card.tsx` | Da fase 03; lateral do formulário |
| VideoForm | Server-connected | ✗ | `components/videos/video-form.tsx (new)` | Formulário compartilhado com a edição (TD-04, TD-05) |
| SectionHeading "Details", "Thumbnail", "Category", "Visibility" | Presentational | ✗ | new | Título e texto de apoio de cada seção |
| TitleField | Local-interactive | ✓ | `components/ui/input.tsx` | Rótulo com `components/ui/label.tsx` |
| DescriptionField | Local-interactive | ✗ | `components/ui/textarea.tsx (new)` | Várias linhas |
| ThumbnailPreview | Server-connected | ✗ | `components/videos/thumbnail-field.tsx (new)` | Miniatura atual, cantos arredondados |
| Button "Change Thumbnail" | Server-connected | ✓ | `components/ui/button.tsx` | Contorno, com ícone de envio; envia ao escolher (TD-05) |
| CategorySelect | Server-connected | ✗ | `components/ui/select.tsx (new)` | Opções vêm da API; nomes exibidos em inglês |
| VisibilityOptions "Public" / "Unlisted" | Local-interactive | ✗ | `components/ui/radio-group.tsx (new)` | Dois cartões com ícone, título e explicação; o selecionado fica com fundo cinza |
| ChecksStatus "Checks complete. No issues found." | Server-connected | ✗ | new | Diz se o vídeo já pode ser publicado e o que falta |
| Button "Cancel" | Local-interactive | ✓ | `components/ui/button.tsx` | Contorno; rotulado "Discard changes". O "Cancel" que aborta o envio continua na barra de progresso |
| Button "Save Changes" | Server-connected | ✓ | `components/ui/button.tsx` | Primário |
| Button "Publish" / "Unpublish" (não desenhado) | Server-connected | ✓ | `components/ui/button.tsx` | Acréscimo aprovado; "Publish" salva o pendente antes (TD-05) |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Listar as categorias disponíveis para escolha | CategorySelect | "Categorias de vídeo disponíveis na plataforma" |
| Salvar título, descrição e categoria do vídeo | Button "Save Changes" | "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada" |
| Substituir a thumbnail por uma imagem do usuário | Button "Change Thumbnail" | "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada" |
| Salvar a visibilidade escolhida | Button "Save Changes" | "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)" |
| Publicar o vídeo em rascunho | Button "Publish" | "Fluxo de rascunho → publicação" |
| Voltar um vídeo publicado para rascunho | Button "Unpublish" | "Fluxo de rascunho → publicação" |

### Observations

- O título "Channel Settings" do frame é um erro do desenho; a tela mantém "Upload Video".
- A barra de envio fica no topo do cartão, acima de "Details"; o cartão lateral fica à direita do formulário.
- O formulário precisa funcionar com o vídeo ainda em `processing`; publicar exige `ready`, título e categoria.
- Thumbnail: JPEG, PNG ou WebP até 2 MB (backend TD-03). Erros de tipo e tamanho não estão desenhados.
- Acessibilidade: os cartões de visibilidade formam um grupo de opções navegável por teclado.

---

## Screen: Tela de edição e publicação do vídeo

**Route:** `/videos/[publicId]/edit`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=156-2790 (node `GQWfeZlsBgxDq1AZLuOzI2:156:2790`)
**Purpose (from project-plan.md):** "Edição de vídeos a partir do painel"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| PageTitle | Presentational | ✗ | new | O frame diz "Channel Settings" (erro do desenho) |
| VideoForm | Server-connected | ✗ | `components/videos/video-form.tsx (new)` | see screen: Tela de envio com o formulário (todos os campos e botões) |
| VideoPreviewCard | Server-connected | ✓ | `components/videos/video-preview-card.tsx` | Sem "Filename" (a API não devolve); link, prévia com duração e qualidade |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Carregar os dados atuais do vídeo escolhido no painel | VideoForm | "Edição de vídeos a partir do painel" |
| Salvar as alterações de um vídeo já enviado | VideoForm | "Edição de vídeos a partir do painel" |

### Observations

- Mesmos campos, botões e verbos de publicação da tela de envio.
- `VideoPreviewCard` exige `fileName` hoje; precisa passar a ser opcional.
- Estados não desenhados: carregando, vídeo inexistente ou de outro usuário, `processing`, `failed`.

---

## Screen: Painel de vídeos do canal

**Route:** `/my-videos`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-1824 (node `GQWfeZlsBgxDq1AZLuOzI2:152:1824`)
**Purpose (from project-plan.md):** "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| TopNav | Server-connected | ✓ | `components/layout/top-nav.tsx` | Da fase 03; o avatar passa a abrir o menu da conta |
| SideNav | Local-interactive | ✓ | `components/layout/side-nav.tsx` | "Your videos" deixa de ser desabilitado e aponta para `/my-videos` |
| PageHeader "Channel content" | Presentational | ✗ | new | Subtítulo "Manage your videos and content" |
| Button "Upload video" | Local-interactive | ✓ | `components/ui/button.tsx` | Vai para `/upload` |
| VideoCount "24 videos" | Server-connected | ✗ | new | `total` da listagem |
| VideoRow | Server-connected | ✗ | `components/videos/channel-video-row.tsx (new)` | Miniatura, título, descrição e métricas; separador entre linhas. Miniatura e título abrem a edição |
| VideoThumbnail com duração | Server-connected | ✗ | new | Descrição e duração dependem da TD-06 |
| VideoStats (views, likes, comentários) | Server-connected | ✗ | new | Ícone e número; zero nesta fase (backend TD-05) |
| PublishedAgo "2 days ago" | Server-connected | ✗ | new | Só para publicados |
| VisibilityLabel "Public" | Server-connected | ✗ | new | Texto verde |
| StatusLabel (não desenhado) | Server-connected | ✗ | new | Acréscimo aprovado: rascunho, processando, falhou, publicado |
| Pagination (não desenhado) | Local-interactive | ✗ | `components/ui/pagination.tsx (new)` | Acréscimo aprovado: paginação por número |
| AccountMenu (frame `150:1267`) | Server-connected | ✗ | `components/layout/account-menu.tsx (new)` | Painel lateral "Account" com fechar, nome e `@nickname`; vale para todas as telas logadas |
| AccountMenuItem "Edit Channel" | Local-interactive | ✗ | new | Vai para `/settings/channel` |
| AccountMenu nome do canal | Local-interactive | ✗ | new | Abre a página pública `/c/<nickname>` |
| AccountMenuItem "Sign Out" | Server-connected | ✗ | new | Usa a rota de logout existente |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Exibir a lista paginada dos vídeos do canal com métricas, data e status | VideoRow | "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)" |
| Abrir a edição de um vídeo da lista | VideoRow | "Edição de vídeos a partir do painel" |
| Exibir o nome e o nickname do canal no menu da conta | AccountMenu | "Edição das informações do canal: nickname, nome e descrição" |
| Encerrar a sessão | AccountMenuItem "Sign Out" | "Logout" (Fase 02, pendência incluída por decisão do usuário) |

### Observations

- Fora, por decisão aprovada: "Filter", "Public", "Date", "Search your videos", "Sort by: Latest" e a busca do cabeçalho.
- O avatar desenhado no menu da conta fica fora (a API não tem avatar); usar a inicial, como no cabeçalho.
- Estados não desenhados: canal sem vídeos, carregando, erro, linha sem miniatura.
- Acessibilidade: o menu da conta precisa prender o foco e fechar com Esc.

---

## Screen: Página pública do canal

**Route:** `/c/[nickname]`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=155-1926 (node `GQWfeZlsBgxDq1AZLuOzI2:155:1926`)
**Purpose (from project-plan.md):** "Página pública do canal com informações e listagem de vídeos"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| ChannelHeader | Server-connected | ✗ | `components/channel/channel-header.tsx (new)` | Nome, `@nickname`, número de vídeos e descrição |
| SignInButton (não desenhado) | Local-interactive | ✓ | `components/ui/button.tsx` | Para visitante sem login, no lugar do "+" e do avatar |
| VideoGrid | Server-connected | ✗ | new | Quatro colunas no desenho |
| VideoCard | Server-connected | ✗ | `components/videos/video-card.tsx (new)` | Miniatura, título, nome do canal e tempo desde a publicação |
| Pagination (não desenhado) | Local-interactive | ✗ | `components/ui/pagination.tsx (new)` | Número da página na URL (TD-02) |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Exibir as informações públicas do canal | ChannelHeader | "Página pública do canal com informações e listagem de vídeos" |
| Listar os vídeos publicados e públicos do canal, por página | VideoGrid | "Página pública do canal com informações e listagem de vídeos" |

### Observations

- Fora, por decisão aprovada: as abas "Video" / "About", banner, avatar, inscritos, "Subscribe", sino, "Latest/Popular/Oldest", visualizações e o selo de verificado.
- O cartão aponta para `/v/<public_id>`, que só existe na fase 05.
- A página é acessível sem login; o desenho mostra só a versão logada do cabeçalho.
- Estados não desenhados: canal inexistente (404), canal sem vídeos.

---

## Screen: Configurações do canal

**Route:** `/settings/channel`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=154-1367 (node `GQWfeZlsBgxDq1AZLuOzI2:154:1367`)
**Purpose (from project-plan.md):** "Edição das informações do canal: nickname, nome e descrição"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| PageTitle "Channel Settings" | Presentational | ✗ | new | — |
| ChannelSummaryCard | Server-connected | ✗ | new | Nome, `@nickname` e número de vídeos; sem banner, avatar e inscritos |
| Card | Presentational | ✓ | `components/ui/card.tsx` | Resumo e "Basic Information" |
| ChannelForm | Server-connected | ✗ | `components/channel/channel-form.tsx (new)` | "Basic Information" |
| HandleField "Channel handle" | Local-interactive | ✓ | `components/ui/input.tsx` | É o `nickname`; avisar que links antigos deixam de funcionar |
| DisplayNameField "Display name" | Local-interactive | ✓ | `components/ui/input.tsx` | É o `name`; o `@` no valor desenhado é erro do desenho |
| DescriptionField | Local-interactive | ✗ | `components/ui/textarea.tsx (new)` | Até 1000 caracteres |
| Button "Cancel" | Local-interactive | ✓ | `components/ui/button.tsx` | Descarta as alterações |
| Button "Save Changes" | Server-connected | ✓ | `components/ui/button.tsx` | — |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Carregar os dados atuais do canal | ChannelForm | "Edição das informações do canal: nickname, nome e descrição" |
| Salvar nickname, nome e descrição do canal | Button "Save Changes" | "Edição das informações do canal: nickname, nome e descrição" |

### Observations

- "Last updated" fica fora por decisão aprovada.
- A contagem de vídeos não vem em `GET /channels/me`; pode vir do `total` de `GET /channels/me/videos`.
- Estados não desenhados: nickname já em uso (409), formato inválido (`^[a-z0-9_]{1,50}$`, `me` reservado), salvo com sucesso.

---

## Reconciliation summary

| Capability (project-plan.md) | Covered by | Screens |
|---|---|---|
| "Categorias de vídeo disponíveis na plataforma" | CategorySelect | Envio; Edição |
| "Edição das informações do vídeo: título, descrição, categoria e thumbnail customizada" | VideoForm, "Change Thumbnail", "Save Changes" | Envio; Edição |
| "Visibilidade do vídeo: público (aparece para todos) ou unlisted (somente via link)" | VisibilityOptions, "Save Changes" | Envio; Edição |
| "Fluxo de rascunho → publicação" | "Publish", "Unpublish" | Envio; Edição |
| "Painel de gerenciamento de vídeos do canal (thumbnail, título, visualizações, likes, comentários, tempo de publicação e status)" | VideoRow | Painel |
| "Edição de vídeos a partir do painel" | VideoRow, VideoForm | Painel; Edição |
| "Edição das informações do canal: nickname, nome e descrição" | ChannelForm, AccountMenu | Painel; Configurações |
| "Página pública do canal com informações e listagem de vídeos" | ChannelHeader, VideoGrid | Canal público |

## Open questions

- Estados sem desenho (carregando, vazio, erro, 404, validação, salvo, publicado): a tabela de estados será proposta no `/plan-resolve`, como na fase 03, e precisa de aprovação do usuário.
