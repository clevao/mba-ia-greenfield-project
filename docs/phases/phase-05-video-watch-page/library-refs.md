---
libs:
  "ioredis":
    version: "5.11.1"
    context7_id: "/redis/ioredis"
    fetched_at: "2027-01-02T11:08:31-03:00"
sources_mtime:
  docs/decisions/technical-decisions-phase-05-video-watch-page.md: "2027-01-02T11:07:55.552000500-03:00"
---

### ioredis

Usage in this scope: the repeated-view window (phase-05-video-watch-page/TD-04), 1 hour per viewer and video.

- Installed today as a dependency of `bullmq` 5.81.6; declare it as a direct dependency in `nestjs-project/package.json`.
- Arguments of `set` go straight to the Redis server ([README v5.11.1](https://github.com/redis/ioredis/blob/v5.11.1/README.md)): `redis.set("key", "data", "EX", 60)`.
- The window needs `redis.set(key, "1", "EX", 3600, "NX")`. A successful `SET` resolves to `"OK"`. With `NX` on an existing key, the Redis `SET` command writes nothing and replies nil, which ioredis returns as `null`; the fetched README excerpt does not show this case, so cover it in the integration test.
- Import as `import { Redis } from "ioredis"`; the default import still works but is to be deprecated.
- Connection settings come from the existing `queueConfig` (`REDIS_HOST`, `REDIS_PORT`).
