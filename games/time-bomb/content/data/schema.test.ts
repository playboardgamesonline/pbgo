import { readFileSync } from "node:fs"
import { join } from "node:path"
import { constraintsOf, documentProblems, emptyFields, imageFieldOf, imageFields, imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc, FieldDef, TypeDef, Types } from "@pbgo/content-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { FACE_NUMBERS, TEAM_KEYS, TEAMS, WIRE_KEYS, WIRES } from "../../apps/studio/schemaTypes/constants.ts"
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

const fieldNames = (type: string) => (typeOf(type).fields ?? []).map((field) => field.name)

/** The values a field offers in its list, whether the list is plain values or titles with values. */
const listOf = (field: FieldDef): unknown[] =>
  (field.options?.list ?? []).map((entry) => (typeof entry === "object" && entry !== null && "value" in entry ? (entry as { value: unknown }).value : entry))

const docOf = (id: string): Doc => {
  const doc = seedDocs().find((candidate) => candidate._id === id)
  if (!doc) throw new Error(`No seed document "${id}"`)
  return doc
}

/** The kinds of document the seed writes. */
const SEED_TYPES = [...new Set(seedDocs().map((doc) => doc._type))]
/** The types whose fields the TimeBomb Studio defines itself (the others are shared with every game): the three lists and the game pictures. */
const OWN_TYPES = ["team", "roleCard", "wireCard", "game"]
/** The lists of the Studio: the category first, then the two kinds of card. */
const LISTS = ["team", "roleCard", "wireCard"]
/** The image fields of the shared types that an art slot fills: the logo is the same field in every game. */
const SHARED_IMAGE_FIELDS = ["settings.logo"]
/** What the seed leaves empty on purpose: the Spanish and the German of the names of the two teams and of the three wire cards, which have no source yet. */
const GAPS = [...TEAM_KEYS.map((key) => `team-${key}`), ...WIRE_KEYS.map((key) => `wire-card-${key}`)].flatMap((id) => ["es", "de"].map((language) => `${id}.name.${language}`))

describe("the Studio", () => {
  it("is the one of the project and the dataset the seed writes to", () => {
    expect({ projectId: studio.projectId, dataset: studio.dataset }).toEqual({ projectId: PROJECT_ID, dataset: DATASET })
  })

  it("has a document type for every kind of seed document", () => {
    expect(SEED_TYPES.map((type) => [type, types.get(type)?.type])).toEqual(SEED_TYPES.map((type) => [type, "document"]))
  })

  it("has one document type for each list, the teams, the role cards and the wire cards, and never a kind field", () => {
    for (const type of LISTS) expect(types.get(type)?.type, type).toBe("document")
    for (const type of LISTS) expect(fieldNames(type), type).not.toContain("kind")
    for (const other of ["card", "role", "wire", "character", "category", "token"]) expect(types.has(other), other).toBe(false)
  })

  it("lists the teams first, then the role cards and the wire cards, each under its own heading", () => {
    const source = readFileSync(join(GAME_DIR, "apps/studio/sanity.config.ts"), "utf8")
    expect([...source.matchAll(/\{ type: "(\w+)", title: "([^"]+)" \}/g)].map(([, type, title]) => [type, title])).toEqual([
      ["team", "Teams"],
      ["roleCard", "Role cards"],
      ["wireCard", "Wire cards"],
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
    const docs = seedDocs().filter((doc) => doc._type === type)
    const empty = docs.flatMap((doc) => emptyFields(doc, typeOf(type), doc._id, types))
    const gaps = GAPS.filter((gap) => docs.some((doc) => gap.startsWith(`${doc._id}.`)))
    expect([...empty].sort()).toEqual([...gaps].sort())
  })

  it("leave 10 gaps on purpose: the Spanish and the German of the names of two teams and three wire cards", () => {
    expect(GAPS).toHaveLength(10)
    expect(GAPS.slice(0, 2)).toEqual(["team-sherlock.name.es", "team-sherlock.name.de"])
  })

  it("read the validation rules of the real fields, which is what makes the checks above bite", () => {
    const names = (field: FieldDef) => constraintsOf(field.validation).map((constraint) => constraint.name)
    expect(names(fieldOf("team", "key"))).toEqual(expect.arrayContaining(["required"]))
    expect(names(fieldOf("roleCard", "team"))).toEqual(expect.arrayContaining(["required"]))
    expect(names(fieldOf("roleCard", "face"))).toEqual(expect.arrayContaining(["required", "integer", "min", "max"]))
    expect(names(fieldOf("wireCard", "key"))).toEqual(expect.arrayContaining(["required"]))
    expect(names(fieldOf("wireCard", "quantity"))).toEqual(expect.arrayContaining(["required", "integer", "min"]))
    expect(names(fieldOf("game", "wireCardBack"))).toEqual([])
  })

  describe("break the rules of the Studio, and are caught", () => {
    it.each<[string, string, (doc: Doc) => void, string]>([
      ["a team key outside the list", "team-sherlock", (doc) => (doc.key = "watson"), 'team-sherlock.key is "watson", not one of'],
      ["a missing team key", "team-sherlock", (doc) => delete doc.key, "team-sherlock.key is required"],
      ["a team name written as plain text", "team-sherlock", (doc) => (doc.name = "Sherlock team"), "team-sherlock.name should be an object"],
      ["a team name in a language the Studio does not have", "team-moriarty", (doc) => (doc.name = { _type: "localeString", fr: "Équipe Moriarty", en: "Moriarty team", it: "Squadra Moriarty" }), "team-moriarty.name.it is not a field"],
      ["a colour, which a team does not have", "team-sherlock", (doc) => (doc.color = "#006fa0"), 'team-sherlock.color is not a field of "team"'],
      ["a role card of no team", "role-card-sherlock-1", (doc) => delete doc.team, "role-card-sherlock-1.team is required"],
      ["a role card of a team outside the list", "role-card-sherlock-1", (doc) => (doc.team = "scotland-yard"), 'role-card-sherlock-1.team is "scotland-yard", not one of'],
      ["a missing face", "role-card-moriarty-2", (doc) => delete doc.face, "role-card-moriarty-2.face is required"],
      ["a face above five", "role-card-sherlock-5", (doc) => (doc.face = 6), "role-card-sherlock-5.face must be at most 5"],
      ["a face below one", "role-card-sherlock-1", (doc) => (doc.face = 0), "role-card-sherlock-1.face must be at least 1"],
      ["a face with a fraction", "role-card-sherlock-1", (doc) => (doc.face = 1.5), "role-card-sherlock-1.face must be an integer"],
      ["a face written as text", "role-card-sherlock-1", (doc) => (doc.face = "1"), "role-card-sherlock-1.face should be a number"],
      ["a name, which a role card does not have", "role-card-sherlock-1", (doc) => (doc.name = { _type: "localeString", fr: "Sherlock", en: "Sherlock" }), 'role-card-sherlock-1.name is not a field of "roleCard"'],
      ["a quantity, which a role card does not have", "role-card-moriarty-1", (doc) => (doc.quantity = 1), 'role-card-moriarty-1.quantity is not a field of "roleCard"'],
      ["a visual that is not an image", "role-card-sherlock-1", (doc) => (doc.image = "sherlock-1.webp"), "role-card-sherlock-1.image should be an image"],
      ["a wire key outside the list", "wire-card-safe", (doc) => (doc.key = "red-wire"), 'wire-card-safe.key is "red-wire", not one of'],
      ["a missing wire key", "wire-card-bomb", (doc) => delete doc.key, "wire-card-bomb.key is required"],
      ["a missing quantity", "wire-card-defusing", (doc) => delete doc.quantity, "wire-card-defusing.quantity is required"],
      ["no copy of a wire card", "wire-card-bomb", (doc) => (doc.quantity = 0), "wire-card-bomb.quantity must be at least 1"],
      ["a fraction of a copy", "wire-card-safe", (doc) => (doc.quantity = 1.5), "wire-card-safe.quantity must be an integer"],
      ["a quantity written as text", "wire-card-safe", (doc) => (doc.quantity = "31"), "wire-card-safe.quantity should be a number"],
      ["a wire name written as plain text", "wire-card-bomb", (doc) => (doc.name = "Bomb"), "wire-card-bomb.name should be an object"],
      ["an effect, which a wire card does not have", "wire-card-bomb", (doc) => (doc.effect = "The bomb explodes."), 'wire-card-bomb.effect is not a field of "wireCard"'],
      ["a rule, which a wire card does not have either", "wire-card-defusing", (doc) => (doc.rule = "Set it apart."), 'wire-card-defusing.rule is not a field of "wireCard"'],
      ["a card back that is not an image", "game", (doc) => (doc.wireCardBack = "back.webp"), "game.wireCardBack should be an image"],
      ["a wire cutters token that is not an image", "game", (doc) => (doc.wireCutters = "pliers.png"), "game.wireCutters should be an image"],
      ["a single card back, which the game does not have: the role cards and the wire cards have one each", "game", (doc) => (doc.cardBack = imageValue("card-back")), 'game.cardBack is not a field of "game"'],
      ["a publisher link that is not an address", "settings", (doc) => (doc.publisherUrl = "iello"), "settings.publisherUrl should be a URL"],
    ])("%s", (_name, id, change, expected) => {
      const doc = docOf(id)
      change(doc)
      expect(documentProblems(doc, types).join("\n")).toContain(expected)
    })
  })
})

describe("the option lists of the Studio", () => {
  it("of the teams offers the keys the seed is built from, in the same order, and so does the team of a role card", () => {
    expect(listOf(fieldOf("team", "key"))).toEqual([...TEAM_KEYS])
    expect(listOf(fieldOf("roleCard", "team"))).toEqual([...TEAM_KEYS])
    expect(listOf(fieldOf("team", "key"))).toEqual(seedDocs().filter((doc) => doc._type === "team").map((doc) => doc.key))
    expect(TEAMS.map((choice) => choice.title)).toEqual(["Sherlock team", "Moriarty team"])
  })

  it("of the faces offers one to five, the faces of the largest team", () => {
    expect(listOf(fieldOf("roleCard", "face"))).toEqual([...FACE_NUMBERS])
    expect(FACE_NUMBERS).toEqual([1, 2, 3, 4, 5])
  })

  it("of the wire cards offers the keys the seed is built from, in the same order", () => {
    expect(listOf(fieldOf("wireCard", "key"))).toEqual([...WIRE_KEYS])
    expect(listOf(fieldOf("wireCard", "key"))).toEqual(seedDocs().filter((doc) => doc._type === "wireCard").map((doc) => doc.key))
    expect(WIRES.map((choice) => choice.title)).toEqual(["Safe wire", "Defusing wire", "Bomb"])
  })

  it("sorts the role cards by team, the Sherlock team first, then by face", () => {
    const { orderings } = typeOf("roleCard") as TypeDef & { orderings?: { by: unknown[] }[] }
    expect(orderings?.[0]?.by).toEqual([
      { field: "team", direction: "desc" },
      { field: "face", direction: "asc" },
    ])
    expect([...TEAM_KEYS].sort().reverse()).toEqual(["sherlock", "moriarty"])
  })
})

// The rules every game's cards follow (the skill `game-sanity-create`; the model is Hanabi's schema.test.ts).
describe("the forms of the cards", () => {
  it.each(OWN_TYPES)("of the type %s have no Effect or Rule field, and no description under any field", (type) => {
    expect(fieldNames(type).filter((name) => ["effect", "rule", "rules"].includes(name.toLowerCase()))).toEqual([])
    expect((typeOf(type).fields ?? []).filter((field) => "description" in field).map((field) => field.name)).toEqual([])
  })

  it.each(LISTS)("of the type %s give an English game key to whatever has a name", (type) => {
    if (!fieldNames(type).includes("name")) return
    expect(fieldOf(type, "key").type).toBe("string")
    expect(listOf(fieldOf(type, "key")).length).toBeGreaterThan(0)
    expect(fieldOf(type, "name").type).toBe("localeString")
  })

  it("give a team its key and its translated name, and nothing else", () => {
    expect(fieldNames("team")).toEqual(["key", "name"])
  })

  it("give a role card its identity first, the team then the face, and the visual last: no name, no quantity", () => {
    expect(fieldNames("roleCard")).toEqual(["team", "face", "image"])
    expect(fieldOf("roleCard", "image").type).toBe("image")
  })

  it("end a wire card with the visual, and the quantity comes right before it; the key comes first, then the name", () => {
    expect(fieldNames("wireCard")).toEqual(["key", "name", "quantity", "image"])
    expect(fieldOf("wireCard", "image").type).toBe("image")
  })

  it("file the game document in tabs: exactly one open by default, every field in a tab it declares", () => {
    const { groups = [], fields = [] } = typeOf("game") as Omit<TypeDef, "fields"> & {
      groups?: { name: string; default?: boolean }[]
      fields?: (FieldDef & { group?: string })[]
    }
    expect(groups.map((group) => group.name)).toEqual(["board", "backs", "tokens"])
    expect(groups.filter((group) => group.default).map((group) => group.name)).toEqual(["board"])
    expect(fields.map((field) => [field.name, field.group])).toEqual([
      ["mat", "board"],
      ["roleCardBack", "backs"],
      ["wireCardBack", "backs"],
      ["wireCutters", "tokens"],
    ])
    for (const field of fields) expect(field.type, field.name).toBe("image")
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

  it("each fill a place of their own: eight role faces, three wire faces, two backs, the token, the mat and the logo", () => {
    const places = filled().flatMap((doc) => imagesOf(doc).map(({ path }) => `${doc._id}${path}`))
    expect(places).toHaveLength(ART_SLOTS.length)
    expect(ART_SLOTS).toHaveLength(16)
    expect(new Set(places).size).toBe(ART_SLOTS.length)
  })

  it("leave documents that still satisfy the Studio, with every image in", () => {
    expect(filled().flatMap((doc) => documentProblems(doc, types))).toEqual([])
  })
})
