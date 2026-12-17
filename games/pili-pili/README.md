# Pili Pili

Served by `apps/web` at `/pili-pili`, administered in the gamemaster at `/gamemaster/pili-pili`. Created from `template/` (`pnpm new-game pili-pili`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /pili-pili
pnpm dev:studio pili-pili           # its Sanity Studio
pnpm --filter @pili-pili/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
