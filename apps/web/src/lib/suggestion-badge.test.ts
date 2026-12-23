import { buildCatalog, registryRow } from "@pbgo/catalog"
import { GAMES } from "@pbgo/games/registry"
import { describe, expect, it } from "vitest"
import { suggestionProps } from "./game-card-props"

const now = new Date("2026-12-23T12:00:00Z")

/** The badge of a live game that was added to the catalog the day before. */
function badgeOf(slug: string, beta: boolean) {
  const game = GAMES.find((entry) => entry.slug === slug && ("beta" in entry && entry.beta === true) === beta)
  if (!game) throw new Error(`${slug} is not a game whose beta is ${beta}`)
  const [entry] = buildCatalog([game], [{ ...registryRow(game), addedAt: "2026-12-22" }])
  return suggestionProps(entry, now).badge
}

describe("the badge of a suggestion of the search", () => {
  const beta = GAMES.find((game) => "beta" in game && game.beta)
  const out = GAMES.find((game) => game.live && !("beta" in game))

  it.runIf(beta)("says Beta for a game in beta, even one just added", () => {
    expect(badgeOf(beta!.slug, true)).toBe("Beta")
  })

  it("says New for another live game just added", () => {
    expect(badgeOf(out!.slug, false)).toBe("New")
  })
})
