import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { ADVANCED_CARD_KEYS, NUMBERS, SPECIAL_CARD_KEYS, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, GAME_DIR, PROJECT_ID } from "../config.ts"
import { advancedCardId, advancedNameOf } from "./advanced-cards.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { isWord } from "./names.ts"
import { specialCardId, specialNameOf } from "./special-cards.ts"
import { suitId, suitNameOf } from "./suits.ts"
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

/** The kinds of document the seed writes, and the ones whose fields the Skull King Studio defines itself (the others are shared with every game). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
/** The category of the suited cards, the three lists of cards the booklet names (p. 3) and the game's pictures. */
const OWN_TYPES = ["suit", "suitedCard", "specialCard", "advancedCard", "game"]
/** The card-like types: a face each, with a visual last. */
const CARD_TYPES = ["suitedCard", "specialCard", "advancedCard"]
/** The image fields of the shared types that an art slot fills: the favicon and the logo are the same fields in every game. */
const SHARED_IMAGE_FIELDS = ["settings.favicon", "settings.logo"]
/** What the seed leaves empty on purpose: the Spanish and the German of the eight names that are words of the game, which have no source. */
const GAPS = [
  ...SUIT_KEYS.filter((key) => isWord(suitNameOf(key))).map((key) => suitId(key)),
  ...SPECIAL_CARD_KEYS.filter((key) => isWord(specialNameOf(key))).map((key) => specialCardId(key)),
  ...ADVANCED_CARD_KEYS.filter((key) => isWord(advancedNameOf(key))).map((key) => advancedCardId(key)),
].flatMap((id) => ["es", "de"].map((language) => `${id}.name.${language}`))

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has a document type for each list: the suits, and the three kinds of cards the booklet names, never one type with a `kind` field", () => {
    for (const type of OWN_TYPES) expect(types.get(type)?.type, type).toBe("document")
    for (const other of ["card", "color", "category", "character", "pirate", "mermaid", "bidCard", "token"]) expect(types.has(other), other).toBe(false)
    for (const type of CARD_TYPES) expect((typeOf(type).fields ?? []).map((field) => field.name), type).not.toContain("kind")
  })

  it("lists the suits first, then the suited, the special and the advanced cards, under their own headings", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([
      ["suit", "Suits"],
      ["suitedCard", "Suited cards"],
      ["specialCard", "Special cards"],
      ["advancedCard", "Advanced cards (optional rules)"],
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
    expect([...empty].sort()).toEqual(GAPS.filter((gap) => seedDocs().some((doc) => doc._type === type && gap.startsWith(`${doc._id}.`))).sort())
  })

  it("leave 16 gaps on purpose: the Spanish and the German of the names of three suits, the Tigress, the Escape and the three advanced cards", () => {
    expect(GAPS).toHaveLength(16)
    expect(GAPS.slice(0, 2)).toEqual(["suit-parrot.name.es", "suit-parrot.name.de"])
    expect(GAPS).toContain("special-card-escape.name.de")
    expect(GAPS).not.toContain("special-card-skull-king.name.es")
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (typeName: string, field: string) => constraintsOf(fieldOf(typeName, field).validation).map((constraint) => constraint.name)
    expect(names("suit", "key")).toEqual(expect.arrayContaining(["required"]))
    expect(names("suitedCard", "number")).toEqual(expect.arrayContaining(["required"]))
    expect(names("suitedCard", "suit")).toEqual(expect.arrayContaining(["required"]))
    for (const type of ["specialCard", "advancedCard"]) {
      expect(names(type, "key"), type).toEqual(expect.arrayContaining(["required"]))
      expect(names(type, "quantity"), type).toEqual(expect.arrayContaining(["required", "integer", "min"]))
    }
    expect(names("game", "cardBack")).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a number above 14", "suited-card-parrot-7", (doc) => (doc.number = 15), "suited-card-parrot-7.number is 15, not one of"],
      ["a number of 0", "suited-card-parrot-7", (doc) => (doc.number = 0), "suited-card-parrot-7.number is 0, not one of"],
      ["a number written as text", "suited-card-parrot-7", (doc) => (doc.number = "7"), "suited-card-parrot-7.number should be a number"],
      ["a suit the Studio does not list", "suited-card-parrot-7", (doc) => (doc.suit = "green"), 'suited-card-parrot-7.suit is "green", not one of'],
      ["a missing suit", "suited-card-parrot-7", (doc) => delete doc.suit, "suited-card-parrot-7.suit is required"],
      ["a name, which a card named by its number and its suit does not have", "suited-card-parrot-7", (doc) => (doc.name = { _type: "localeString", en: "Parrot 7" }), 'suited-card-parrot-7.name is not a field of "suitedCard"'],
      ["copies of a suited card, each the only one of its kind", "suited-card-parrot-7", (doc) => (doc.quantity = 1), 'suited-card-parrot-7.quantity is not a field of "suitedCard"'],
      ["the bonus of a 14, which the face prints and the engine counts", "suited-card-jolly-roger-14", (doc) => (doc.bonus = 20), 'suited-card-jolly-roger-14.bonus is not a field of "suitedCard"'],
      ["a visual that is not an image", "suited-card-parrot-7", (doc) => (doc.image = "parrot-7.webp"), "suited-card-parrot-7.image should be an image"],
      ["a suit key the Studio does not list", "suit-parrot", (doc) => (doc.key = "green"), 'suit-parrot.key is "green", not one of'],
      ["the trump suit as a field, a rule of the engine", "suit-jolly-roger", (doc) => (doc.trump = true), 'suit-jolly-roger.trump is not a field of "suit"'],
      ["a special card the Studio does not list", "special-card-tigress", (doc) => (doc.key = "kraken"), 'special-card-tigress.key is "kraken", not one of'],
      ["a missing key", "special-card-tigress", (doc) => delete doc.key, "special-card-tigress.key is required"],
      ["no copy of the Escape", "special-card-escape", (doc) => (doc.quantity = 0), "special-card-escape.quantity must be at least 1"],
      ["a fraction of a copy", "special-card-escape", (doc) => (doc.quantity = 2.5), "special-card-escape.quantity must be an integer"],
      ["a missing quantity", "special-card-escape", (doc) => delete doc.quantity, "special-card-escape.quantity is required"],
      ["an effect that is not a text in the languages", "special-card-skull-king", (doc) => (doc.effect = "Beats the Pirates."), "special-card-skull-king.effect should be"],
      ["a rule, which a card does not have either", "special-card-tigress", (doc) => (doc.rule = "A Pirate or an Escape."), 'special-card-tigress.rule is not a field of "specialCard"'],
      ["a role field: the key says the card", "special-card-pirate-rosie", (doc) => (doc.kind = "pirate"), 'special-card-pirate-rosie.kind is not a field of "specialCard"'],
      ["an advanced card the Studio does not list", "advanced-card-loot", (doc) => (doc.key = "escape"), 'advanced-card-loot.key is "escape", not one of'],
      ["an effect on an advanced card", "advanced-card-kraken", (doc) => (doc.effect = "The trick is destroyed."), 'advanced-card-kraken.effect is not a field of "advancedCard"'],
      ["a back of the bid cards that is not an image", "game", (doc) => (doc.bidCardBack = "bid-back.webp"), "game.bidCardBack should be an image"],
      ["a token, which the game document has no field for", "game", (doc) => (doc.token = "token.webp"), 'game.token is not a field of "game"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "grandpabecksgames"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it("of the suited cards offer the numbers 1 to 14 under the figure printed on the card, and the four suits", () => {
    expect(listOf(fieldOf("suitedCard", "number"))).toEqual([...NUMBERS])
    expect((fieldOf("suitedCard", "number").options?.list ?? []).map((entry) => (entry as { title: string }).title)).toEqual(NUMBERS.map(String))
    expect(listOf(fieldOf("suitedCard", "suit"))).toEqual([...SUIT_KEYS])
  })

  it("offer the keys the seed is built from, in the same order", () => {
    const keysOf = (type: string) => seedDocs().filter((doc) => doc._type === type).map((doc) => doc.key)
    expect(listOf(fieldOf("suit", "key"))).toEqual([...SUIT_KEYS])
    expect(listOf(fieldOf("suit", "key"))).toEqual(keysOf("suit"))
    expect(listOf(fieldOf("specialCard", "key"))).toEqual([...SPECIAL_CARD_KEYS])
    expect(listOf(fieldOf("specialCard", "key"))).toEqual(keysOf("specialCard"))
    expect(listOf(fieldOf("advancedCard", "key"))).toEqual([...ADVANCED_CARD_KEYS])
    expect(listOf(fieldOf("advancedCard", "key"))).toEqual(keysOf("advancedCard"))
  })

  it("sort the suited cards on their suit, then their number, and the other lists on their key, by default", () => {
    const orderingOf = (type: string) => (typeOf(type) as TypeDef & { orderings?: { by: unknown[] }[] }).orderings?.[0]?.by
    expect(orderingOf("suitedCard")).toEqual([
      { field: "suit", direction: "asc" },
      { field: "number", direction: "asc" },
    ])
    for (const type of ["suit", "specialCard", "advancedCard"]) expect(orderingOf(type), type).toEqual([{ field: "key", direction: "asc" }])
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
    expect(groups.map((group) => group.name)).toEqual(["board", "backs", "bids"])
    expect(groups.filter((group) => group.default).map((group) => group.name)).toEqual(["board"])
    expect(fields.map((field) => [field.name, field.group])).toEqual([
      ["mat", "board"],
      ["cardBack", "backs"],
      ["bidCardLow", "bids"],
      ["bidCardHigh", "bids"],
      ["bidCardBack", "bids"],
    ])
  })

  it("hold pictures only in the game document", () => {
    for (const field of typeOf("game").fields ?? []) expect(field.type, field.name).toBe("image")
  })
})

// The others are checked on the card types of Skull King (the model is Hanabi's schema.test.ts): no Effect or Rule field, the identity first, the quantity second to last and the visual last, and an English
// game key next to every name.
describe("the forms of the cards", () => {
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it("have no Rule field, an Effect only on a special card, and no description under any field", () => {
    for (const type of [...CARD_TYPES, "suit"]) {
      expect(fieldNames(type).filter((name) => ["rule", ...(type === "specialCard" ? [] : ["effect"])].includes(name.toLowerCase())), type).toEqual([])
      expect((typeOf(type).fields ?? []).filter((field) => "description" in field).map((field) => field.name), type).toEqual([])
    }
  })

  it("put a suited card's identity first, its number and its suit, and end it with the visual: no name, no key, no quantity", () => {
    expect(fieldNames("suitedCard")).toEqual(["number", "suit", "image"])
    expect(fieldOf("suitedCard", "number").type).toBe("number")
    expect(fieldOf("suitedCard", "suit").type).toBe("string")
    expect(fieldOf("suitedCard", "image").type).toBe("image")
  })

  it("put a special or an advanced card's English key first, then its translated name (and a special card's effect), the quantity second to last and the visual last", () => {
    expect(fieldNames("specialCard")).toEqual(["key", "name", "effect", "quantity", "image"])
    expect(fieldOf("specialCard", "effect").type).toBe("localeText")
    expect(fieldNames("advancedCard")).toEqual(["key", "name", "quantity", "image"])
    for (const type of ["specialCard", "advancedCard"]) {
      expect(fieldOf(type, "name").type, type).toBe("localeString")
      expect(fieldOf(type, "quantity").type, type).toBe("number")
      expect(fieldOf(type, "image").type, type).toBe("image")
    }
  })

  it("give a suit its English key, its translated name and, last, its pictogram", () => {
    expect(fieldNames("suit")).toEqual(["key", "name", "pictogram"])
    expect(fieldOf("suit", "name").type).toBe("localeString")
    expect(fieldOf("suit", "pictogram").type).toBe("image")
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

  it("fill the image fields of the shared types that exist in the Studio, and no other", () => {
    const filledFields = filled()
      .filter((doc) => !OWN_TYPES.includes(doc._type))
      .flatMap((doc) => imagesOf(doc).map(({ path }) => imageFieldOf(doc._type, path)))
    expect([...new Set(filledFields)].sort()).toEqual(SHARED_IMAGE_FIELDS)
    for (const field of SHARED_IMAGE_FIELDS) expect(imageFields(field.split(".")[0] as string, types), field).toContain(field)
  })

  it("each fill a place of their own: 80 places", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(80)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
