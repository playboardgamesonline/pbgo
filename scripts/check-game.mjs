#!/usr/bin/env node
// How far a game has got on its way from a name to live, from what is in the repo. A game goes through six stages, each with checks a machine can make:
//   scaffold → engine → binding → board → content → live
// Usage: pnpm check:game <slug>                  every stage, as a report (exit 0)
//        pnpm check:game <slug> --stage engine   a gate: exit 1 when a check up to that stage fails, so "ready for the next step" is a command
//        pnpm check:game <slug> --only content   a gate for one stage alone: exit 1 when a check of that stage fails, whatever the stages before it say (a step done out of order)
//        pnpm check:game --all                   every game of the registry: the last stage it passed, and what stops it
//        pnpm check:game <slug> --json           one line of JSON (slug, missing, reached, failing): what `pnpm game-flow` reads
//        pnpm check:game <slug> --tests          also runs the tests of the game's engine (with any other flag, but not `--all`)
//        pnpm check:game <slug> --online         also asks Sanity whether the game's project is there and has the logo and the rules published (any other flag, and `--all`, as well)
// A check is `ok`, `warn` (look at it: a convention or something only a person can judge) or `fail` (the stage is not done). What a machine cannot see, the words of the rules, the look of the board, a table played with two seats, is in the skills
// (`.claude/skills/engine-rules`, `engine-board`, `game-go-live`); this script is the part of them that does not need a person. It reads files only: no network, no build, no secret. The exceptions are `--tests`, which runs the engine's own, and `--online`:
// an id of the right shape is no proof of a project (the games that came with the old standalone repositories hold ids of projects that are gone), so it asks the public API of that project's production dataset, with no token.
import { spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
// Run by Node, which strips the types: the reading of a board (which pieces of the kit it loads, which three.js it writes itself) is the one `pnpm check:kit` prints and the tests of the boards keep
import { readBoard } from "../packages/games/src/board-kit.ts"
import { assetsDir } from "../packages/games/src/assets-dir.ts"
import { readWiring } from "../packages/games/src/game-wiring.ts"

// `PBGO_REPO_DIR` moves the repository it reads (a test's own world); it is this checkout's root otherwise
const ROOT = process.env.PBGO_REPO_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..")
const STAGES = ["scaffold", "engine", "binding", "board", "content", "live"]

/** The games of the registry, as the data the hub reads: slug, the project id, and whether the game is live and indexable. */
function registry() {
  const text = readFileSync(join(ROOT, "packages/games/src/registry.ts"), "utf8")
  return [...text.matchAll(/\{\s*slug:\s*"([^"]+)"([\s\S]*?)\n {2}\}/g)].map(([, slug, body]) => ({
    slug,
    projectId: body.match(/sanityProjectId:\s*"([^"]*)"/)?.[1] ?? "",
    live: /live:\s*true/.test(body),
    indexable: /indexable:\s*true/.test(body),
  }))
}

const exists = (dir, path) => existsSync(join(dir, path))
const read = (dir, path) => (exists(dir, path) ? readFileSync(join(dir, path), "utf8") : "")
/** Every file under a folder, as paths relative to it, skipping what is not code of the game. */
function walk(dir, base = dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    if (["node_modules", ".next", "dist", ".sanity"].includes(name)) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path, base) : [relative(base, path)]
  })
}
const sources = (dir) => walk(dir).filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file))
/** The lines of a file that are code: comments are the author talking, not the program. */
const codeLines = (text) => text.split("\n").flatMap((line, index) => (/^\s*(\/\/|\/\*|\*)/.test(line) ? [] : [[index + 1, line]]))
const list = (items, more = 3) => items.slice(0, more).join(", ") + (items.length > more ? ` and ${items.length - more} more` : "")

/** The board folders of a game: where `@pbgo/table` and three.js may be imported, so that the hub and the screens around the board load none of it. */
const BOARD_DIRS = ["src/components/board"]
const inBoard = (file) => BOARD_DIRS.some((dir) => file.startsWith(dir))

const IMPURE = [
  [/Date\.now\(|new Date\(|performance\.now\(/, "reads the clock"],
  [/process\.env|\bfetch\(|from "node:/, "does I/O"],
  [/from "(react|next|three)[/"]|from "@react-three/, "imports UI code"],
]

/**
 * Whether Sanity knows the project, from its production dataset on the public API (`pnpm go-live` makes the dataset public; a private one asks for a token, which still says the project is there). `gone`: the dataset is not found, the project
 * is gone or belongs to no account of ours. `unknown`: no answer, or one that says nothing of it (a rate limit, a server error).
 */
async function probeProject(id) {
  try {
    const res = await fetch(`https://${id}.api.sanity.io/v2025-02-19/data/query/production?query=1`, { signal: AbortSignal.timeout(15_000) })
    if (res.status === 404) return "gone"
    return [200, 401, 403].includes(res.status) ? "alive" : "unknown"
  } catch {
    return "unknown"
  }
}

/** What the published settings of a game have of the two things every live game shows on its screen, its logo and its rules in English (a file or an address). `null`: Sanity did not say. */
async function readHouseFiles(id) {
  const query = '*[_id == "settings"][0]{ "logo": defined(logo.asset), "rules": defined(rulesPdfEnFile.asset) || defined(rulesPdfEn) }'
  try {
    const res = await fetch(`https://${id}.api.sanity.io/v2025-02-19/data/query/production?query=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(15_000) })
    return res.ok ? ((await res.json()).result ?? { logo: false, rules: false }) : null
  } catch {
    return null
  }
}

/** The template is no game of the registry (the site serves it nowhere), only the model that `pnpm new-game` copies: it is checked as a game that has not got far, with the stand-in id of its Studio. */
const TEMPLATE_ENTRY = { slug: "template", live: false, indexable: false, projectId: "3t296gee", model: true }

/** The checks, in the order of the stages. Each gets the game and answers `[level, message]`. */
const CHECKS = [
  ["scaffold", "registered", (g) => (g.entry?.model ? ["ok", "the model that `pnpm new-game` copies: out of the registry, so the site serves it nowhere"] : g.entry ? ["ok", `registered (live ${g.entry.live}, indexable ${g.entry.indexable})`] : ["fail", "not in packages/games/src/registry.ts: run `pnpm new-game <slug>`"])],
  [
    "scaffold",
    "sanity project",
    (g) => {
      if (!g.entry) return ["fail", "no entry, so no Sanity project"]
      const id = g.entry.projectId
      if (!id || id.startsWith("__")) return ["fail", "no Sanity project yet: `pnpm go-live <slug>` (`game-new` stopped half-way)"]
      if (g.project === null) return ["ok", `Sanity project ${id} (the shape of the id only: \`--online\` asks Sanity)`]
      if (g.project === "alive") return ["ok", `Sanity project ${id} (its production dataset answers)`]
      if (g.project === "gone") return ["fail", `Sanity project ${id} is not found (its production dataset answers 404): the id came with the game's old repository, or the project was deleted. \`pnpm go-live ${g.slug}\` says which under the Sanity login, and \`--new-project\` makes a new one`]
      return ["warn", `Sanity project ${id}: Sanity did not answer, so only the shape of the id is checked`]
    },
  ],
  [
    "scaffold",
    "files",
    (g) => {
      const need = ["package.json", "CLAUDE.md", "src/index.ts", "src/server.ts", "packages/engine/package.json", "apps/studio/sanity.config.ts"].filter((file) => !exists(g.dir, file))
      return need.length ? ["fail", `missing ${list(need, 6)}`] : ["ok", "the packages of a game are there"]
    },
  ],
  [
    "engine",
    "rules spec",
    (g) =>
      exists(ROOT, `docs/games/${g.slug}/rules.md`)
        ? ["ok", `the rules spec is there (docs/games/${g.slug}/rules.md): \`pnpm check:rules ${g.slug}\` says whether its shape is right`]
        : ["warn", `no rules spec (docs/games/${g.slug}/rules.md): \`game-rules-spec\` writes it, and the engine is written from it`],
  ],
  [
    "engine",
    "own engine",
    (g) => {
      const index = read(g.dir, "packages/engine/src/index.ts")
      if (!index) return ["fail", "packages/engine/src/index.ts is missing"]
      return /\.\/demo/.test(index) || exists(g.dir, "packages/engine/src/demo") ? ["fail", "still the template's demo engine (`src/demo`)"] : ["ok", "the engine is the game's own"]
    },
  ],
  ["engine", "exports GAME", (g) => (/\bGAME\b/.test(read(g.dir, "packages/engine/src/index.ts")) ? ["ok", "the engine exports `GAME`"] : ["fail", "the engine does not export `GAME`"])],
  [
    "engine",
    "pure",
    (g) => {
      const found = []
      for (const file of sources(join(g.dir, "packages/engine/src"))) {
        for (const [line, code] of codeLines(read(g.dir, join("packages/engine/src", file)))) {
          for (const [pattern, why] of IMPURE) if (pattern.test(code)) found.push(`${file}:${line} ${why}`)
          // `Math.random` is allowed as the default of a seed in `setup` and nowhere else
          if (/Math\.random\(/.test(code) && !/seed\s*=.*Math\.random/.test(code)) found.push(`${file}:${line} draws from Math.random`)
        }
      }
      return found.length ? ["fail", `an engine never does that: ${list(found)}`] : ["ok", "no clock, no I/O, no UI, no stray Math.random"]
    },
  ],
  [
    "engine",
    "up to date",
    (g) => {
      const src = join(g.dir, "packages/engine/src")
      const files = sources(src)
      const all = (pattern) => files.some((file) => pattern.test(read(g.dir, join("packages/engine/src", file))))
      const behind = []
      // A view carries `standings` in its code (or `sharedScores`, for players who share a score: a table on one side, teams), or says that the score is secret by design (the points of Courtisans are known at the end only) with a line `// standings: none, <why>`
      const carries = files.some((file) => codeLines(read(g.dir, join("packages/engine/src", file))).some(([, code]) => /\b(standings|sharedScores)\b/.test(code)))
      if (!carries && !all(/^\s*\/\/\s*standings:\s*none\b/m)) behind.push("no `standings` in the view (the HUD lists no points): carry it, or `sharedScores` when players share a score, or say that the score is secret by design with a line `// standings: none, <why>` where the view is built")
      const definition = read(g.dir, "packages/engine/src/game.ts")
      if (!/^\s*progress\b/m.test(definition)) behind.push("no `progress` in the definition")
      if (!/^\s*\.\.\.FLOW\b/m.test(definition)) behind.push("the moves are not on the flow of the kit (`defineFlow`, spread in the definition: docs/engine/01-the-game/15-the-flow.md)")
      if (!/^\s*scoreLines\b/m.test(definition)) behind.push("no `scoreLines` in the definition (the end screen lists no score lines)")
      if (/^\s+(label|help):/m.test(read(g.dir, "packages/engine/src/options.ts")) || /\blabel:/.test(read(g.dir, "packages/engine/src/results.ts"))) behind.push("words in the options or the score lines (they are keys, the words are the game's Sanity)")
      if (!exists(g.dir, "packages/engine/src/conformance.test.ts") && !exists(g.dir, "src/conformance.test.ts")) behind.push("the contract suite is not run (conformance.test.ts)")
      return behind.length ? ["warn", `behind the engine of today: ${behind.join("; ")}`] : ["ok", "standings, progress, the flow of the kit, score lines, no words in the engine, the contract suite runs"]
    },
  ],
  [
    "engine",
    "tests",
    (g) => {
      const tests = walk(join(g.dir, "packages/engine/src")).filter((file) => /\.test\.ts$/.test(file))
      if (tests.length === 0) return ["fail", "the engine has no test"]
      if (g.tests) {
        const run = spawnSync("pnpm", ["exec", "vitest", "run", "--reporter=dot"], { cwd: join(g.dir, "packages/engine"), encoding: "utf8", timeout: 300_000, env: { ...process.env, NO_COLOR: "1" } })
        const count = run.stdout?.match(/Tests\s+(.+)/)?.[1]?.trim() ?? "they did not run"
        if (run.status !== 0) return ["fail", `the tests of the engine do not pass (${count}): \`pnpm --filter @${g.slug}/engine test\``]
      }
      const layers = ["setup", "game", "view", "simulation"].filter((name) => !tests.some((file) => file.endsWith(`${name}.test.ts`)))
      return layers.length ? ["warn", `${tests.length} test files, none named ${list(layers.map((name) => `${name}.test.ts`))} (the layers of docs/engine/04-build-a-game/07-testing.md)`] : ["ok", `${tests.length} test files, the layers of the guide are there${g.tests ? ", and they pass" : ""}`]
    },
  ],
  [
    "binding",
    "exports GAME",
    (g) => (/\bGAME\b/.test(read(g.dir, "src/index.ts")) && !/No engine \(`?GAME`?\) yet/.test(read(g.dir, "src/index.ts")) ? ["ok", "the binding exports `GAME`"] : ["fail", "the binding does not export `GAME`: the game is not playable"]),
  ],
  [
    "binding",
    "engine dependency",
    (g) => {
      const pkg = JSON.parse(read(g.dir, "package.json") || "{}")
      const name = `@${g.slug}/engine`
      if (pkg.dependencies?.[name]) return ["ok", `${name} is a dependency of the binding`]
      return ["fail", pkg.devDependencies?.[name] ? `${name} is only a dev dependency: src/index.ts imports it at runtime` : `${name} is not a dependency of the binding`]
    },
  ],
  [
    "binding",
    "tests",
    (g) => {
      const need = ["conformance", "takeover", "error-codes"].filter((name) => !exists(g.dir, `src/${name}.test.ts`))
      return need.length ? ["fail", `missing ${list(need.map((name) => `src/${name}.test.ts`))}`] : ["ok", "conformance, takeover and error codes are tested"]
    },
  ],
  [
    "binding",
    "tests run",
    (g) => (/src\/\*\*\/\*\.test\.ts/.test(read(g.dir, "vitest.config.ts")) ? ["ok", "vitest.config.ts runs the tests of src"] : ["fail", "vitest.config.ts does not include src/**/*.test.ts: the binding's tests would never run (the older games ran only content/**)"]),
  ],
  ["binding", "look", (g) => (exists(g.dir, "src/lib/ui-theme.ts") && exists(g.dir, "src/lib/skin.ts") ? ["ok", "skin and in-game theme are there"] : ["warn", "no src/lib/skin.ts or ui-theme.ts: the game has the default look"])],
  ["board", "a board", (g) => (BOARD_DIRS.some((dir) => exists(g.dir, dir) && walk(join(g.dir, dir)).length > 0) ? ["ok", "there is a board"] : ["fail", "no board yet (src/components/board)"])],
  [
    "board",
    "lazy",
    (g) => {
      const found = sources(join(g.dir, "src")).filter((file) => !inBoard(join("src", file)) && /from "(@pbgo\/table|three|@react-three\/[^"]*)"/.test(read(g.dir, join("src", file))))
      return found.length ? ["fail", `@pbgo/table or three.js imported outside the board folder: ${list(found)}`] : ["ok", "three.js is only in the board's lazy chunk"]
    },
  ],
  [
    "board",
    "kit",
    (g) => {
      if (!g.board) return ["warn", "no board to read"]
      if (!g.board.names.includes("Table")) return ["fail", "the board takes no `Table` from @pbgo/table: the canvas, the camera, the lights and the mat are the kit's and the same for every game, so that a change of the kit reaches the board (template/src/components/board/scene.tsx is the model)"]
      if (!g.board.names.includes("PlayerSeat")) return ["warn", "the board takes no `PlayerSeat` from @pbgo/table: the plate of a player is the kit's too (docs/engine/02-components/03-seats.md)"]
      return ["ok", `the board is built on @pbgo/table: ${g.board.names.length} pieces, which load ${g.board.kit.length} files of it (\`pnpm check:kit\` says which boards an edit there changes)`]
    },
  ],
  [
    "board",
    "house look",
    (g) => {
      // The template ships the look of the family (round plates, the platform's type, a cloth of the table) with stand-in colours marked `template-look`: the first slice of the board replaces them with the box's (the skill `engine-board`)
      const marked = sources(join(g.dir, "src")).filter((file) => read(g.dir, join("src", file)).includes("template-look"))
      if (g.entry?.model) return ["ok", "the model: its colours are stand-ins marked `template-look`, which a game replaces with its box's"]
      if (marked.length) return ["fail", `still the template's stand-in colours (\`template-look\` in ${list(marked)}): the table, the theme and the players take the box's colours (docs/engine/04-build-a-game/11-what-every-game-does.md, "The look")`]
      const odd = []
      if (/shape:\s*"square"/.test(read(g.dir, "src/lib/ui-theme.ts"))) odd.push("square plates (every game has round ones: `seat.shape: \"disc\"`)")
      if (/font-family|@font-face/.test(read(g.dir, "src/styles.css"))) odd.push("fonts in src/styles.css (a game's type is its Sanity settings' font files)")
      const scene = BOARD_DIRS.flatMap((dir) => sources(join(g.dir, dir)).map((file) => read(g.dir, join(dir, file)))).join("\n")
      const missing = ["gameCloth", "TABLE_VIGNETTE", "useLettering"].filter((name) => g.board && !scene.includes(name))
      if (missing.length) odd.push(`no ${list(missing)} in the board (the cloth of the table, its vignette, the game's lettering on the plates)`)
      return odd.length ? ["warn", `apart from the look of the family (fine when the game chose it with the owner): ${odd.join("; ")}`] : ["ok", "the look of the family: round plates, the game's own cloth, vignette and lettering"]
    },
  ],
  [
    "board",
    "screen",
    (g) => {
      if (!g.board) return ["warn", "no board to read"]
      const { missing, stale } = readWiring(ROOT, g.slug)
      if (missing.length) return ["fail", `the game leaves out what every game does: ${missing.map(({ what }) => what).join("; ")}. The models are template/src/components/game/game.tsx and template/packages/engine/src/demo/game.ts; a game with no use for one says why in packages/games/src/game-wiring.ts (a private game, in its own wiring.json)`]
      if (stale.length) return ["warn", `exceptions that are no longer true, to take out: ${list(stale)}`]
      return ["ok", "light, motif, moments, history, pauses, the line of the turn, the length, the undo: what every game does is there"]
    },
  ],
  [
    "board",
    "own drawing",
    (g) => {
      if (!g.board) return ["warn", "no board to read"]
      const own = [...g.board.elements, ...g.board.hooks]
      return own.length
        ? ["warn", `the board draws with three.js itself (${list(own, 6)}): look in docs/engine/02-components for the piece that draws it for every game, and ask the engine for the one that is missing; the test of the boards lists what each game draws itself (packages/games/src/boards.test.ts)`]
        : ["ok", "nothing is drawn with three.js outside the kit"]
    },
  ],
  [
    "board",
    "card powers",
    (g) => {
      // A card with a power has an `effect` in its Studio form (the skill `game-sanity-create`), and the board tells it above the hand while the card is looked at: the `hint` of a `ZoneCard`
      const schemas = sources(join(g.dir, "apps/studio/schemaTypes")).filter((file) => /name:\s*"effect"/.test(read(g.dir, join("apps/studio/schemaTypes", file))))
      if (!schemas.length) return ["ok", "no card with a power in the Studio (an `effect` field would say so)"]
      const told = BOARD_DIRS.some((dir) => sources(join(g.dir, dir)).some((file) => /\bhint\b\s*[:,}]/.test(read(g.dir, join(dir, file)))))
      return told
        ? ["ok", "the cards with a power tell it above the hand (the `hint` of the kit, docs/engine/02-components/35-card-hints.md)"]
        : ["fail", `the Studio gives cards an effect (${list(schemas)}) but no card of the board has a \`hint\`: pass \`hint: { title, text }\` to the cards of its \`Zone\` (docs/engine/02-components/35-card-hints.md)`]
    },
  ],
  [
    "board",
    "game ui lazy",
    (g) => (/dynamic\(/.test(read(g.dir, "src/ui.tsx")) ? ["ok", "src/ui.tsx loads the game lazily"] : ["warn", "src/ui.tsx does not load `Game` with `dynamic`: the hub would carry the board"]),
  ],
  [
    "board",
    "colours",
    (g) => {
      const hex = BOARD_DIRS.flatMap((dir) => sources(join(g.dir, dir)).map((file) => [join(dir, file), (read(g.dir, join(dir, file)).match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? []).length]))
      const total = hex.reduce((sum, [, count]) => sum + count, 0)
      return total ? ["warn", `${total} hex colours in the board (${list(hex.filter(([, count]) => count).map(([file]) => file))}): the colours of a game that asks for it come from its settings`] : ["ok", "no hex colour in the board"]
    },
  ],
  [
    "board",
    "browser check",
    (g) =>
      exists(g.dir, "check-board.config.mjs")
        ? ["ok", "check-board.config.mjs says how `pnpm check:board` presses the controls and rigs the cases"]
        : ["warn", "no check-board.config.mjs: `pnpm check:board` checks the platform's parts (the windows, a reload, the start) and presses nothing; write the game's part (`docs/scripts.md`, the model is games/flip-7)"],
  ],
  [
    "content",
    "studio guard",
    (g) => {
      if (!exists(g.dir, "apps/studio/studio-forms.test.ts")) return ["fail", "apps/studio/studio-forms.test.ts is missing (`game-sanity-create`)"]
      const studio = JSON.parse(read(g.dir, "apps/studio/package.json") || "{}")
      return studio.scripts?.test ? ["ok", "the Studio has its guard of forms"] : ["fail", "apps/studio/package.json has no `test` script: the guard of the forms would never run (it needs `vitest` and `@pbgo/content-kit` as dev dependencies too)"]
    },
  ],
  ["content", "seed", (g) => (exists(g.dir, "content/config.ts") && exists(g.dir, "content/seed.ts") ? ["ok", "the content is code with a seed"] : ["warn", "no content/config.ts and seed.ts: the content is not seeded as code (`docs/content-pipeline.md`)"])],
  [
    "content",
    "plan",
    (g) => {
      const notes = read(g.dir, "CLAUDE.md")
      return /La Plus Haute/.test(notes) ? ["warn", "CLAUDE.md still describes the template's demo game"] : /glossary/i.test(notes) && /rules/i.test(notes) ? ["ok", "CLAUDE.md has the glossary and the rules as coded"] : ["warn", "CLAUDE.md has no glossary or rules as coded: write the plan there"]
    },
  ],
  [
    "live",
    "logo and rules",
    (g) => {
      if (g.houseFiles === undefined) return ["ok", "not asked: `--online` asks Sanity whether the settings have the logo and the rules in English published"]
      if (g.houseFiles === null) return ["warn", "Sanity did not say whether the settings have the logo and the rules in English: try again"]
      const missing = [!g.houseFiles.logo && "the logo", !g.houseFiles.rules && "the rules in English"].filter(Boolean)
      return missing.length ? ["fail", `the published settings lack ${missing.join(" and ")}, which every live game shows on its screen: ask the owner for the file, then upload it and publish (the skill \`game-assets\`)`] : ["ok", "the published settings have the logo and the rules in English"]
    },
  ],
  ["live", "flags", (g) => (!g.entry ? ["fail", "not registered"] : g.entry.live && g.entry.indexable ? ["ok", "live and indexable"] : g.entry.live || g.entry.indexable ? ["warn", `live ${g.entry.live} but indexable ${g.entry.indexable}: set both when the game goes live`] : ["fail", "not live: `live` and `indexable` are false"])],
]

async function check(slug, { online = false, tests = false } = {}) {
  const entry = slug === "template" ? TEMPLATE_ENTRY : (registry().find((game) => game.slug === slug) ?? null)
  const dir = slug === "template" ? join(ROOT, "template") : join(ROOT, "games", slug)
  if (!existsSync(dir)) return { slug, missing: true, results: [], reached: null }
  // the template's id is a stand-in, and a placeholder is not asked about: neither is a project that could be gone
  const asks = online && slug !== "template" && entry !== null && entry.projectId !== "" && !entry.projectId.startsWith("__")
  const project = asks ? await probeProject(entry.projectId) : null
  // `undefined` when nothing was asked, `null` when Sanity gave no answer; a project that is gone is the scaffold's failure
  const houseFiles = project === null || project === "gone" ? undefined : await readHouseFiles(entry.projectId)
  const game = { slug, entry, dir, project, houseFiles, board: readBoard(ROOT, slug), tests }
  const results = CHECKS.map(([stage, name, run]) => ({ stage, name, ...(([level, message]) => ({ level, message }))(run(game)) }))
  // The last stage with no failure from the first stage on: the game has got that far
  let reached = null
  for (const stage of STAGES) {
    if (results.some((result) => result.stage === stage && result.level === "fail")) break
    reached = stage
  }
  return { slug, missing: false, results, reached }
}

/**
 * A game with no folder yet may be on its way through `/add-game`: its state is one JSON file outside the repo (`packages/pipeline`), read here and
 * never copied, so that this report and the flow's cannot disagree. The stages above are this script's; the flow's steps come before them.
 */
function flowOf(slug) {
  const assets = assetsDir()
  // the game's own folder, or its place in the folder of its line (`<assets>/<family>/<slug>`)
  const candidates = [join(assets, slug, "pipeline.json")]
  try {
    for (const entry of readdirSync(assets, { withFileTypes: true })) if (entry.isDirectory() && !entry.name.startsWith(".")) candidates.push(join(assets, entry.name, slug, "pipeline.json"))
  } catch {
    // no folder of games' files
  }
  for (const file of candidates) {
    try {
      const state = JSON.parse(readFileSync(file, "utf8"))
      const steps = Object.entries(state.steps ?? {}).map(([id, step]) => `${id} ${step?.status ?? "?"}`)
      return { name: typeof state.name === "string" ? state.name : slug, steps: steps.join(" · ") || "no step yet" }
    } catch {
      // not there: try the next place
    }
  }
  return null
}

const MARK = { ok: "✓", warn: "•", fail: "✗" }
const args = process.argv.slice(2)
const online = args.includes("--online")
const tests = args.includes("--tests")
const stageAt = args.indexOf("--stage")
const gate = stageAt >= 0 ? args[stageAt + 1] : null
const onlyAt = args.indexOf("--only")
const only = onlyAt >= 0 ? args[onlyAt + 1] : null
for (const [flag, stage] of [["--stage", gate], ["--only", only]]) {
  if ((flag === "--stage" ? stageAt : onlyAt) >= 0 && !STAGES.includes(stage)) {
    console.error(`The stages are ${STAGES.join(", ")}, got ${stage ?? "nothing"} after ${flag}`)
    process.exit(2)
  }
}
if (gate !== null && only !== null) {
  console.error("--stage (every check up to a stage) and --only (the checks of one stage) exclude each other")
  process.exit(2)
}

if (args.includes("--all")) {
  const slugs = ["template", ...registry().map((game) => game.slug).filter((slug) => slug !== "template")]
  const width = Math.max(...slugs.map((slug) => slug.length))
  for (const slug of slugs) {
    const done = await check(slug, { online })
    const next = done.results.find((result) => result.level === "fail")
    console.log(`${slug.padEnd(width)}  ${(done.reached ?? "nothing").padEnd(9)} ${next ? `next: ${next.stage}, ${next.name}: ${next.message}` : "every stage passes"}`)
  }
  process.exit(0)
}

const slug = args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--stage" && args[index - 1] !== "--only")
if (!slug) {
  console.error("Usage: pnpm check:game <slug> [--stage <stage> | --only <stage>] [--tests] [--online] | pnpm check:game --all [--online]")
  process.exit(2)
}
const done = await check(slug, { online, tests })
if (args.includes("--json")) {
  // For the programs that ask (`pnpm game-flow`): where the game has got to, and the first check that stops it
  const stop = done.results.find((result) => result.level === "fail")
  console.log(JSON.stringify({ slug, missing: done.missing, reached: done.reached, failing: stop ? { stage: stop.stage, name: stop.name, message: stop.message } : null }))
  process.exit(done.missing ? 2 : 0)
}
if (done.missing) {
  const flow = flowOf(slug)
  console.error(
    flow
      ? `There is no game ${slug} in the repo yet: games/${slug} does not exist. It is in the flow (${flow.steps}): \`/add-game "${flow.name}"\` goes on.`
      : `There is no game ${slug}: games/${slug} does not exist. \`/add-game "<Game Name>"\` starts one, from its name to its folder and beyond.`,
  )
  process.exit(2)
}
const upTo = gate ? STAGES.indexOf(gate) : STAGES.length - 1
let failed = 0
for (const stage of STAGES) {
  const here = done.results.filter((result) => result.stage === stage)
  const counts = only !== null ? stage === only : STAGES.indexOf(stage) <= upTo
  console.log(`\n${stage}${counts ? "" : only !== null ? " (not this gate)" : " (beyond the gate)"}`)
  for (const result of here) {
    console.log(`  ${MARK[result.level]} ${result.name}: ${result.message}`)
    if (result.level === "fail" && counts) failed++
  }
}
const verdict = only !== null ? (failed ? ` Not ready: ${failed} to fix in the stage ${only}.` : ` The stage ${only} passes.`) : gate ? (failed ? ` Not ready for after ${gate}: ${failed} to fix.` : ` Ready for what follows ${gate}.`) : ""
console.log(`\n${slug} has got as far as: ${done.reached ?? "nothing"}.${verdict}`)
process.exit((gate || only) && failed ? 1 : 0)
