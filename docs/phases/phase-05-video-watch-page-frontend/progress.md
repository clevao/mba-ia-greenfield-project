# phase-05-video-watch-page-frontend — Progress

**Status:** completed
**SIs:** 10/10 completed

### SI-05.0.1 — Infra: contrato da API e upstream falso
- **Status:** completed
- **Tests:** sem testes próprios; suíte existente passando
- **Observations:** none

### SI-05.0.2 — Ícone de download e lista de sugestões
- **Status:** completed
- **Tests:** 3 passing
- **Observations:**
  - `lib/video/views.ts` (formatViews) criado, não listado no plano.

### SI-05.0.3 — VideoDescription
- **Status:** completed
- **Tests:** 4 passing
- **Observations:** none

### SI-05.0.4 — VideoPlayer
- **Status:** completed
- **Tests:** 3 passing
- **Observations:**
  - `vitest.setup.ts` ganhou stub de `matchMedia`; o teste do player simula as listas de faixas que o jsdom não tem.
  - `package.json` ficou com `^4.19.5`, no padrão das outras dependências.
  - Controles claros sobre faixa escura (`--color-neutral-100`, `--overlay`), para seguir o quadro.
  - `MediaTimeRange` precisa de `grow`; sem isso a barra de progresso some (achado na captura de tela).

### SI-05.1 — Leitura no servidor
- **Status:** completed
- **Tests:** 6 passing
- **Observations:** none

### SI-05.2 — Rota BFF de visualização
- **Status:** completed
- **Tests:** 5 passing
- **Observations:** none

### SI-05.3 — Rota BFF de download
- **Status:** completed
- **Tests:** 4 passing
- **Observations:** none

### SI-05.4.0 — Drift audit
- **Status:** completed
- **Tests:** no tests (audit-only)
- **Observations:**
  - Quadro lido pelo Chrome (regra do usuário); o skill `figma:figma-implement-design` não existe nesta instalação. `TopNav` e `Button` alinhados. Feito antes de 05.1–05.3 (independente).

### SI-05.4a — Tela (visual shell)
- **Status:** completed
- **Tests:** no tests (visual shell); build passa
- **Observations:** none

### SI-05.4b — Tela (lógica & wiring)
- **Status:** completed
- **Tests:** 2 unit + 10 E2E passing
- **Observations:**
  - Vídeo falso em WebM (`tests/media/tiny.webm`).
  - O cenário de download usa um servidor local e um Chromium próprio: `page.route` não vê a requisição redirecionada.
  - E2E rodado na imagem `mcr.microsoft.com/playwright:v1.60.0-noble` contra `next start` (Node do host é 12; no `next dev` o MSW não intercepta).
  - `playwright-cli` não foi carregado; o roteiro foi escrito no padrão dos E2E existentes.
  - Testes rodados direto, sem subagente.

## Verificação final

- Vitest 316/316 (67 arquivos), E2E 47/47, `tsc --noEmit` ok, lint sem erros (1 aviso anterior em `signup-form.tsx`), `npm run build` ok.
