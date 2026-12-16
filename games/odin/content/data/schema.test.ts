import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { COLOR_KEYS, COLORS, NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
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

/** The kinds of document the seed writes, and the ones whose fields the Odin Studio defines itself (the others are shared with every game). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
const OWN_TYPES = ["color", "card", "specialCard", "game"]
/** The image fields of the shared types that an art slot fills: the logo and the favicon are the same fields in every game. */
const SHARED_IMAGE_FIELDS = ["settings.favicon", "settings.logo"]
/** What the seed leaves empty on purpose: the Spanish and the German of the six colour names, which have no source. */
const GAPS = COLOR_KEYS.flatMap((key) => ["es", "de"].map((language) => `color-${key}.name.${language}`))

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has one document type for the cards, the faces of one deck, and one for their colours: one list each, and no `kind` field", () => {
    expect(types.get("card")?.type).toBe("document")
    expect(types.get("color")?.type).toBe("document")
    for (const other of ["suit", "numberCard", "actionCard", "cardType", "category", "family", "character"]) expect(types.has(other), other).toBe(false)
    expect((typeOf("card").fields ?? []).map((field) => field.name)).not.toContain("kind")
  })

  it("lists the colours first, then the cards, then the cards of the expansions, under their own headings", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([
      ["color", "Colors"],
      ["card", "Cards"],
      ["specialCard", "Expansion cards"],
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

  it.each(OWN_TYPES)("of the type %s fill every field of the Studio form, the images apart, but the Spanish and German gaps", (type) => {
    const empty = seedDocs()
      .filter((doc) => doc._type === type)
      .flatMap((doc) => emptyFields(doc, typeOf(type), doc._id, types))
    const gaps = type === "color" ? [...GAPS] : type === "specialCard" ? ["card-goat.name.es", "card-thor.name.es"] : []
    expect([...empty].sort()).toEqual(gaps.sort())
  })

  it("leave 12 gaps on purpose: the Spanish and the German of the six colour names", () => {
    expect(GAPS).toHaveLength(12)
    expect(GAPS.slice(0, 2)).toEqual(["color-black.name.es", "color-black.name.de"])
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (typeName: string, field: string) => constraintsOf(fieldOf(typeName, field).validation).map((constraint) => constraint.name)
    expect(names("color", "key")).toEqual(expect.arrayContaining(["required"]))
    expect(names("card", "number")).toEqual(expect.arrayContaining(["required"]))
    expect(names("card", "color")).toEqual(expect.arrayContaining(["required"]))
    expect(names("game", "cardBack")).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a colour key outside the list", "color-red", (doc) => (doc.key = "purple"), 'color-red.key is "purple", not one of'],
      ["a missing colour key", "color-red", (doc) => delete doc.key, "color-red.key is required"],
      ["a name written as plain text", "color-red", (doc) => (doc.name = "Red"), "color-red.name should be an object"],
      ["a name typed as a localeText", "color-red", (doc) => (doc.name._type = "localeText"), 'color-red.name._type is "localeText", expected "localeString"'],
      ["a name in a language the Studio does not have", "color-red", (doc) => (doc.name.it = "Rosso"), "color-red.name.it is not a field"],
      ["a field the Studio does not have", "color-red", (doc) => (doc.hex = "#ff0000"), 'color-red.hex is not a field of "color"'],
      ["a number above 9", "card-red-3", (doc) => (doc.number = 10), "card-red-3.number is 10, not one of"],
      ["a number of 0", "card-red-3", (doc) => (doc.number = 0), "card-red-3.number is 0, not one of"],
      ["a number written as text", "card-red-3", (doc) => (doc.number = "3"), "card-red-3.number should be a number"],
      ["a missing number", "card-red-3", (doc) => delete doc.number, "card-red-3.number is required"],
      ["a card of a colour that does not exist", "card-red-3", (doc) => (doc.color = "purple"), 'card-red-3.color is "purple", not one of'],
      ["a missing colour", "card-red-3", (doc) => delete doc.color, "card-red-3.color is required"],
      ["a name, which a card does not have", "card-red-3", (doc) => (doc.name = { _type: "localeString", en: "Red 3" }), 'card-red-3.name is not a field of "card"'],
      ["a quantity, which a card does not have", "card-red-3", (doc) => (doc.quantity = 1), 'card-red-3.quantity is not a field of "card"'],
      ["an effect, which a card does not have", "card-red-3", (doc) => (doc.effect = "Nothing."), 'card-red-3.effect is not a field of "card"'],
      ["a rule, which a card does not have either", "card-red-3", (doc) => (doc.rule = "Nothing."), 'card-red-3.rule is not a field of "card"'],
      ["a visual that is not an image", "card-red-3", (doc) => (doc.image = "card-red-3.webp"), "card-red-3.image should be an image"],
      ["a card back that is not an image", "game", (doc) => (doc.cardBack = "back.webp"), "game.cardBack should be an image"],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "helvetiq"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it.each<[string, () => unknown[], readonly unknown[]]>([
    ["color.key", () => listOf(fieldOf("color", "key")), COLOR_KEYS],
    ["card.color", () => listOf(fieldOf("card", "color")), COLOR_KEYS],
    ["card.number", () => listOf(fieldOf("card", "number")), NUMBERS],
  ])("of %s offers the values the seed is built from, in the same order", (_name, offered, expected) => {
    expect(offered()).toEqual([...expected])
  })

  it("of the colours offers the keys the seed writes, under their English names", () => {
    expect(seedDocs().filter((doc) => doc._type === "color").map((doc) => doc.key)).toEqual(listOf(fieldOf("color", "key")))
    expect(COLORS.map((choice) => choice.title)).toEqual(["Black", "Blue", "Green", "Orange", "Pink", "Red"])
  })

  it("sorts the cards on their colour, then their number, by default", () => {
    const { orderings } = typeOf("card") as TypeDef & { orderings?: { by: unknown[] }[] }
    expect(orderings?.[0]?.by).toEqual([
      { field: "color", direction: "asc" },
      { field: "number", direction: "asc" },
    ])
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
    expect(groups.map((group) => group.name)).toEqual(["board", "backs"])
    expect(groups.filter((group) => group.default).map((group) => group.name)).toEqual(["board"])
    expect(fields.map((field) => [field.name, field.group])).toEqual([
      ["mat", "board"],
      ["cardBack", "backs"],
    ])
  })
})

// The others are checked on the card-like types of Odin (the model is Hanabi's schema.test.ts): no Effect or Rule field, an English game key next to a localized name,
// the identity first and the visual last. A card is named by its number and its colour: no name, no key, and no quantity, every card being the only one of its kind.
describe("the forms of the cards", () => {
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it.each(["color", "card"])("of the type %s have no Effect or Rule field, and no description under any field", (type) => {
    expect(fieldNames(type).filter((name) => ["effect", "rule"].includes(name.toLowerCase()))).toEqual([])
    expect((typeOf(type).fields ?? []).filter((field) => "description" in field).map((field) => field.name)).toEqual([])
  })

  it("put a card's identity first, its number then its colour, and end it with the visual", () => {
    expect(fieldNames("card")).toEqual(["number", "color", "image"])
    expect(fieldOf("card", "image").type).toBe("image")
    expect(fieldOf("card", "number").type).toBe("number")
    expect(fieldOf("card", "color").type).toBe("string")
  })

  it("give a card no name, no key and no quantity: the number and the colour say what it is, and there is one of each", () => {
    for (const field of ["name", "key", "quantity"]) expect(fieldNames("card"), field).not.toContain(field)
  })

  it("give a colour an English game key next to its localized name, and nothing else", () => {
    expect(fieldNames("color")).toEqual(["key", "name"])
    expect(fieldOf("color", "key").type).toBe("string")
    expect(listOf(fieldOf("color", "key")).length).toBeGreaterThan(0)
    expect(fieldOf("color", "name").type).toBe("localeString")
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

  it("fill the image fields of the shared types that exist in the Studio, and no other", () => {
    const filledFields = filled()
      .filter((doc) => !OWN_TYPES.includes(doc._type))
      .flatMap((doc) => imagesOf(doc).map(({ path }) => imageFieldOf(doc._type, path)))
    expect([...new Set(filledFields)].sort()).toEqual(SHARED_IMAGE_FIELDS)
    for (const field of SHARED_IMAGE_FIELDS) expect(imageFields(field.split(".")[0] as string, types), field).toContain(field)
  })

  it("each fill a place of their own: 54 faces, the two faces of the expansions, the back, the mat, the logo and the favicon", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(60)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
