import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { BONUS_TILE_KEYS, BONUS_TILE_NUMBERS, EXTENSION_KEYS, RANKS, RATING_KEYS, ratingField, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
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

/** The kinds of document the seed writes, and the ones whose every field it fills (the others are shared with every game: the seed fills a part of `texts` and of `settings`). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
const OWN_TYPES = ["suit", "card", "bonusTile", "game"]

/** What the material does not give, left empty on purpose: the numbers of the multicolor cards are a gradient, so that colour has no hex code. */
const GAPS = ["suit-multi.color"]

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

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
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

  it.each(OWN_TYPES)("of the type %s fill every field of the Studio form, the images, the models and the stated gaps apart", (type) => {
    const empty = seedDocs()
      .filter((doc) => doc._type === type)
      .flatMap((doc) => emptyFields(doc, typeOf(type), doc._id, types))
    expect(empty).toEqual(GAPS.filter((gap) => seedDocs().some((doc) => doc._type === type && gap.startsWith(`${doc._id}.`))))
  })

  it("fill every field of the Score ratings tab of texts", () => {
    const texts = docOf("texts")
    const tab = (typeOf("texts").fields ?? []).filter((field) => field.group === "ratings")
    expect(tab.flatMap((field) => emptyFields(texts[field.name], field, `texts.${field.name}`, types))).toEqual([])
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (typeName: string, field: string) => constraintsOf(fieldOf(typeName, field).validation).map((constraint) => constraint.name)
    expect(names("suit", "key")).toEqual(expect.arrayContaining(["required"]))
    expect(names("suit", "color")).toEqual(["regex"])
    expect(names("card", "quantity")).toEqual(expect.arrayContaining(["required", "integer", "min"]))
    expect(names("game", "mat")).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a colour that is not a hex value", "suit-red", (doc) => (doc.color = "red"), "suit-red.color does not match"],
      ["a missing game key", "suit-red", (doc) => delete doc.key, "suit-red.key is required"],
      ["a colour key outside the list", "suit-red", (doc) => (doc.key = "pink"), "suit-red.key is \"pink\", not one of"],
      ["an expansion outside the list", "suit-red", (doc) => (doc.extension = "pinkPowder"), "suit-red.extension is \"pinkPowder\", not one of"],
      ["a field the Studio does not have any more", "suit-red", (doc) => (doc.letter = "R"), 'suit-red.letter is not a field of "suit"'],
      ["a name that is not a localeString", "suit-red", (doc) => (doc.name = "Rouge"), "suit-red.name should be an object"],
      ["a name typed as a localeText", "suit-red", (doc) => (doc.name._type = "localeText"), 'suit-red.name._type is "localeText", expected "localeString"'],
      ["a name in a language the Studio does not have", "suit-red", (doc) => (doc.name.it = "Rosso"), "suit-red.name.it is not a field"],
      ["a quantity of zero", "card-red-1", (doc) => (doc.quantity = 0), "card-red-1.quantity must be at least 1"],
      ["a quantity with a fraction", "card-red-1", (doc) => (doc.quantity = 1.5), "card-red-1.quantity must be an integer"],
      ["a rank above 5", "card-red-1", (doc) => (doc.rank = 6), "card-red-1.rank is 6, not one of"],
      ["a rank written as text", "card-red-1", (doc) => (doc.rank = "1"), "card-red-1.rank should be a number"],
      ["a card of a colour that does not exist", "card-red-1", (doc) => (doc.suit = "purple"), "card-red-1.suit is \"purple\", not one of"],
      ["a bonus tile number above 6", "bonus-tile-1", (doc) => (doc.number = 7), "bonus-tile-1.number is 7, not one of"],
      ["a mat that is not an image", "game", (doc) => (doc.mat = "mat.webp"), "game.mat should be an image"],
      ["a list of the game document that is gone", "game", (doc) => (doc.scoreScale = []), 'game.scoreScale is not a field of "game"'],
      ["a rating the Studio does not have", "texts", (doc) => (doc.ratingPerfect = { label: doc.ratingDivine.label }), 'texts.ratingPerfect is not a field of "texts"'],
      ["a rating sentence typed as a localeText", "texts", (doc) => (doc.ratingRisible.line._type = "localeText"), 'texts.ratingRisible.line._type is "localeText", expected "localeString"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "cocktailgames"), "settings.publisherUrl should be a URL"],
      ["a rulebook link with a scheme the Studio refuses", "settings", (doc) => (doc.rulesPdfFr = "ftp://example.com/rules.pdf"), "settings.rulesPdfFr should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it.each<[string, () => unknown[], readonly unknown[]]>([
    ["suit.key", () => listOf(fieldOf("suit", "key")), SUIT_KEYS],
    ["suit.extension", () => listOf(fieldOf("suit", "extension")), EXTENSION_KEYS],
    ["card.suit", () => listOf(fieldOf("card", "suit")), SUIT_KEYS],
    ["card.rank", () => listOf(fieldOf("card", "rank")), RANKS],
    ["bonusTile.key", () => listOf(fieldOf("bonusTile", "key")), BONUS_TILE_KEYS],
    ["bonusTile.number", () => listOf(fieldOf("bonusTile", "number")), BONUS_TILE_NUMBERS],
  ])("of %s offers the values the seed is built from, in the same order", (_name, offered, expected) => {
    expect(offered()).toEqual([...expected])
  })
})

// The Studio form rules of every game (skill `game-sanity-create`). Two hold for the whole Studio, the shared singletons included:
// no `description` (the grey sub-label) under any field, and a `game` document split into tabs
describe("the forms of the Studio", () => {
  it("have no description under any field, and a game document split into tabs", () => {
    expect(formProblems(types)).toEqual([])
  })

  it("file the game document in three tabs, the Board open first, its two 3D models as glTF files", () => {
    const game = typeOf("game")
    expect(game.groups?.map((group) => [group.name, group.default === true])).toEqual([
      ["board", true],
      ["backs", false],
      ["tokens", false],
    ])
    expect((game.fields ?? []).map((field) => [field.name, field.type, field.group])).toEqual([
      ["mat", "image", "board"],
      ["matFireworks", "image", "board"],
      ["torii", "image", "board"],
      ["cardHolderModel", "file", "board"],
      ["cardBack", "image", "backs"],
      ["clueToken", "image", "tokens"],
      ["clueTokenModel", "file", "tokens"],
      ["mistakes", "image", "tokens"],
    ])
    for (const model of ["cardHolderModel", "clueTokenModel"]) expect((fieldOf("game", model).options as { accept?: string } | undefined)?.accept, model).toContain(".glb")
  })

  it("give texts a Score ratings tab with one field per rating, lowest first, each a rating and a sentence", () => {
    const tab = (typeOf("texts").fields ?? []).filter((field) => field.group === "ratings")
    expect(tab.map((field) => field.name)).toEqual(RATING_KEYS.map(ratingField))
    for (const field of tab) expect((field.fields ?? []).map((inner) => [inner.name, inner.type]), field.name).toEqual([["label", "localeString"], ["line", "localeString"]])
    expect(typeOf("texts").groups?.map((group) => group.name)).toContain("ratings")
  })

  it("mark the box a colour comes from, and let nobody change it by hand", () => {
    expect((fieldOf("suit", "extension") as FieldDef & { readOnly?: unknown }).readOnly).toBe(true)
  })
})

// The others are checked on the card-like types of Hanabi, each with its image field:
// no Effect or Rule field, an English game key next to a localized name, the visual last and the quantity right before it
describe("the forms of the cards", () => {
  const CARD_FORMS: Record<string, string> = { suit: "pictogram", card: "card", bonusTile: "icon" }
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it.each(Object.keys(CARD_FORMS))("of the type %s have no Effect or Rule field", (type) => {
    expect(fieldNames(type).filter((name) => ["effect", "rule", "direction", "order"].includes(name.toLowerCase()))).toEqual([])
  })

  it.each(Object.entries(CARD_FORMS))("of the type %s end with the visual, and the quantity comes right before it", (type, image) => {
    expect(fieldNames(type).at(-1)).toBe(image)
    expect(fieldOf(type, image).type).toBe("image")
    if (fieldNames(type).includes("quantity")) expect(fieldNames(type).at(-2)).toBe("quantity")
  })

  it.each(Object.keys(CARD_FORMS))("of the type %s have an English game key whenever they have a name", (type) => {
    if (fieldNames(type).includes("name")) {
      expect(fieldOf(type, "name").type).toBe("localeString")
      expect(fieldNames(type)).toContain("key")
      expect(fieldOf(type, "key").type).toBe("string")
      expect(listOf(fieldOf(type, "key")).length).toBeGreaterThan(0)
    }
  })

  it("start with the identity: the game key of a colour or a tile, the value and the colour of a card", () => {
    expect(fieldNames("suit")).toEqual(["key", "name", "extension", "color", "firework", "pictogram"])
    expect(fieldNames("card")).toEqual(["rank", "suit", "quantity", "card"])
    expect(fieldNames("bonusTile")).toEqual(["key", "number", "name", "icon"])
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
    const filledFields = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => imageFieldOf(doc._type, path)))
    const studioFields = OWN_TYPES.flatMap((type) => imageFields(type, types))
    expect([...new Set(filledFields)].sort()).toEqual([...studioFields].sort())
  })

  it("each fill a place of their own", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
