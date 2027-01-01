# phase-04-video-channel-management — Progress

**Status:** completed
**SIs:** 7/7 completed

### SI-04.1 — Criar categorias e o schema de publicação
- **Status:** completed
- **Tests:** 19 passing
- **Observations:**
  - Testes rodam no banco streamtube_test (DB_NAME e DB_DATABASE), para não apagar a conta de teste do banco de desenvolvimento.
  - Os specs existentes passaram a registrar Category no DataSource, porque a relação de Video a alcança; VideoProcessingModule também.
  - Criados test/support/e2e-app.ts e src/test/seed-categories.ts para os E2E da fase.

### SI-04.2 — Editar informações do vídeo
- **Status:** completed
- **Tests:** 18 unit/integração, 11 e2e passing
- **Observations:**
  - errorResponse saiu de videos.controller para common/openapi, para os controllers novos reusarem.
  - Criados src/test/videos-test-module.ts e src/test/seed-video.ts.

### SI-04.3 — Publicar e despublicar vídeo
- **Status:** completed
- **Tests:** 11 unit/integração, 3 e2e passing
- **Observations:** none

### SI-04.4 — Enviar thumbnail customizada
- **Status:** completed
- **Tests:** 42 unit/integração, 4 e2e passing
- **Observations:**
  - FileTypeValidator importa file-type como ESM: o script test:e2e passou a usar NODE_OPTIONS=--experimental-vm-modules; sem a flag toda imagem é recusada sob Jest.
  - tsconfig.json: "multer" adicionado a types; @types/multer instalado como dependência de desenvolvimento.
  - O tipo e a extensão gravados vêm da assinatura do arquivo, não do content-type declarado.

### SI-04.5 — Listar os vídeos do painel
- **Status:** completed
- **Tests:** 2 unit/integração, 3 e2e passing
- **Observations:**
  - Usuário sem canal recebe página vazia em GET /channels/me/videos.

### SI-04.6 — Editar o canal
- **Status:** completed
- **Tests:** 30 unit/integração, 4 e2e passing
- **Observations:** none

### SI-04.7 — Expor a página pública do canal
- **Status:** completed
- **Tests:** 32 unit/integração, 4 e2e passing
- **Observations:**
  - openapi.json é gerado a partir do build (npm run build e node dist/openapi-export.js), onde o plugin do Swagger roda.
