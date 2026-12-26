// The machine's check of a step: what the skill's own commands say of what the sub-agent left. The verdict is the command's exit code; this only chooses what the owner reads. Run after
// the sub-agent's report (`pnpm game-flow gate`), and again when the owner validates, since the owner may have changed the files since.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { specPathsOf } from "@pbgo/games/rules-spec"
import { readScout } from "@pbgo/games/scout"
import type { Exec, ExecResult } from "./exec.ts"
import { publishedIds } from "./publish.ts"
import { gateArgs, stageLines } from "./stage.ts"
import { stepOf, type PipelineState } from "./state.ts"
import type { Game, StepDefinition } from "./steps.ts"
import { tilde } from "./text.ts"

export type CheckResult = { ok: boolean; lines: string[] }

/** What a check reaches out of itself. */
export type CheckDeps = {
  exec: Exec
  repoRoot: string
  /** the folder of the specs of the games, `docs/games` of the checkout */
  gamesDocs: string
  /** the documents, among these ids, that the platform's Sanity does not show as published, or not written since `since` (`null`: it could not be read) */
  missingPublished: (ids: string[], since: string | null) => Promise<string[] | null>
}

const printed = (...texts: string[]): string[] =>
  texts
    .join("\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "" && !line.startsWith("$ ") && !line.startsWith("> "))

/** A command's verdict: its exit code, and its lines without pnpm's echo of the command. */
function verdict(result: ExecResult): CheckResult {
  const lines = printed(result.stdout, result.stderr)
  return { ok: result.code === 0, lines: lines.length > 0 ? lines : [result.code === 0 ? "ok" : "failed"] }
}

/** What a game still lacks of its files, as the owner is asked for it (`pnpm check:assets`): its exit code is 1 while a file is neither there nor answered for. */
const assetsCheck = async (deps: CheckDeps, args: string[]): Promise<CheckResult> => verdict(await deps.exec("pnpm", ["check:assets", ...args], { cwd: deps.repoRoot, timeoutMs: 200_000 }))

/** The check of a step, as its definition says. */
export async function runCheck(step: StepDefinition, ctx: { deps: CheckDeps; game: Game; state: PipelineState }): Promise<CheckResult> {
  const { deps, game, state } = ctx
  const check = step.check
  switch (check.kind) {
    case "scout": {
      if (!existsSync(game.scoutFile)) return { ok: false, lines: [`no scout file was written (${tilde(game.scoutFile)}): the skill stopped before it, say what it asks`] }
      const parsed = readScout(readFileSync(game.scoutFile, "utf8"))
      if (parsed.scout === null) return { ok: false, lines: [`${tilde(game.scoutFile)} is not a scout file:`, ...parsed.problems.map((problem) => `  - ${problem}`)] }
      // a game that has its folder in the repo is judged as an existing one: the folder is no reason to refuse its scout file
      return verdict(await deps.exec("pnpm", ["check:scout", game.scoutFile, "--online", ...(game.folder ? ["--existing"] : [])], { cwd: deps.repoRoot, timeoutMs: 120_000 }))
    }
    case "rules": {
      if (!existsSync(specPathsOf(deps.gamesDocs, state.slug).rules)) return { ok: false, lines: [`no spec was written (docs/games/${state.slug}/rules.md): the skill stopped before it, say what it asks`] }
      return verdict(await deps.exec("pnpm", ["check:rules", state.slug, "--name", state.name], { cwd: deps.repoRoot, timeoutMs: 60_000 }))
    }
    case "table": {
      if (!existsSync(game.tableStudy)) return { ok: false, lines: [`no table study was written (${tilde(game.tableStudy)}): the skill stopped before it, say what it asks`] }
      // a game taken on without a rules spec is judged on the page alone
      const { rules } = specPathsOf(deps.gamesDocs, state.slug)
      const study = verdict(await deps.exec("pnpm", ["check:table", game.tableStudy, "--name", state.name, ...(existsSync(rules) ? ["--rules", rules] : [])], { cwd: deps.repoRoot, timeoutMs: 60_000 }))
      // the files the board needs are asked for from here on, while there is time to find them; the step of the art is the one that waits for the answers
      return study.ok ? { ok: true, lines: [...study.lines, ...(await assetsCheck(deps, [game.dir])).lines] } : study
    }
    case "pictures":
      return assetsCheck(deps, [game.dir, "--catalog", state.slug])
    case "art":
      return assetsCheck(deps, [game.dir, "--game", state.slug])
    case "stage": {
      const result = await deps.exec(process.execPath, [join(deps.repoRoot, "scripts", "check-game.mjs"), state.slug, ...gateArgs(check.gate)], { cwd: deps.repoRoot, timeoutMs: check.gate.tests ? 300_000 : 60_000 })
      const stage = { ok: result.code === 0, lines: stageLines(`${result.stdout}\n${result.stderr}`) }
      if (check.gate.stage !== "live") return stage
      // a file the owner said would come later is due now
      const files = await assetsCheck(deps, [game.dir, "--live"])
      return { ok: stage.ok && files.ok, lines: [...stage.lines, ...files.lines] }
    }
    case "published": {
      // the report the owner validated names the documents; the platform's public API is asked, and the skill's word that it published is not taken as done. A document that was in the catalog already
      // (a game of the Notion seed, an entry completed) counts only when it was written after the owner said the drafts were right: publishing it is writing it again
      const s = stepOf(state, step.id)
      const ids = publishedIds(s.report ?? "")
      if (ids.length === 0) return { ok: false, lines: ['the report does not say which documents publish would make public: ask the sub-agent for the sentence "Validate publishes N documents (ids)"'] }
      const missing = await deps.missingPublished(ids, s.gateAt)
      if (missing === null) return { ok: false, lines: [`the platform's Sanity could not be read to confirm the publication of ${ids.join(", ")}: try again, or look for it in the Studio`] }
      if (missing.length > 0) return { ok: false, lines: [`not published${s.gateAt ? " since the owner's ok" : ""}: ${missing.join(", ")}`, `published: ${ids.filter((id) => !missing.includes(id)).join(", ") || "none"}`] }
      return { ok: true, lines: [`published: ${ids.join(", ")}`] }
    }
  }
}

/** The stage of a game that has a folder, as `pnpm check:game` judges it (`null` when it cannot be read). */
export async function stageOf(deps: Pick<CheckDeps, "exec" | "repoRoot">, slug: string): Promise<string | null> {
  const result = await deps.exec(process.execPath, [join(deps.repoRoot, "scripts", "check-game.mjs"), slug, "--json"], { cwd: deps.repoRoot, timeoutMs: 30_000 })
  try {
    const parsed = JSON.parse(result.stdout) as { reached?: unknown }
    return typeof parsed.reached === "string" ? parsed.reached : null
  } catch {
    return null
  }
}

/** The owner validated the spec: its status and every reading that waited for their word become "validated" with the day (`pnpm check:rules --stamp`, which checks the page again). */
export async function stampRules(deps: Pick<CheckDeps, "exec" | "repoRoot">, state: PipelineState, day: string): Promise<CheckResult> {
  return verdict(await deps.exec("pnpm", ["check:rules", state.slug, "--name", state.name, "--stamp", "--date", day], { cwd: deps.repoRoot, timeoutMs: 60_000 }))
}
