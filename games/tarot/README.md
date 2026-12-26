# Tarot

Served by `apps/web` at `/tarot`, administered in the gamemaster at `/gamemaster/tarot`. Created from `template/` (`pnpm new-game tarot`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /tarot
pnpm dev:studio tarot           # its Sanity Studio
pnpm --filter @tarot/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
