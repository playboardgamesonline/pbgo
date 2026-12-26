import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId } from "@pbgo/content-kit"
import { ROLE_KEYS } from "@the-werewolves-of-millers-hollow/engine"
import { describe, expect, it } from "vitest"
import { BUILDINGS, ROLES } from "../../apps/studio/schemaTypes/constants.ts"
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

  it("offers in the Studio every character the engine knows, in its order", () => {
    expect(ROLES.map((r) => r.value)).toEqual([...ROLE_KEYS])
  })

  it("writes one document per character and per building, and the game, each with an id of its own and a name in English and French", () => {
    const docs = buildSeedDocs()
    for (const doc of docs) assertSeedId(doc._id)
    expect(new Set(docs.map((d) => d._id)).size).toBe(docs.length)
    expect(docs.filter((d) => d._type === "role")).toHaveLength(ROLES.length)
    expect(docs.filter((d) => d._type === "building")).toHaveLength(BUILDINGS.length)
    for (const doc of docs.filter((d) => d._type !== "game")) {
      const name = doc.name as { en?: string; fr?: string; es?: string; de?: string }
      expect(name.en, doc._id).toBeTruthy()
      expect(name.fr, doc._id).toBeTruthy()
      // No source in Spanish or German: they stay empty rather than invented
      expect(name.es, doc._id).toBeUndefined()
      expect(name.de, doc._id).toBeUndefined()
    }
  })

  it("places every picture in a document of the seed, one slot per field", () => {
    const ids = new Set(buildSeedDocs().map((d) => d._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
    const places = ART_SLOTS.map((s) => `${s.docId}:${s.name}`)
    expect(new Set(places).size).toBe(places.length)
  })
})
