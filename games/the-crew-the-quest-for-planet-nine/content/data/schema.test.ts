import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formProblems } from "@pbgo/content-kit/form-rules"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { COLOR_KEYS, ROCKET_VALUES, TASK_TOKEN_KEYS, VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, GAME_DIR, PROJECT_ID } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { colorId } from "./colors.ts"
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

/** The titles a field shows in its list. */
const titlesOf = (field: FieldDef): unknown[] => (field.options?.list ?? []).map((entry) => (entry as { title: string }).title)

const docOf = (id: string): Doc => {
  const doc = seedDocs().find((candidate) => candidate._id === id)
  if (!doc) throw new Error(`No seed document "${id}"`)
  return doc
}

/** The kinds of document the seed writes, and the ones whose fields The Crew's Studio defines itself (the others are shared with every game). */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
/** The category of the color cards and the task cards, the four lists of pieces the box names (p. 2) and the game's pictures. */
const OWN_TYPES = ["color", "colorCard", "rocketCard", "taskCard", "taskToken", "game"]
/** The pieces: a face each, with a visual last. */
const PIECE_TYPES = ["colorCard", "rocketCard", "taskCard", "taskToken"]
/** The image fields of the shared types that an art slot fills: the favicon and the logo are the same fields in every game. */
const SHARED_IMAGE_FIELDS = ["settings.favicon", "settings.logo"]
/** What the seed leaves empty on purpose in its own types: the Spanish and the German of the names of the four colors, which have no source. */
const GAPS = COLOR_KEYS.flatMap((key) => ["es", "de"].map((language) => `${colorId(key)}.name.${language}`))

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has a document type for each list: the colors, and the color cards, the rocket cards, the task cards and the task tokens the box names, never one type with a `kind` field", () => {
    for (const type of OWN_TYPES) expect(types.get(type)?.type, type).toBe("document")
    for (const other of ["card", "suit", "rocket", "task", "token", "mission", "reminderCard", "radioToken", "distressToken", "commanderToken"]) expect(types.has(other), other).toBe(false)
    for (const type of PIECE_TYPES) expect((typeOf(type).fields ?? []).map((field) => field.name), type).not.toContain("kind")
  })

  it("lists the colors first, then the color cards, the rocket cards, the task cards and the task tokens, under their own headings", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([
      ["color", "Colors"],
      ["colorCard", "Color cards"],
      ["rocketCard", "Rocket cards"],
      ["taskCard", "Task cards"],
      ["taskToken", "Task tokens"],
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

  it("leave 8 gaps on purpose in their own types: the Spanish and the German of the names of the four colors", () => {
    expect(GAPS).toHaveLength(8)
    expect(GAPS.slice(0, 2)).toEqual(["color-pink.name.es", "color-pink.name.de"])
    expect(GAPS).toContain("color-yellow.name.de")
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (typeName: string, field: string) => constraintsOf(fieldOf(typeName, field).validation).map((constraint) => constraint.name)
    expect(names("color", "key")).toEqual(expect.arrayContaining(["required"]))
    for (const type of ["colorCard", "taskCard"]) {
      expect(names(type, "value"), type).toEqual(expect.arrayContaining(["required"]))
      expect(names(type, "color"), type).toEqual(expect.arrayContaining(["required"]))
    }
    expect(names("rocketCard", "value")).toEqual(expect.arrayContaining(["required"]))
    expect(names("taskToken", "key")).toEqual(expect.arrayContaining(["required"]))
    expect(names("game", "cardBack")).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a value above 9", "color-card-pink-7", (doc) => (doc.value = 10), "color-card-pink-7.value is 10, not one of"],
      ["a value of 0", "color-card-pink-7", (doc) => (doc.value = 0), "color-card-pink-7.value is 0, not one of"],
      ["a value written as text", "color-card-pink-7", (doc) => (doc.value = "7"), "color-card-pink-7.value should be a number"],
      ["a color the Studio does not list", "color-card-pink-7", (doc) => (doc.color = "red"), 'color-card-pink-7.color is "red", not one of'],
      ["the rockets as a color: they are a list of their own", "color-card-pink-7", (doc) => (doc.color = "rocket"), 'color-card-pink-7.color is "rocket", not one of'],
      ["a missing color", "color-card-pink-7", (doc) => delete doc.color, "color-card-pink-7.color is required"],
      ["a name, which a card named by its value and its color does not have", "color-card-pink-7", (doc) => (doc.name = { _type: "localeString", en: "Pink 7" }), 'color-card-pink-7.name is not a field of "colorCard"'],
      ["copies of a color card, each the only one of its kind", "color-card-pink-7", (doc) => (doc.quantity = 1), 'color-card-pink-7.quantity is not a field of "colorCard"'],
      ["the symbol of its color, which the color's pictogram holds", "color-card-blue-3", (doc) => (doc.symbol = "looped arrow"), 'color-card-blue-3.symbol is not a field of "colorCard"'],
      ["an effect, which a card does not have", "color-card-yellow-9", (doc) => (doc.effect = "Wins the trick."), 'color-card-yellow-9.effect is not a field of "colorCard"'],
      ["a visual that is not an image", "color-card-pink-7", (doc) => (doc.image = "pink-7.webp"), "color-card-pink-7.image should be an image"],
      ["a rocket above 4", "rocket-card-4", (doc) => (doc.value = 5), "rocket-card-4.value is 5, not one of"],
      ["a missing value", "rocket-card-4", (doc) => delete doc.value, "rocket-card-4.value is required"],
      ["a color key on a rocket card, whose colour is a hex code", "rocket-card-1", (doc) => (doc.color = "pink"), "rocket-card-1.color"],
      ["a colour of a color that is not a hex code", "color-pink", (doc) => (doc.color = "pink"), "color-pink.color"],
      ["a colour of a color written with three digits", "color-blue", (doc) => (doc.color = "#38c"), "color-blue.color"],
      ["the trump as a field, a rule of the engine", "rocket-card-1", (doc) => (doc.trump = true), 'rocket-card-1.trump is not a field of "rocketCard"'],
      ["a rule, which a card does not have either", "rocket-card-4", (doc) => (doc.rule = "Its holder is the commander."), 'rocket-card-4.rule is not a field of "rocketCard"'],
      ["a task card above 9", "task-card-green-3", (doc) => (doc.value = 10), "task-card-green-3.value is 10, not one of"],
      ["a rocket task card, which the box has none of", "task-card-green-3", (doc) => (doc.color = "rocket"), 'task-card-green-3.color is "rocket", not one of'],
      ["the playing card a task asks for as a reference: its value and its color say it", "task-card-green-3", (doc) => (doc.card = { _type: "reference", _ref: "color-card-green-3" }), 'task-card-green-3.card is not a field of "taskCard"'],
      ["a task token the Studio does not list", "task-token-omega", (doc) => (doc.key = "alpha"), 'task-token-omega.key is "alpha", not one of'],
      ["a missing key", "task-token-omega", (doc) => delete doc.key, "task-token-omega.key is required"],
      ["the order a token sets, a rule of the engine", "task-token-number-1", (doc) => (doc.order = 1), 'task-token-number-1.order is not a field of "taskToken"'],
      ["a name, which a token named by its figure does not have", "task-token-arrow-2", (doc) => (doc.name = { _type: "localeString", en: "Two chevrons" }), 'task-token-arrow-2.name is not a field of "taskToken"'],
      ["a color key the Studio does not list", "color-pink", (doc) => (doc.key = "purple"), 'color-pink.key is "purple", not one of'],
      ["the trump as a field of a color", "color-blue", (doc) => (doc.trump = false), 'color-blue.trump is not a field of "color"'],
      ["a reminder card that is not an image", "game", (doc) => (doc.reminderCard = "reminder.webp"), "game.reminderCard should be an image"],
      ["the missions, which the game document has no field for", "game", (doc) => (doc.missions = "logbook.webp"), 'game.missions is not a field of "game"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "kosmos"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it("of the color cards and the task cards offer the values 1 to 9 under the figure printed on the card, and the four colors", () => {
    for (const type of ["colorCard", "taskCard"]) {
      expect(listOf(fieldOf(type, "value")), type).toEqual([...VALUES])
      expect(titlesOf(fieldOf(type, "value")), type).toEqual(VALUES.map(String))
      expect(listOf(fieldOf(type, "color")), type).toEqual([...COLOR_KEYS])
    }
  })

  it("of the rocket cards offer the values 1 to 4", () => {
    expect(listOf(fieldOf("rocketCard", "value"))).toEqual([...ROCKET_VALUES])
    expect(titlesOf(fieldOf("rocketCard", "value"))).toEqual(ROCKET_VALUES.map(String))
  })

  it("offer the keys the seed is built from, in the same order", () => {
    const keysOf = (type: string) => seedDocs().filter((doc) => doc._type === type).map((doc) => doc.key)
    expect(listOf(fieldOf("color", "key"))).toEqual([...COLOR_KEYS])
    expect(listOf(fieldOf("color", "key"))).toEqual(keysOf("color"))
    expect(listOf(fieldOf("taskToken", "key"))).toEqual([...TASK_TOKEN_KEYS])
    expect(listOf(fieldOf("taskToken", "key"))).toEqual(keysOf("taskToken"))
  })

  it("sort the color cards and the task cards on their color, then their value, the rocket cards on their value and the other lists on their key, by default", () => {
    const orderingOf = (type: string) => (typeOf(type) as TypeDef & { orderings?: { by: unknown[] }[] }).orderings?.[0]?.by
    for (const type of ["colorCard", "taskCard"]) {
      expect(orderingOf(type), type).toEqual([
        { field: "color", direction: "asc" },
        { field: "value", direction: "asc" },
      ])
    }
    expect(orderingOf("rocketCard")).toEqual([{ field: "value", direction: "asc" }])
    for (const type of ["color", "taskToken"]) expect(orderingOf(type), type).toEqual([{ field: "key", direction: "asc" }])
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
    expect(groups.map((group) => group.name)).toEqual(["board", "backs", "reminders", "tokens"])
    expect(groups.filter((group) => group.default).map((group) => group.name)).toEqual(["board"])
    expect(fields.map((field) => [field.name, field.group])).toEqual([
      ["mat", "board"],
      ["cardBack", "backs"],
      ["taskCardBack", "backs"],
      ["reminderCard", "reminders"],
      ["radioTokenGreen", "tokens"],
      ["radioTokenRed", "tokens"],
      ["distressTokenActive", "tokens"],
      ["distressTokenInactive", "tokens"],
      ["commanderToken", "tokens"],
    ])
  })

  it("hold pictures only in the game document", () => {
    for (const field of typeOf("game").fields ?? []) expect(field.type, field.name).toBe("image")
  })
})

// The others are checked on the pieces of The Crew (the model is Hanabi's schema.test.ts): no Effect or Rule field, the identity first and the visual last, no quantity (every piece is the only one of its
// kind), and an English game key next to every name.
describe("the forms of the pieces", () => {
  const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

  it("have no Effect or Rule field, and no description under any field", () => {
    for (const type of [...PIECE_TYPES, "color"]) {
      expect(fieldNames(type).filter((name) => ["effect", "rule"].includes(name.toLowerCase())), type).toEqual([])
      expect((typeOf(type).fields ?? []).filter((field) => "description" in field).map((field) => field.name), type).toEqual([])
    }
  })

  it("put a color card's and a task card's identity first, its value and its color, and end it with the visual: no name, no key, no quantity", () => {
    for (const type of ["colorCard", "taskCard"]) {
      expect(fieldNames(type), type).toEqual(["value", "color", "image"])
      expect(fieldOf(type, "value").type, type).toBe("number")
      expect(fieldOf(type, "color").type, type).toBe("string")
      expect(fieldOf(type, "image").type, type).toBe("image")
    }
  })

  it("give a rocket card its value, its colour and its visual, and nothing else", () => {
    expect(fieldNames("rocketCard")).toEqual(["value", "color", "image"])
    expect(fieldOf("rocketCard", "value").type).toBe("number")
    expect(fieldOf("rocketCard", "color").type).toBe("string")
    expect(fieldOf("rocketCard", "image").type).toBe("image")
  })

  it("give a task token its English key and its visual, and no name: it is named by the figure or the sign it prints", () => {
    expect(fieldNames("taskToken")).toEqual(["key", "image"])
    expect(fieldOf("taskToken", "key").type).toBe("string")
    expect(fieldOf("taskToken", "image").type).toBe("image")
  })

  it("give a color its English key, its translated name, its colour and, last, its pictogram", () => {
    expect(fieldNames("color")).toEqual(["key", "name", "color", "pictogram"])
    expect(fieldOf("color", "name").type).toBe("localeString")
    expect(fieldOf("color", "color").type).toBe("string")
    expect(fieldOf("color", "pictogram").type).toBe("image")
  })

  it("count no copies: every piece is the only one of its kind", () => {
    for (const type of PIECE_TYPES) expect(fieldNames(type), type).not.toContain("quantity")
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

  it("each fill a place of their own: 101 places", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(101)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
