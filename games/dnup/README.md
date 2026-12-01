# dnup

Served by `apps/web` at `/dnup`, administered in the gamemaster at `/gamemaster/dnup`. Created from `template/` (`pnpm new-game dnup`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /dnup
pnpm dev:studio dnup           # its Sanity Studio
pnpm --filter @dnup/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
