import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

/** The game this folder seeds. The project id is also `sanityProjectId` of the registry: `pnpm go-live` makes the project and writes it there, then it is copied here. `seed.test.ts` checks that both agree */
export const SLUG = "schadenfreude"
export const PROJECT_ID = "__SANITY_PROJECT_ID__"
export const DATASET = "production"

export const CONTENT_DIR = dirname(fileURLToPath(import.meta.url))
export const GAME_DIR = resolve(CONTENT_DIR, "..")
export const REPO_ROOT = resolve(GAME_DIR, "../..")

/** Where the write token lives (git-ignored) */
export const ENV_FILE = resolve(REPO_ROOT, "apps/web/.env.local")
