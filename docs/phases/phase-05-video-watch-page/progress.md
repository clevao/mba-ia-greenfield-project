# phase-05-video-watch-page — Progress

**Status:** completed
**SIs:** 5/5 completed

### SI-05.1 — Preparar o schema e a configuração da visualização
- **Status:** completed
- **Tests:** 21 passing
- **Observations:** none

### SI-05.2 — Expor os dados do vídeo para assistir
- **Status:** completed
- **Tests:** 15 passing
- **Observations:** none

### SI-05.3 — Baixar o vídeo sem login
- **Status:** completed
- **Tests:** 13 passing
- **Observations:** none

### SI-05.4 — Contar visualizações
- **Status:** completed
- **Tests:** 15 passing
- **Observations:**
- `main.ts` does not call `enableShutdownHooks()`, so on a process signal neither the Redis client nor the queue connection is closed; `app.close()` does close the client.

### SI-05.5 — Sugerir vídeos da mesma categoria
- **Status:** completed
- **Tests:** 16 passing
- **Observations:**
- `npm run openapi:export` runs through `ts-node`, without the Swagger CLI plugin, and empties the DTO schemas; `openapi.json` was generated with `npm run build` followed by `node dist/openapi-export.js`. The script should be fixed in a separate task.
- The `test:e2e` script has no `--runInBand`, although `nestjs-project/CLAUDE.md` says it is configured; without the flag the suites share the database in parallel and fail (21 of 112). With it, 112 of 112 pass.
