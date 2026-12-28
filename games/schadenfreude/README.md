# Schadenfreude

Served by `apps/web` at `/schadenfreude`, administered in the gamemaster at `/gamemaster/schadenfreude`. Created from `template/` (`pnpm new-game schadenfreude`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /schadenfreude
pnpm dev:studio schadenfreude           # its Sanity Studio
pnpm --filter @schadenfreude/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
