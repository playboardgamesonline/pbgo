# Rami

Served by `apps/web` at `/rami`, administered in the gamemaster at `/gamemaster/rami`. Created from `template/` (`pnpm new-game rami`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /rami
pnpm dev:studio rami           # its Sanity Studio
pnpm --filter @rami/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
