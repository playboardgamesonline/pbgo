import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { AID_OF_INFO } from "@pbgo/core/lib/aid-info"
import { AIDS, isAid } from "@pbgo/core/lib/aids"
import { GAMES } from "./registry"

// The aids of a game (`aids` of its entry: docs/engine/02-components/37-aids.md) are what a player may switch off for themselves, in the menu of its screen and in their settings. Nothing at run time says that a board draws an aid it
// does not declare, which a player could then not switch off: these tests read the source of the repository and keep the two the same.
const REPO = fileURLToPath(new URL("../../../", import.meta.url))

/** Every source file under a folder, read. */
function sources(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [readFileSync(path, "utf8")] : []
  })
}

describe("the aids of the games", () => {
  for (const game of GAMES) {
    const aids: readonly string[] = "aids" in game ? game.aids : []
    const board = sources(join(REPO, "games", game.slug, "src/components"))

    it(`${game.slug}: declares the card powers when its cards tell them (the \`hint\` of a card), and only then`, () => {
      const tells = board.some((file) => /\bhint\b\s*[:,}]/.test(file))
      expect(aids.includes("card-powers")).toBe(tells)
    })

    it(`${game.slug}: declares the aids its board tells the ticker (\`useAidInfo\`, in \`board/aid-info.ts\`), and only those`, () => {
      const path = join(REPO, "games", game.slug, "src/components/board/aid-info.ts")
      // the code alone, with no comment: a comment may say "the cards left" of an aid it does not tell
      const code = existsSync(path) ? readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "") : ""
      for (const [field, aid] of Object.entries(AID_OF_INFO)) {
        const tells = new RegExp(`\\b${field}\\b\\s*[:},]|\\.${field}\\s*=`).test(code)
        expect(aids.includes(aid), `${aid}: the board ${tells ? "tells" : "does not tell"} \`${field}\``).toBe(tells)
      }
    })

    it(`${game.slug}: its aids are concepts of the kit's list (\`AIDS\`), never a game's own words`, () => {
      for (const aid of aids) expect(isAid(aid), `"${aid}" is not in AIDS of @pbgo/core/lib/aids`).toBe(true)
    })

    it(`${game.slug}: its aids that are options are options of its engine, and its board asks for each (\`useAid\`)`, () => {
      const options = sources(join(REPO, "games", game.slug, "packages/engine/src")).join("\n")
      for (const aid of aids.filter((id) => isAid(id) && AIDS[id].option)) {
        expect(options, `"${aid}" is no option of the engine`).toContain(`"${aid}"`)
        expect(board.some((file) => /\buseAid\(/.test(file)), `the board never asks for "${aid}"`).toBe(true)
      }
    })
  }
})

describe("the words of the aids", () => {
  // An aid is a concept, shared by every game that draws it: its words never name a game (the owner, 2026-12-15).
  it("never name a game", () => {
    const words = Object.values(AIDS).flatMap((aid) => [aid.label, aid.description]).join("\n").toLowerCase()
    for (const game of GAMES) expect(words, `an aid names ${game.name}`).not.toContain(game.name.toLowerCase())
  })
})
