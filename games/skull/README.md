# Skull

Served by `apps/web` at `/skull`, administered in the gamemaster at `/gamemaster/skull`. Created from `template/` (`pnpm new-game skull`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /skull
pnpm dev:studio skull           # its Sanity Studio
pnpm --filter @skull/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
