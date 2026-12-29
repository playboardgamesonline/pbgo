import { join } from "node:path"
import { LANGUAGE_IDS } from "@pbgo/content-kit"
import { run } from "@pbgo/content-kit/seed"
import type { Types, TypeDef } from "@pbgo/content-kit/testing"
import { documentProblems, imageOf, imagesOf, imageValue, MemoryStore, TempFolders } from "@pbgo/content-kit/testing"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { GAME_DIR, PROJECT_ID } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildSeedDocs } from "./index.ts"
import { DESCRIPTIONS } from "./settings.ts"
import { seedDocs } from "./test-fixtures.ts"

let studio: { projectId: string; schema: { types: TypeDef[] } }
let types: Types

beforeAll(async () => {
  // From a computed path, so that typechecking the content does not follow it into the Studio
  studio = ((await import(/* @vite-ignore */ join(GAME_DIR, "apps/studio/sanity.config.ts"))) as { default: typeof studio }).default
  types = new Map(studio.schema.types.map((type) => [type.name, type]))
}, 60_000)

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Skull content", () => {
  it("goes to the project of the Studio", () => {
    if (!process.env.SANITY_STUDIO_PROJECT_ID) expect(studio.projectId).toBe(PROJECT_ID)
  })

  it("satisfies the forms of the Studio, empty and with every picture in, each slot filling a place of its own", () => {
    expect(seedDocs().flatMap((doc) => documentProblems(doc, types))).toEqual([])
    const docs = seedDocs()
    for (const slot of ART_SLOTS) slot.place(docs.find((doc) => doc._id === slot.docId)!, imageValue(slot.name))
    expect(docs.flatMap((doc) => documentProblems(doc, types))).toEqual([])
    expect(docs.flatMap((doc) => imagesOf(doc))).toHaveLength(ART_SLOTS.length)
  })

  it("describes the game in every language, in 80 to 400 characters", () => {
    for (const language of LANGUAGE_IDS) {
      expect(DESCRIPTIONS[language]!.length, language).toBeGreaterThanOrEqual(80)
      expect(DESCRIPTIONS[language]!.length, language).toBeLessThanOrEqual(400)
    }
  })

  it("is written as drafts, once, each picture placed by its slot", async () => {
    const store = new MemoryStore()
    const square = { width: 236, height: 236 }
    const artDir = await temp.create({ "rose-back.png": await imageOf("#f26a21", square), "torch-ginger-mat-flower.png": await imageOf("#a75c33", square), "motif.png": await imageOf("#222222", square) })
    const options = { apply: true, overwrite: false, only: [], artDir }
    const once = () => run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options })
    expect((await once()).written).toBe(seedDocs().length)
    expect([...store.docs.keys()].every((id) => id.startsWith("drafts."))).toBe(true)
    const image = { _type: "image", asset: { _type: "reference" } }
    expect(store.docs.get("drafts.set-rose")).toMatchObject({ back: image })
    expect(store.docs.get("drafts.set-torch-ginger")).toMatchObject({ matFlower: image })
    expect(store.docs.get("drafts.game")).toMatchObject({ motif: image })
    expect((await once()).written).toBe(0)
  })
})
