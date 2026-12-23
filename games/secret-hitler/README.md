# Secret Hitler

Served by `apps/web` at `/secret-hitler`, administered in the gamemaster at `/gamemaster/secret-hitler`. Created from `template/` (`pnpm new-game secret-hitler`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /secret-hitler
pnpm dev:studio secret-hitler           # its Sanity Studio
pnpm --filter @secret-hitler/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
