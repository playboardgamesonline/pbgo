# Hearts

Served by `apps/web` at `/hearts`, administered in the gamemaster at `/gamemaster/hearts`. Created from `template/` (`pnpm new-game hearts`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /hearts
pnpm dev:studio hearts           # its Sanity Studio
pnpm --filter @hearts/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
