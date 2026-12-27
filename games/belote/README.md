# Belote

Served by `apps/web` at `/belote`, administered in the gamemaster at `/gamemaster/belote`. Created from `template/` (`pnpm new-game belote`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /belote
pnpm dev:studio belote           # its Sanity Studio
pnpm --filter @belote/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
