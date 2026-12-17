import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { CARD_KEYS, MISSION_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, GAME_DIR, PROJECT_ID } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { seedDocs } from "./test-fixtures.ts"

// The seed documents against the Studio schemas as the Studio itself builds them (apps/studio/sanity.config.ts):
// a field renamed, a list changed or a rule tightened in the Studio fails here, not in front of the editor.

type StudioConfig = {
  projectId: string
  dataset: string
  schema: { types: TypeDef[]; templates: (templates: { schemaType: string }[]) => { schemaType: string }[] }
}

let studio: StudioConfig
let types: Types

/** The Studio configuration, imported from a computed path so that typechecking the content does not follow it into the Studio (DOM types, other syntax rules). */
async function loadStudio(): Promise<StudioConfig> {
  // the config reads them with `??`: absent, not empty, gives its defaults, so that a developer's own .env changes nothing here
  const saved = [process.env.SANITY_STUDIO_PROJECT_ID, process.env.SANITY_STUDIO_DATASET]
  delete process.env.SANITY_STUDIO_PROJECT_ID
  delete process.env.SANITY_STUDIO_DATASET
  try {
    const loaded = (await import(/* @vite-ignore */ join(GAME_DIR, "apps/studio/sanity.config.ts"))) as { default: StudioConfig }
    return loaded.default
  } finally {
    if (saved[0] !== undefined) process.env.SANITY_STUDIO_PROJECT_ID = saved[0]
    if (saved[1] !== undefined) process.env.SANITY_STUDIO_DATASET = saved[1]
  }
}

beforeAll(async () => {
  studio = await loadStudio()
  types = new Map(studio.schema.types.map((type) => [type.name, type]))
}, 60_000)

function typeOf(name: string): TypeDef {
  const type = types.get(name)
  if (!type) throw new Error(`The Studio has no type "${name}"`)
  return type
}

function fieldOf(typeName: string, field: string): FieldDef {
  const found = typeOf(typeName).fields?.find((candidate) => candidate.name === field)
  if (!found) throw new Error(`The Studio type "${typeName}" has no field "${field}"`)
  return found
}

/** The values a field offers in its list, whether the list is plain values or titles with values. */
const listOf = (field: FieldDef): unknown[] =>
  (field.options?.list ?? []).map((entry) => (typeof entry === "object" && entry !== null && "value" in entry ? (entry as { value: unknown }).value : entry))

const docOf = (id: string): Doc => {
  const doc = seedDocs().find((candidate) => candidate._id === id)
  if (!doc) throw new Error(`No seed document "${id}"`)
  return doc
}

/** The kinds of document the seed writes, and the ones whose fields the Pili Pili Studio defines itself (the others are shared with every game). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
/** The two lists of cards the booklet names (p. 4) and the game's pictures. */
const OWN_TYPES = ["card", "mission", "game"]
/** The card-like types: a face each, with a visual last. */
const CARD_TYPES = ["card", "mission"]

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has a document type for each list, the cards of the deck and the Mission cards, never one type with a `kind` field", () => {
    for (const type of OWN_TYPES) expect(types.get(type)?.type, type).toBe("document")
    for (const type of CARD_TYPES) expect((typeOf(type).fields ?? []).map((field) => field.name), type).not.toContain("kind")
  })

  it("lists the cards, then the Mission cards, under their own headings", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([
      ["card", "Cards"],
      ["mission", "Mission cards"],
    ])
  })

  it("lets an editor create a new document of a type exactly when the seed gives its documents ids of their own", () => {
    // the Studio offers no "new document" template for a singleton, which it opens by the name of its type
    const creatable = studio.schema.templates(SEED_TYPES.map((schemaType) => ({ schemaType }))).map(({ schemaType }) => schemaType)
    const singletons = SEED_TYPES.filter((type) => !creatable.includes(type))
    expect([...singletons].sort()).toEqual(["game", "settings", "texts"])
    for (const doc of seedDocs()) expect(doc._id === doc._type, doc._id).toBe(singletons.includes(doc._type))
  })
})

describe("the seed documents", () => {
  it.each(SEED_TYPES)("of the type %s satisfy it: the fields, their kinds, their lists and their validation rules", (type) => {
    const problems = seedDocs()
      .filter((doc) => doc._type === type)
      .flatMap((doc) => documentProblems(doc, types))
    expect(problems).toEqual([])
  })

  it.each(OWN_TYPES)("of the type %s fill every field of the Studio form, the images apart: no gap in any language", (type) => {
    const empty = seedDocs()
      .filter((doc) => doc._type === type)
      .flatMap((doc) => emptyFields(doc, typeOf(type), doc._id, types))
    expect(empty).toEqual([])
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (typeName: string, field: string) => constraintsOf(fieldOf(typeName, field).validation).map((constraint) => constraint.name)
    for (const type of CARD_TYPES) expect(names(type, "key"), type).toEqual(expect.arrayContaining(["required"]))
    expect(names("game", "cardBack")).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a card the Studio does not list", "card-n-17", (doc) => (doc.key = "n-56"), 'card-n-17.key is "n-56", not one of'],
      ["a missing key", "card-joker", (doc) => delete doc.key, "card-joker.key is required"],
      ["a name, which a card named by its number does not have", "card-n-17", (doc) => (doc.name = { _type: "localeString", en: "17" }), 'card-n-17.name is not a field of "card"'],
      ["copies of a card, each the only one of its kind", "card-n-17", (doc) => (doc.quantity = 1), 'card-n-17.quantity is not a field of "card"'],
      ["an effect on the Joker, whose rule is the engine's", "card-joker", (doc) => (doc.effect = "Any value."), 'card-joker.effect is not a field of "card"'],
      ["a visual that is not an image", "card-n-17", (doc) => (doc.image = "n-17.webp"), "card-n-17.image should be an image"],
      ["a Mission the Studio does not list", "mission-forehead-2", (doc) => (doc.key = "forehead-3"), 'mission-forehead-2.key is "forehead-3", not one of'],
      ["an effect that is not a text in the languages", "mission-swap-7", (doc) => (doc.effect = "Swap a card."), "mission-swap-7.effect should be"],
      ["a rule, which a card does not have", "mission-swap-7", (doc) => (doc.rule = "Swap a card."), 'mission-swap-7.rule is not a field of "mission"'],
      ["the cards dealt as a field, a rule of the engine", "mission-swap-7", (doc) => (doc.deal = 7), 'mission-swap-7.deal is not a field of "mission"'],
      ["a mat, which the game document has no field for", "game", (doc) => (doc.mat = "mat.webp"), 'game.mat is not a field of "game"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "atmgaming"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it("offer the keys the seed is built from, in the same order", () => {
    const keysOf = (type: string) => seedDocs().filter((doc) => doc._type === type).map((doc) => doc.key)
    expect(listOf(fieldOf("card", "key"))).toEqual([...CARD_KEYS])
    expect(listOf(fieldOf("card", "key"))).toEqual(keysOf("card"))
    expect(listOf(fieldOf("mission", "key"))).toEqual([...MISSION_KEYS])
    expect(listOf(fieldOf("mission", "key"))).toEqual(keysOf("mission"))
  })

  it("list a numbered card under its number and the Joker under its name", () => {
    const titles = (fieldOf("card", "key").options?.list ?? []).map((entry) => (entry as { title: string }).title)
    expect(titles.slice(0, 3)).toEqual(["1", "2", "3"])
    expect(titles.at(-1)).toBe("Joker")
  })
})

// The Studio form rules of every game (skill `game-sanity-create`). Two hold for the whole Studio, the shared singletons included:
// no `description` (the grey sub-label) under any field, and a `game` document split into tabs
describe("the forms of the Studio", () => {
  it("have no description under any field, and a game document split into tabs", () => {
    expect(formProblems(types)).toEqual([])
  })

  it("file the game document in tabs: exactly one open by default, every field in a tab it declares", () => {
    const { groups = [], fields = [] } = typeOf("game") as Omit<TypeDef, "fields"> & {
      groups?: { name: string; default?: boolean }[]
      fields?: (FieldDef & { group?: string })[]
    }
    expect(groups.map((group) => group.name)).toEqual(["backs", "pilis"])
    expect(groups.filter((group) => group.default).map((group) => group.name)).toEqual(["backs"])
    expect(fields.map((field) => [field.name, field.group])).toEqual([
      ["cardBack", "backs"],
      ["missionBack", "backs"],
      ["piliCounter", "pilis"],
    ])
  })

  it("hold pictures only in the game document", () => {
    for (const field of typeOf("game").fields ?? []) expect(field.type, field.name).toBe("image")
  })
})

// The others are checked on the card types of Pili Pili (the model is Hanabi's schema.test.ts): no Rule field, an Effect only on a card with a power, the identity first and the visual last, and an English
// game key next to every name.
describe("the forms of the cards", () => {
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it("have no Rule field, an Effect only on a Mission card, and no description under any field", () => {
    for (const type of CARD_TYPES) {
      expect(fieldNames(type).filter((name) => ["rule", ...(type === "mission" ? [] : ["effect"])].includes(name.toLowerCase())), type).toEqual([])
      expect((typeOf(type).fields ?? []).filter((field) => "description" in field).map((field) => field.name), type).toEqual([])
    }
  })

  it("put a card's English key first and its visual last: no name, no quantity", () => {
    expect(fieldNames("card")).toEqual(["key", "image"])
    expect(fieldOf("card", "key").type).toBe("string")
    expect(fieldOf("card", "image").type).toBe("image")
  })

  it("put a Mission card's English key first, then its translated name and effect, and the visual last", () => {
    expect(fieldNames("mission")).toEqual(["key", "name", "effect", "image"])
    expect(fieldOf("mission", "name").type).toBe("localeString")
    expect(fieldOf("mission", "effect").type).toBe("localeText")
    expect(fieldOf("mission", "image").type).toBe("image")
  })

  it("give every type that has a name an English game key next to it", () => {
    for (const type of OWN_TYPES) if (fieldNames(type).includes("name")) expect(fieldNames(type), type).toContain("key")
  })
})

describe("the art slots, against the Studio", () => {
  /** Fresh documents with every slot filled by an image. */
  function filled() {
    const all = seedDocs()
    const byId = new Map(all.map((doc) => [doc._id, doc]))
    for (const slot of ART_SLOTS) {
      const doc = byId.get(slot.docId)
      if (!doc) throw new Error(`The slot ${slot.name} aims at "${slot.docId}", which is not a seed document`)
      slot.place(doc, imageValue(slot.name))
    }
    return all
  }

  it("fill every image field of the Studio types the seed owns, and none the Studio lacks", () => {
    const filledFields = filled()
      .filter((doc) => OWN_TYPES.includes(doc._type))
      .flatMap((doc) => imagesOf(doc).map(({ path }) => imageFieldOf(doc._type, path)))
    const studioFields = OWN_TYPES.flatMap((type) => imageFields(type, types))
    expect([...new Set(filledFields)].sort()).toEqual([...studioFields].sort())
  })

  it("fill one image field of the shared types, the favicon: the owner handed over no logo yet", () => {
    const shared = filled()
      .filter((doc) => !OWN_TYPES.includes(doc._type))
      .flatMap((doc) => imagesOf(doc).map(({ path }) => imageFieldOf(doc._type, path)))
    expect(shared).toEqual(["settings.favicon"])
  })

  it("each fill a place of their own: 96 places, the 56 cards, the 36 Missions, the two backs, the Pili and the favicon", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(96)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
