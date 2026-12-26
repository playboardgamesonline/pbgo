# Yam's

Served by `apps/web` at `/yams`, administered in the gamemaster at `/gamemaster/yams`. Created from `template/` (`pnpm new-game yams`).

```bash
pnpm dev                          # apps/web on http://localhost:3100, this game at /yams
pnpm dev:studio yams           # its Sanity Studio
pnpm --filter @yams/engine test
pnpm typecheck
```

See `CLAUDE.md` and the full guide `template/docs/GAME_GUIDE.md`.
