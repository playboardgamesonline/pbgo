import { readFileSync } from "node:fs"
import { join } from "node:path"
import { CARD_KEYS, valueOf } from "@omens/engine"
import { assertSeedId } from "@pbgo/content-kit"
import { describe, expect, it } from "vitest"
import { CARDS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildSeedDocs } from "./index.ts"

describe("the seed", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
    expect(DATASET).toBe("production")
  })

  it("lists every card the engine knows, in its order, under the value printed on it", () => {
    expect(CARDS.map(({ value }) => value)).toEqual([...CARD_KEYS])
    for (const [i, { title }] of CARDS.entries()) expect(title.split(" · ")[0]).toBe(String(valueOf(CARD_KEYS[i]!)))
  })

  it("writes one document per card, the game and the settings, each with an id of its own", () => {
    const docs = buildSeedDocs()
    for (const doc of docs) assertSeedId(doc._id)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    expect(docs).toHaveLength(CARDS.length + 2)
  })

  it("places every picture in a document of the seed, one slot per name", () => {
    const ids = new Set(buildSeedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
    expect(new Set(ART_SLOTS.map(({ name }) => name)).size).toBe(ART_SLOTS.length)
  })
})
