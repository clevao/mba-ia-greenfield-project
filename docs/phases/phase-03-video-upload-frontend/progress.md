# phase-03-video-upload-frontend — Progress

**Status:** in_progress
**SIs:** 19/19 completed

### SI-03.0.1 — Infra: install the progress primitive
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - A CLI do shadcn adicionou o pacote `cn` e gerou `import { cn } from "cn"`; a dependência foi desfeita e o import aponta para `@/lib/utils`. Conferir o mesmo em próximos `shadcn add`.
  - Foi preciso mapear `--color-progress-track` no `@theme inline` para existir a classe `bg-progress-track`.

### SI-03.0.2 — Icons of the shell
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - Formas dos ícones desenhadas à mão (estilo Material), não exportadas do Figma.

### SI-03.0.3 — Icons of the upload views
- **Status:** completed
- **Tests:** no tests
- **Observations:** none

### SI-03.0.4 — Minimal header and side menu
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - O botão de menu não tem comportamento: o plano trata o shell como apresentacional.

### SI-03.0.5 — Upload row and preview card
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - O `progress.tsx` do shadcn não repassava `value` ao Root (sem `aria-valuenow`); corrigido.

### SI-03.1 — Infra: sync the video contract
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - `types.gen.ts` também passou a trazer os campos dos DTOs de auth, antes vazios.

### SI-03.2 — BFF routes that start and feed an upload
- **Status:** completed
- **Tests:** 18 passing (junto com SI-03.3)
- **Observations:** none

### SI-03.3 — BFF routes that finish, abort and follow an upload
- **Status:** completed
- **Tests:** incluídos nos 18 da SI-03.2
- **Observations:** none

### SI-03.4 — Authenticated route group and return after login
- **Status:** completed
- **Tests:** 26 passing (lib/auth e login-form)
- **Observations:**
  - `route.ts` de login ainda faz `console.log` dos tokens (fora do escopo).

### SI-03.5 — Upload engine
- **Status:** completed
- **Tests:** 53 passing (SI-03.5 a 03.8)
- **Observations:** none

### SI-03.6 — Resume an interrupted upload
- **Status:** completed
- **Tests:** incluídos nos 53 da SI-03.5
- **Observations:**
  - Escolher outro arquivo com um envio interrompido inicia um novo; o rascunho antigo fica no servidor.

### SI-03.7 — Processing status and video formatting
- **Status:** completed
- **Tests:** incluídos nos 53 da SI-03.5
- **Observations:** none

### SI-03.8 — Where a running upload lives (Setup)
- **Status:** completed
- **Tests:** incluídos nos 53 da SI-03.5
- **Observations:** none

### SI-03.9.0 — Drift audit: Tela de upload de vídeo
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - Ícones comparados só visualmente; os SVGs do Figma não foram baixados.

### SI-03.9a — Tela de upload de vídeo (visual shell)
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - A página usa um `upload-screen.tsx` (não previsto) que troca entre a zona e a visão de envio.
  - Conferida por captura de tela na verificação final.

### SI-03.9b — Tela de upload de vídeo (lógica & wiring)
- **Status:** completed
- **Tests:** componente e E2E passando
- **Observations:**
  - O Node do host é 12.18.3 e não há navegadores do Playwright instalados.

### SI-03.10.0 — Drift audit: Tela de envio e processamento
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - Auditado o card do envio (nó 156:2136) e o CardVideoConfig (156:3170).

### SI-03.10a — Tela de envio e processamento (visual shell)
- **Status:** completed
- **Tests:** no tests
- **Observations:** none

### SI-03.10b — Tela de envio e processamento (lógica & wiring)
- **Status:** completed
- **Tests:** componente e E2E passando
- **Observations:**
  - Cenário 1.1 libera as 3 partes e confere 100%; o avanço parte a parte não é afirmado no E2E.


## Verificação final (2027-01-01)

- Vitest completo: 34 arquivos, 165 testes passando. `tsc --noEmit` limpo; lint sem erros (1 aviso antigo em `signup-form.tsx`).
- `npm run build` passa com `API_URL` e `SESSION_PASSWORD` de exemplo (não há `.env` local).
- Servidor de produção com a API simulada: login, `/upload`, criação, conclusão e consulta até `ready` responderam como esperado (só HTTP, sem navegador).
- E2E: 19/19 passando na imagem `mcr.microsoft.com/playwright:v1.60.0-noble`, na rede do container, contra `next start` com a API simulada (Node do host é 12).
- Visual: zona de upload, envio e pronto conferidos por captura de tela contra o Figma (tema claro).
- Backend real (`next start`): login, envio de um MP4 de 12 s (1 parte) ao SeaweedFS, processamento pelo worker e estado `ready` conferidos num navegador.
- Pendente: retomada de envio interrompido contra o backend real.
- Observado: a duração sobre a miniatura não tem fundo e fica ilegível em imagens claras.
- Fora do escopo: em `next dev`, o MSW de `instrumentation.ts` registra mas não intercepta (login responde 500), também sem os handlers de vídeo.
