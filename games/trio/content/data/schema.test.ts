import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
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

/** The kinds of document the seed writes, and the ones whose fields the Trio Studio defines itself (the others are shared with every game). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
/** One document type for all the cards: they are one kind of card. */
const OWN_TYPES = ["card", "game"]
/** The image fields of the shared types that an art slot fills: the favicon and the logo are the same fields in every game. */
const SHARED_IMAGE_FIELDS = ["settings.favicon", "settings.logo"]

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has one document type for the cards: one list, the numbers of one deck, and no category", () => {
    expect(types.get("card")?.type).toBe("document")
    for (const other of ["numberCard", "color", "colour", "category", "suit", "connection", "token"]) expect(types.has(other), other).toBe(false)
  })

  it("lists the cards under their own heading", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([["card", "Cards"]])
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

  it.each(OWN_TYPES)("of the type %s fill every field of the Studio form, the images apart", (type) => {
    const empty = seedDocs()
      .filter((doc) => doc._type === type)
      .flatMap((doc) => emptyFields(doc, typeOf(type), doc._id, types))
    expect(empty).toEqual([])
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (field: FieldDef) => constraintsOf(field.validation).map((constraint) => constraint.name)
    expect(names(fieldOf("card", "number"))).toEqual(expect.arrayContaining(["required"]))
    expect(names(fieldOf("card", "quantity"))).toEqual(expect.arrayContaining(["required", "integer", "min"]))
    expect(names(fieldOf("game", "cardBack"))).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a number above 12", "card-7", (doc) => (doc.number = 13), "card-7.number is 13, not one of"],
      ["a number of 0", "card-7", (doc) => (doc.number = 0), "card-7.number is 0, not one of"],
      ["a number written as text", "card-7", (doc) => (doc.number = "7"), "card-7.number should be a number"],
      ["a missing number", "card-7", (doc) => delete doc.number, "card-7.number is required"],
      ["a missing quantity", "card-7", (doc) => delete doc.quantity, "card-7.quantity is required"],
      ["no copy of a card", "card-7", (doc) => (doc.quantity = 0), "card-7.quantity must be at least 1"],
      ["a fraction of a copy", "card-7", (doc) => (doc.quantity = 1.5), "card-7.quantity must be an integer"],
      ["a quantity written as text", "card-7", (doc) => (doc.quantity = "3"), "card-7.quantity should be a number"],
      ["a visual that is not an image", "card-7", (doc) => (doc.image = "7.webp"), "card-7.image should be an image"],
      ["a name, which a card named by its number does not have", "card-7", (doc) => (doc.name = { _type: "localeString", fr: "7", en: "7", es: "7", de: "7" }), 'card-7.name is not a field of "card"'],
      ["a key: the number is the identity of a card", "card-7", (doc) => (doc.key = "7"), 'card-7.key is not a field of "card"'],
      ["a colour, which the face prints", "card-7", (doc) => (doc.color = "gold"), 'card-7.color is not a field of "card"'],
      ["the numbers a card is connected to, a rule of the engine that the face prints", "card-1", (doc) => (doc.connected = [6, 8]), 'card-1.connected is not a field of "card"'],
      ["an effect, which a card does not have", "card-7", (doc) => (doc.effect = "Wins the game."), 'card-7.effect is not a field of "card"'],
      ["a rule, which a card does not have either", "card-7", (doc) => (doc.rule = "Wins the game."), 'card-7.rule is not a field of "card"'],
      ["a card back that is not an image", "game", (doc) => (doc.cardBack = "back.webp"), "game.cardBack should be an image"],
      ["a token, which the game document has no field for", "game", (doc) => (doc.token = "token.webp"), 'game.token is not a field of "game"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "cocktailgames"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it("of the cards offers the numbers the seed is built from, in the same order, under the figure printed on the card", () => {
    const offered = listOf(fieldOf("card", "number"))
    expect(offered).toEqual([...NUMBERS])
    expect(offered).toEqual(seedDocs().filter((doc) => doc._type === "card").map((doc) => doc.number))
    expect((fieldOf("card", "number").options?.list ?? []).map((entry) => (entry as { title: string }).title)).toEqual(NUMBERS.map(String))
  })

  it("sorts the cards on their number by default", () => {
    const { orderings } = typeOf("card") as TypeDef & { orderings?: { by: unknown[] }[] }
    expect(orderings?.[0]?.by).toEqual([{ field: "number", direction: "asc" }])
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

  it("hold pictures only in the game document", () => {
    for (const field of typeOf("game").fields ?? []) expect(field.type, field.name).toBe("image")
  })
})

// The others are checked on the card type of Trio (the model is Hanabi's schema.test.ts): no Effect or Rule field, the identity first, the quantity second to last and the visual last.
// A card is named by its number: no name, no key.
describe("the forms of the cards", () => {
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it("have no Effect or Rule field, and no description under any field", () => {
    expect(fieldNames("card").filter((name) => ["effect", "rule"].includes(name.toLowerCase()))).toEqual([])
    expect((typeOf("card").fields ?? []).filter((field) => "description" in field).map((field) => field.name)).toEqual([])
  })

  it("put a card's identity first, its number, then the quantity, and end it with the visual", () => {
    expect(fieldNames("card")).toEqual(["number", "quantity", "image"])
    expect(fieldOf("card", "number").type).toBe("number")
    expect(fieldOf("card", "quantity").type).toBe("number")
    expect(fieldOf("card", "image").type).toBe("image")
  })

  it("give a card no name and no key: the number printed on it says what it is", () => {
    for (const field of ["name", "key"]) expect(fieldNames("card"), field).not.toContain(field)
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

  it("each fill a place of their own: 12 faces, the back, the mat, the logo and the favicon", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(16)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
