# phase-05-video-watch-page-frontend — Screen Inventory

> **Phase:** Fase 05 — Página de Visualização do Vídeo
> **Status:** Validated
> **Date:** 2027-01-02
> **Screens in scope:** 1

Tela lida pelo Chrome (modo protótipo), a pedido do usuário, sem o MCP do Figma. Os nomes dos componentes são descritivos: os `node-id` por componente não foram capturados, só o da tela. As medidas não foram extraídas.

Vale para a tela a tabela "Approved differences from the design" de `docs/decisions/technical-decisions-phase-05-video-watch-page-frontend.md`.

---

## Screen: Página de visualização do vídeo

**Route:** `/v/[publicId]`
**Figma:** https://www.figma.com/design/GQWfeZlsBgxDq1AZLuOzI2/FC-Tube?node-id=152-2219 (node `GQWfeZlsBgxDq1AZLuOzI2:152:2219`)
**Purpose (from project-plan.md):** "Layout da página: vídeo principal + informações + sidebar com sugestões"

### Component inventory

| Component (Figma node) | Type | In DS? | Reuse? | Notes |
|---|---|---|---|---|
| TopNav | Server-connected | ✓ | `components/layout/top-nav.tsx` | Como está hoje: "Sign in" para visitante; sem busca nem microfone |
| VideoPlayer | Server-connected | ✗ | `components/watch/video-player.tsx (new)` | Media Chrome sobre `<video>` (TD-01); registra a visualização no primeiro play (TD-02) |
| PlayerControls (play/pause, mudo e volume, progresso, tempo, tela cheia) | Local-interactive | ✗ | new | Parte do VideoPlayer |
| VideoTitle | Presentational | ✗ | new | Até duas linhas no desenho |
| ChannelName | Local-interactive | ✗ | new | Link para `/c/<nickname>`; sem avatar, inscritos e "Subscribe" |
| DownloadButton (não desenhado) | Server-connected | ✓ | `components/ui/button.tsx` | Link no estilo do "Share", na linha de ações (TD-03) |
| DownloadIcon | Presentational | ✗ | `components/icons/download-icon.tsx (new)` | Ícone do botão |
| ViewsAndDate "10K views • 3 weeks ago" | Server-connected | ✗ | new | Topo do cartão da descrição |
| VideoDescription | Server-connected | ✗ | `components/watch/video-description.tsx (new)` | Recolhida em 3 linhas, com "Show more" / "Show less"; texto simples |
| SuggestionList (coluna da direita) | Server-connected | ✗ | `components/watch/suggestion-list.tsx (new)` | Até 12 itens, sem os filtros do desenho |
| SuggestionItem | Server-connected | ✗ | `components/watch/suggestion-item.tsx (new)` | Miniatura com duração, título, canal, visualizações e tempo; sem selo |

### Verbs of intent

| Verb | Component | Capability (project-plan.md) |
|---|---|---|
| Reproduzir o vídeo, pausar, ajustar o volume e avançar pela barra de progresso | VideoPlayer | "Player de vídeo com controles: play/pause, volume e barra de progresso" |
| Exibir o título e o canal do vídeo ao lado das sugestões | VideoTitle, ChannelName | "Layout da página: vídeo principal + informações + sidebar com sugestões" |
| Exibir a descrição do vídeo, recolhida ou expandida | VideoDescription | "Descrição do vídeo com expansão/recolhimento" |
| Registrar a visualização quando a reprodução começa | VideoPlayer | "Contagem de visualizações" |
| Exibir o total de visualizações | ViewsAndDate | "Contagem de visualizações" |
| Listar vídeos da mesma categoria | SuggestionList | "Sugestões de vídeos da mesma categoria na sidebar" |
| Exibir o vídeo a um visitante sem login | VideoPlayer | "Acesso anônimo à visualização de vídeos" |
| Baixar o arquivo do vídeo | DownloadButton | "Botão de download do vídeo" |
| Abrir um vídeo não listado pelo link direto | VideoPlayer | "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)" |

### Observations

- O quadro não tem menu lateral: a página não usa o `SideNav` das outras telas, e `app/(app)/layout.tsx` o inclui.
- O botão de menu do `TopNav` continua sem ação.
- O desenho é de tela larga; responsividade é da Fase 07.
- Acessibilidade: o botão de expandir a descrição precisa indicar o estado; os controles do player precisam funcionar por teclado.
- Interação: um item da lateral abre `/v/<public_id>` do vídeo escolhido.

---

## Reconciliation summary

| Capability (project-plan.md) | Covered by | Screens |
|---|---|---|
| "Player de vídeo com controles: play/pause, volume e barra de progresso" | VideoPlayer | `/v/[publicId]` |
| "Layout da página: vídeo principal + informações + sidebar com sugestões" | VideoTitle, ChannelName | `/v/[publicId]` |
| "Descrição do vídeo com expansão/recolhimento" | VideoDescription | `/v/[publicId]` |
| "Contagem de visualizações" | VideoPlayer, ViewsAndDate | `/v/[publicId]` |
| "Sugestões de vídeos da mesma categoria na sidebar" | SuggestionList | `/v/[publicId]` |
| "Acesso anônimo à visualização de vídeos" | VideoPlayer | `/v/[publicId]` |
| "Botão de download do vídeo" | DownloadButton | `/v/[publicId]` |
| "Vídeos unlisted acessíveis apenas via link direto (sem aparecer em listagens)" | VideoPlayer | `/v/[publicId]` |

## Open questions

- Estados sem desenho, a propor no `/plan-resolve`: vídeo inexistente ou não publicado, falha ao carregar a página, carregando, falha na reprodução, sem descrição, descrição curta (sem botão) e sem sugestões.
