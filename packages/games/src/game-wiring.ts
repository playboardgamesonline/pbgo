// What every game does beside its rules and its board, read from the source: the moments, the pauses and the information that the platform draws and that a game has to ask for. Nothing at run time says that a game
// forgot one: it plays, only poorer than the others. The one definition: a test keeps every game of the repository on it (`boards.test.ts`) and `pnpm check:game` judges a game with it, one that is not
// registered yet included. It reads files and nothing else, and is made of what Node strips as it is, like `board-kit.ts`.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gameDir } from "./board-kit.ts"

/** A thing every game does: how its code shows it, and what a player misses without it. It is read in the screen of the game, or in its definition (`in: "engine"`). */
export type Wiring = { key: string; shows: RegExp; what: string; doc: string; in?: "engine" }

export const EVERY_GAME: readonly Wiring[] = [
  { key: "light", shows: /<Table\b[\s\S]*?\bambience=/, what: "lights its table with the light of its own world (`ambience`), not the lamp of the house", doc: "docs/engine/02-components/40-ambience.md" },
  { key: "motif", shows: /\buseMatPicture|\bkind: "|\blayers:/, what: "lays a cloth with a motif cut from its own art (`gameCloth(colour, motif)`)", doc: "docs/engine/02-components/01-table.md" },
  { key: "moments", shows: /\buseInfoMoments\b/, what: "tells the viewer what another player just did to them (`useInfoMoments`)", doc: "docs/engine/02-components/39-info-moments.md" },
  { key: "told-log", shows: /\buseToldLog\b/, what: "writes a move in the history once the table has shown it (`useToldLog`)", doc: "docs/engine/01-the-game/12-events-and-the-log.md" },
  { key: "pace", shows: /\buseMoveClock\b/, what: "plays each move out before what it leads to is said (`useMoveClock`)", doc: "docs/engine/02-components/33-pace.md" },
  { key: "rest", shows: /<Ticker\b[\s\S]*?\brest=/, what: "leaves the time to read a round before the next is dealt (`rest` of the `Ticker`)", doc: "docs/engine/02-components/20-timers.md" },
  { key: "round-pack", shows: /<Table\b[^\n]*\bround=/, what: "gathers the cards of a round before the next is dealt (`round` of the `Table`)", doc: "docs/engine/02-components/38-transitions.md" },
  { key: "turn-picture", shows: /<TurnInfo\b[^\n]*\bpicture=/, what: "opens the line of the turn with a picture of the game (`picture` of `TurnInfo`)", doc: "docs/design/04-in-game" },
  { key: "your-turn", shows: /\byourTurn\b[\s\S]{0,80}"turn"/, what: "announces the viewer's turn", doc: "docs/engine/04-build-a-game/11-what-every-game-does.md" },
  { key: "moves", shows: /\buseMoves\b/, what: "sends its moves with `useMoves`", doc: "docs/engine/04-build-a-game/11-what-every-game-does.md" },
  { key: "stalled", shows: /<StalledTurn\b/, what: "offers to play for an absent player (`StalledTurn`)", doc: "docs/engine/04-build-a-game/11-what-every-game-does.md" },
  { key: "game-over", shows: /<GameOver\b/, what: "ends on the end screen of the platform (`GameOver`)", doc: "docs/engine/04-build-a-game/11-what-every-game-does.md" },
  { key: "length", in: "engine", shows: /^\s*goalFor\b/m, what: "is shorter at a fast table and whole at a slow one (`goalFor`)", doc: "docs/engine/01-the-game/07-parameters.md" },
  { key: "take-back", in: "engine", shows: /^\s*takeBack\b/m, what: "lets a player undo a move that told nobody anything (`takeBack`)", doc: "docs/engine/01-the-game/13-taking-a-move-back.md" },
]

/** A game that does without a thing of the list, and why: a decision, never something left for later. A private game is not named here (the repository is public): it says its own in its folder, `wiring.json`. */
export const GOES_WITHOUT: Record<string, Record<string, string>> = {
  template: {
    light: "the demo has no world of its own: a game picks the place it is played in",
    motif: "the demo has no art of its own: a game cuts its motif from the back of its cards",
    "turn-picture": "the demo has no picture of its own: a game names the back of its cards",
  },
  courtisans: {
    "told-log": "its history follows the steps its table plays",
    pace: "its table plays its own steps, the missions and the count of the points",
    rest: "a game is one deal",
    "round-pack": "a game is one deal",
    "turn-picture": "it has no such line: what to play is said under whose turn it is",
    length: "a game is one deal",
  },
  hanabi: { rest: "a game is one deal", "round-pack": "a game is one deal", length: "a game is one deal", "take-back": "every move tells something" },
  trio: { rest: "a game is one deal", "round-pack": "a game is one deal", length: "a game is one deal", "take-back": "every move tells something" },
  "love-letter": { "take-back": "every move tells something" },
  timebomb: { rest: "a round gives nothing to count: the wires left are dealt again", "turn-picture": "its line of the turn is figures alone", length: "the wires cut end it, in four rounds at the most", "take-back": "every move tells something" },
  "the-game": { motif: "the owner took the pattern of its cloth off (2026-12-30): the cloth is plain", rest: "a game is one deal", "round-pack": "a game is one deal", length: "a game is one deal" },
  "the-mind": { "your-turn": "nobody has a turn: a card is played when its player feels it is time", motif: "its cloth is plain, under a night sky that drifts (`sky` of its ambience)", "take-back": "every move tells something" },
  skull: { "round-pack": "the discs go back to the hands of their players" },
  skyjo: { moments: "nobody can act on another player's cards" },
  odin: { moments: "nobody can act on another player's cards" },
  "skull-king": { moments: "nobody can act on another player's cards" },
}

const codeOf = (dir: string, only: (file: string) => boolean = () => true): string =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .map(String)
        .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test.") && only(file))
        .map((file) => readFileSync(join(dir, file), "utf8"))
        .join("\n")
    : ""

/** What a game does without, with its reasons: the list above, or its own `wiring.json` */
export function goesWithout(repo: string, slug: string): Record<string, string> {
  const own = join(repo, gameDir(slug), "wiring.json")
  return { ...GOES_WITHOUT[slug], ...(existsSync(own) ? (JSON.parse(readFileSync(own, "utf8")) as Record<string, string>) : {}) }
}

/** The things of the list a game neither does nor says it goes without, and the exceptions it no longer needs */
export function readWiring(repo: string, slug: string): { missing: Wiring[]; stale: string[] } {
  const screen = codeOf(join(repo, gameDir(slug), "src/components"))
  // The definition alone (`game.ts`): a rule that is written and not handed to the platform does nothing
  const engine = codeOf(join(repo, gameDir(slug), "packages/engine/src"), (file) => /(^|[\\/])game\.ts$/.test(file))
  const without = goesWithout(repo, slug)
  const does = new Set(EVERY_GAME.filter((wiring) => wiring.shows.test(wiring.in === "engine" ? engine : screen)).map(({ key }) => key))
  return {
    missing: EVERY_GAME.filter(({ key }) => !does.has(key) && !without[key]),
    stale: Object.keys(without).filter((key) => does.has(key) || !EVERY_GAME.some((wiring) => wiring.key === key)),
  }
}
