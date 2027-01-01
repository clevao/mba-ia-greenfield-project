# phase-03-video-upload — Progress

**Status:** completed
**SIs:** 7/7 completed

### SI-03.1 — Preparar armazenamento, fila e configuração
- **Status:** completed
- **Tests:** no tests
- **Observations:**
  - `@nestjs/bullmq` fixado em ^11 (12.x acompanha o NestJS 12) e `bullmq` em ^5.
  - `npm audit` passou de 108 para 110 vulnerabilidades após instalar as dependências.
  - `env.validation.integration-spec.ts` ganhou as credenciais de armazenamento nas variáveis obrigatórias.

### SI-03.2 — Implementar o serviço de armazenamento
- **Status:** completed
- **Tests:** 8 passing
- **Observations:** none

### SI-03.3 — Criar a entidade Video
- **Status:** completed
- **Tests:** 13 passing
- **Observations:**
  - A relação `Channel.videos` exigiu incluir `Video` nas listas de entidades dos testes existentes e apagar `videos` primeiro em `cleanAllTables`.
  - `migrations.integration-spec.ts` passou a cobrir a terceira migration.

### SI-03.4 — Implementar o upload com pré-cadastro em rascunho
- **Status:** completed
- **Tests:** 27 passing (18 unit/integração, 9 e2e)
- **Observations:**
  - Variável nova `QUEUE_PREFIX` (os testes usam `test`) para um worker de desenvolvimento não consumir jobs de teste.
  - `openapi.json` foi gerado a partir de `dist/`; também atualizou rotas antigas que estavam defasadas no arquivo.

### SI-03.5 — Processar o vídeo no worker
- **Status:** completed
- **Tests:** 21 passing
- **Observations:**
  - A configuração comum a API e worker foi extraída para `src/core.module.ts`.
  - `ffmpeg`/`ffprobe` só aceitam o protocolo `file` e os formatos MP4/MOV/MKV/WebM (arquivos enviados não são confiáveis).
  - API e worker compartilham a imagem `streamtube-nestjs`; o worker roda com `ts-node --transpile-only` e não recarrega ao editar o código.

### SI-03.6 — Expor consulta, streaming e download
- **Status:** completed
- **Tests:** 40 passing (25 unit/integração, 15 e2e de upload e entrega)
- **Observations:** none

### SI-03.7 — Limpar uploads abandonados
- **Status:** completed
- **Tests:** 4 passing
- **Observations:** none

## Verificação final

- Unit + integração: 211/211. E2E: 67/67. `tsc --noEmit`, `npm run build` e lint (0 erros, 23 avisos já existentes) sem falhas.
- Depois da primeira execução, o `lint --fix` exigiu ajustes em três arquivos de teste; lint, tipos, e2e, o teste do worker e o build foram repetidos.
- **Pendente:** conferência manual do upload de um arquivo próximo de 10 GB.
