// Where the working files of the games are, outside the repo: one definition for `pnpm game-flow`, `pnpm check:assets` and `pnpm check:game`. Pure Node, made of what Node strips as it is.
import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

/** The folder of a cloud session's project, which outlives the session: its own disk does not, so a game's files are never kept there. */
export const CLOUD_ASSETS = "/mnt/project-files/pipeline-assets"

/** `PBGO_ASSETS_DIR`, else the owner's `~/Companies/PBGO/assets`, else, on a machine that has no such folder (a cloud session), the project's folder when it is there. */
export function assetsDir(env: Record<string, string | undefined> = process.env, there: (path: string) => boolean = existsSync): string {
  if (env.PBGO_ASSETS_DIR) return env.PBGO_ASSETS_DIR
  const own = join(homedir(), "Companies", "PBGO", "assets")
  return !there(own) && there(CLOUD_ASSETS) ? CLOUD_ASSETS : own
}
