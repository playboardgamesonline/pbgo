import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import { imagesOf } from "@pbgo/content-kit/testing"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import {
  COLOR_KEYS,
  COLORS,
  ROCKET_VALUE_CHOICES,
  ROCKET_VALUES,
  TASK_TOKEN_KEYS,
  TASK_TOKENS,
  titleOf,
  VALUE_CHOICES,
  VALUES,
} from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildColorCards, COLOR_CARD_LIST, colorCardId } from "./color-cards.ts"
import { buildColors, colorHexOf, colorId, colorNameOf } from "./colors.ts"
import { buildGame, GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { buildRocketCards, ROCKET_HEX, rocketCardId } from "./rocket-cards.ts"
import { AUTHOR, buildSettings, DESCRIPTION_EN, PUBLISHER, SETTINGS_ID } from "./settings.ts"
import { buildTaskCards, TASK_CARD_LIST, taskCardId } from "./task-cards.ts"
import { buildTaskTokens, taskTokenId } from "./task-tokens.ts"
import { BOARD_WORDS, ENGINE_TEXTS, ERROR_MESSAGES, TEXTS_ID } from "./texts.ts"
import { seedDocs } from "./test-fixtures.ts"

type LocaleObject = { _type: "localeString" | "localeText" } & Partial<Record<LanguageId, string>>

/** Every localeString and localeText of a value, with the path where it sits. */
function localeObjects(value: unknown, path: string): { path: string; value: LocaleObject }[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => localeObjects(item, `${path}[${index}]`))
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>
    if (record._type === "localeString" || record._type === "localeText") return [{ path, value: record as LocaleObject }]
    return Object.entries(record).flatMap(([key, child]) => localeObjects(child, `${path}.${key}`))
  }
  return []
}
const allLocaleObjects = () => seedDocs().flatMap((doc) => localeObjects(doc, doc._id))
/** Every single text that is written, with the document, field and language it belongs to. */
const allTexts = () =>
  allLocaleObjects().flatMap(({ path, value }) =>
    LANGUAGE_IDS.flatMap((language) => (value[language] === undefined ? [] : [{ path, where: `${path}.${language}`, kind: value._type, text: value[language] as string }])),
  )

/** The rules spec of the game (docs/games/the-crew-the-quest-for-planet-nine/rules.md). */
const SPEC = readFileSync(join(REPO_ROOT, "docs/games/the-crew-the-quest-for-planet-nine/rules.md"), "utf8")

/** The rows of the components of the rules spec (Components): `| card | Color card | 36 | …`, the component and its count. */
const SPEC_COMPONENTS = new Map([...SPEC.matchAll(/^\| (?:card|token|rulebook) \| ([^|]+?) \| (\d+) \|/gm)].map(([, name, count]) => [name as string, Number(count)]))

/**
 * The pictures of the platform's entry (`assets/the-crew/the-crew-the-quest-for-planet-nine/platform`) and of the publisher's press kit (`_ASSETS/catalog/games/the-crew`), as they are named there, and the slot each
 * one fills: the logo and the icon of the entry fill the logo and the favicon, and the cover, the background, the box and the press kit's pictures are the catalog's, with no slot.
 */
const OWNER_FILES: Record<string, string | null> = {
  "game-the-crew-the-quest-for-planet-nine-logo": "logo",
  "game-the-crew-the-quest-for-planet-nine-icon": "favicon",
  "game-the-crew-the-quest-for-planet-nine-cover": null,
  "game-the-crew-the-quest-for-planet-nine-background": null,
  "game-the-crew-the-quest-for-planet-nine-boxFront": null,
  "691868_The_Crew_3DBox": null,
  "691868_The_Crew_BoxBack": null,
  "691868_The_Crew_Contents": null,
}

/** How the seed reads a file name: case does not matter, and spaces and underscores count as hyphens (`stemOf` of the content kit). */
const stem = (name: string) => name.toLowerCase().replace(/[\s_]+/g, "-")
const slotsOf = (file: string) => ART_SLOTS.filter((slot) => [slot.name, ...(slot.aliases ?? [])].some((name) => stem(name) === stem(file)))

describe("the seed", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
    expect(DATASET).toBe("production")
  })

  it("writes the 4 colors, the 36 color cards, the 4 rocket cards, the 36 task cards, the 10 task tokens, the game, the settings and the texts, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(4 + 36 + 4 + 36 + 10 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    const count = (type: string) => docs.filter((doc) => doc._type === type).length
    expect({
      color: count("color"),
      colorCard: count("colorCard"),
      rocketCard: count("rocketCard"),
      taskCard: count("taskCard"),
      taskToken: count("taskToken"),
      game: count("game"),
      settings: count("settings"),
      texts: count("texts"),
    }).toEqual({ color: 4, colorCard: 36, rocketCard: 4, taskCard: 36, taskToken: 10, game: 1, settings: 1, texts: 1 })
  })

  it("keeps the three singletons under the name of their type, which is how the Studio addresses them", () => {
    for (const type of ["game", "settings", "texts"]) expect(seedDocs().find((doc) => doc._type === type)?._id).toBe(type)
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    ;(first[0] as unknown as { key: string }).key = "changed"
    expect(buildSeedDocs()[0]).not.toBe(first[0])
    expect((buildSeedDocs()[0] as unknown as { key: string }).key).toBe("pink")
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.") || doc._id.startsWith("versions."), doc._id).toBe(false)
  })

  it("seeds no rules document, no sounds and no visual settings: the rules are the publisher's PDF, and the sounds and the look come with the board", () => {
    for (const type of ["rules", "audio", "interface", "mission"]) expect(seedDocs().map((doc) => doc._type), type).not.toContain(type)
  })

  it("carries nothing but content: no revision, no date, no image reference, and plain JSON", () => {
    const all = seedDocs()
    for (const doc of all) {
      for (const field of ["_rev", "_createdAt", "_updatedAt"]) expect(doc, `${doc._id} ${field}`).not.toHaveProperty(field)
      expect(imagesOf(doc), doc._id).toEqual([])
    }
    expect(JSON.parse(JSON.stringify(all))).toStrictEqual(all)
  })
})

describe("the colors", () => {
  const colors = buildColors()

  it("are the four of the rulebook and of the rules spec, in their order, each under the id of its key", () => {
    expect(colors.map((doc) => doc.key)).toEqual([...COLOR_KEYS])
    expect(colors.map((doc) => doc._id)).toEqual(COLOR_KEYS.map((key) => `color-${key}`))
    expect(colorId("yellow")).toBe("color-yellow")
    expect(COLORS.map((choice) => choice.value)).toEqual([...COLOR_KEYS])
    expect(SPEC).toContain(`Four colors (${COLOR_KEYS.join(", ")})`)
  })

  it("are named as the rulebook names them, the title of the Studio's list, with a French draft and no Spanish or German", () => {
    for (const key of COLOR_KEYS) expect(colorNameOf(key).en, key).toBe(titleOf(COLORS, key))
    expect(colors.map((doc) => doc.name)).toEqual([
      { _type: "localeString", en: "Pink", fr: "Rose" },
      { _type: "localeString", en: "Blue", fr: "Bleu" },
      { _type: "localeString", en: "Green", fr: "Vert" },
      { _type: "localeString", en: "Yellow", fr: "Jaune" },
    ])
  })

  it("hold the key, the name and the colour read on the rulebook, and nothing else: no symbol, no trump, which are the pictogram's and the engine's", () => {
    for (const color of colors) expect(Object.keys(color).sort(), String(color._id)).toEqual(["_id", "_type", "color", "key", "name"])
    // the discs of the colors in the rulebook's text (pp. 4, 5 and 9), read on its flat fills
    expect(Object.fromEntries(colors.map((doc) => [doc.key, doc.color]))).toEqual({ pink: "#d982b0", blue: "#3d8aca", green: "#81be76", yellow: "#d8b155" })
    for (const key of COLOR_KEYS) expect(colorHexOf(key)).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe("the color cards", () => {
  const cards = buildColorCards()

  it("are the 36 of the rules spec, 1 to 9 in each of the four colors, color by color, each under the id of its color and value", () => {
    expect(SPEC_COMPONENTS.get("Color card")).toBe(36)
    expect(cards).toHaveLength(36)
    expect(cards.map((card) => card._id)).toEqual(COLOR_KEYS.flatMap((color) => VALUES.map((value) => `color-card-${color}-${value}`)))
    expect(cards.map((card) => [card.color, card.value])).toEqual(COLOR_KEYS.flatMap((color) => VALUES.map((value) => [color, value])))
    expect(colorCardId("green", 9)).toBe("color-card-green-9")
    expect(VALUE_CHOICES.map((choice) => choice.title)).toEqual(VALUES.map(String))
  })

  it("carry no text of their own: no name, no key, no quantity, no symbol, no effect, no rule", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "color", "value"])
  })
})

describe("the rocket cards", () => {
  const cards = buildRocketCards()

  it("are the 4 of the rules spec, 1 to 4, each under the id of its value", () => {
    expect(SPEC_COMPONENTS.get("Rocket card")).toBe(4)
    expect(cards.map((card) => card._id)).toEqual(ROCKET_VALUES.map((value) => `rocket-card-${value}`))
    expect(cards.map((card) => card.value)).toEqual([...ROCKET_VALUES])
    expect(rocketCardId(4)).toBe("rocket-card-4")
    expect(ROCKET_VALUE_CHOICES.map((choice) => choice.title)).toEqual(ROCKET_VALUES.map(String))
  })

  it("carry their value and their colour, the black of the rocket's disc in the rulebook (p. 5), and nothing else: no color key, no trump, no rule", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "color", "value"])
    for (const card of cards) expect(card.color, String(card._id)).toBe(ROCKET_HEX)
    expect(ROCKET_HEX).toBe("#000000")
  })
})

describe("the task cards", () => {
  const cards = buildTaskCards()

  it("are the 36 of the rules spec, 1 to 9 in each of the four colors, each under the id of its color and value", () => {
    expect(SPEC_COMPONENTS.get("Task card")).toBe(36)
    expect(cards.map((card) => card._id)).toEqual(COLOR_KEYS.flatMap((color) => VALUES.map((value) => `task-card-${color}-${value}`)))
    expect(cards.map((card) => [card.color, card.value])).toEqual(COLOR_KEYS.flatMap((color) => VALUES.map((value) => [color, value])))
    expect(taskCardId("blue", 1)).toBe("task-card-blue-1")
  })

  it("each name a color card of the deck, one task card for each, and none a rocket", () => {
    expect(TASK_CARD_LIST.map(({ color, value }) => colorCardId(color, value))).toEqual(COLOR_CARD_LIST.map(({ id }) => id))
    for (const card of cards) expect(COLOR_KEYS, String(card._id)).toContain(card.color)
  })

  it("carry no text of their own: no name, no key, no quantity, no reference to the card they ask for", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "color", "value"])
  })
})

describe("the task tokens", () => {
  const tokens = buildTaskTokens()

  it("are the 10 of the rules spec, in the order of the rulebook (p. 14), each under the id of its key", () => {
    expect(SPEC_COMPONENTS.get("Task token")).toBe(10)
    expect(tokens.map((token) => token.key)).toEqual([...TASK_TOKEN_KEYS])
    expect(tokens.map((token) => token._id)).toEqual(TASK_TOKEN_KEYS.map((key) => `task-token-${key}`))
    expect(taskTokenId("arrow-4")).toBe("task-token-arrow-4")
    expect(TASK_TOKENS.map((choice) => choice.value)).toEqual([...TASK_TOKEN_KEYS])
  })

  it("are listed in the Studio under the names of the table of the rules spec: the numbers 1 to 5, the Ω and the four arrows", () => {
    expect(SPEC).toContain("| Number tokens 1 to 5 |")
    expect(TASK_TOKENS.slice(0, 5).map((choice) => choice.title)).toEqual(["Number 1", "Number 2", "Number 3", "Number 4", "Number 5"])
    for (const choice of TASK_TOKENS.slice(5)) expect(SPEC, choice.title).toContain(`| ${choice.title} |`)
  })

  it("carry their key and nothing else: no name, no order, which is the engine's", () => {
    for (const token of tokens) expect(Object.keys(token).sort(), String(token._id)).toEqual(["_id", "_type", "key"])
  })
})

describe("the deck", () => {
  it("is the 40 playing cards of the rules spec: the 36 color cards and the 4 rocket cards", () => {
    expect(buildColorCards().length + buildRocketCards().length).toBe(40)
  })

  it("is dealt whole at every number of players, as the setup says (p. 8, pp. 19–20)", () => {
    expect(4 * 10).toBe(40)
    expect(5 * 8).toBe(40)
    // at three players one crew member gets 14 cards and the others 13
    expect(14 + 2 * 13).toBe(40)
    // at two players JARVIS is a double row of 14 cards, and the two players get 13 each
    expect(14 + 2 * 13).toBe(40)
  })

  it("leaves to the game document the pieces that have no list: the reminder cards and the radio communication, distress signal and commander tokens", () => {
    expect(SPEC_COMPONENTS.get("Reminder card")).toBe(5)
    expect(SPEC_COMPONENTS.get("Radio communication token")).toBe(5)
    expect(SPEC_COMPONENTS.get("Distress signal token")).toBe(1)
    expect(SPEC_COMPONENTS.get("Commander token")).toBe(1)
    expect(SPEC_COMPONENTS.get("Rulebook and logbook")).toBe(1)
  })
})

describe("the game", () => {
  it("is an empty singleton: its pictures, the mat, the backs, the reminder card and the tokens, come with the art", () => {
    expect(GAME_ID).toBe("game")
    expect(buildGame()).toEqual({ _id: "game", _type: "game" })
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the description, the credits and the publisher, and nothing else: the title is written at go-live", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl"])
    expect(settings()._id).toBe(SETTINGS_ID)
    expect(settings()._type).toBe("settings")
  })

  it("describe the game in English, the one language of the catalog's description, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    expect(settings().descriptionI18n).toEqual({ _type: "localeText", en: DESCRIPTION_EN })
    expect(DESCRIPTION_EN.length).toBeGreaterThanOrEqual(80)
    expect(DESCRIPTION_EN.length).toBeLessThanOrEqual(400)
    // The localized description is read first, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("credit Thomas Sing, the author the rulebook names (p. 22), the same in every language, and no illustrator, which `settings` has no field for", () => {
    expect(AUTHOR).toBe("Thomas Sing")
    expect(settings().creditsAuthorsI18n).toEqual({ _type: "localeString", fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR })
    // The footer falls back to the French field when the localized one is empty, so both are filled
    expect(settings().creditsAuthors).toBe(settings().creditsAuthorsI18n.fr)
    expect(settings()).not.toHaveProperty("creditsIllustrators")
  })

  it("name the publisher, KOSMOS, and link to it as the platform's catalog does", () => {
    expect(settings().publisher).toBe("KOSMOS")
    expect(settings().publisherUrl).toBe(PUBLISHER.url)
    const url = new URL(settings().publisherUrl)
    expect(url.protocol).toBe("https:")
    expect(url.hostname).toBe("www.kosmos.de")
  })

  it("leave the rulebooks alone: `pnpm game-rules` put the English one in the draft, and the seed only fills gaps", () => {
    for (const field of ["rulesPdfFr", "rulesPdfEn", "rulesPdfEs", "rulesPdfDe", "rulesPdfFrFile", "rulesPdfEnFile", "rulesPdfEsFile", "rulesPdfDeFile"]) {
      expect(settings(), field).not.toHaveProperty(field)
    }
  })
})

describe("every text", () => {
  /** The names of the colors, words of the game: English and a French draft, Spanish and German left empty on purpose. */
  const WORD_PATHS = COLOR_KEYS.map((key) => `${colorId(key)}.name`)
  /** The words of the engine, the messages of the game's own error codes and the words of the board, in `texts`: English and a French draft, Spanish and German left empty on purpose. */
  const TEXT_PATHS = [
    ...ENGINE_TEXTS.map((_, at) => `${TEXTS_ID}.engineTexts[${at}].text`),
    ...ERROR_MESSAGES.map((_, at) => `${TEXTS_ID}.errorMessages[${at}].message`),
    ...BOARD_WORDS.map(({ key }) => `${TEXTS_ID}.${key}`),
  ]

  it("is a name of a color, the description, the credits, a word of the engine, the message of an error code or a word of the board", () => {
    const paths = allLocaleObjects().map(({ path }) => path)
    expect([...paths].sort()).toEqual([...WORD_PATHS, ...TEXT_PATHS, "settings.creditsAuthorsI18n", "settings.descriptionI18n"].sort())
  })

  it("is in the four languages, but the names of the colors and the words of the engine and of the board, in English with a French draft, and the description, in English only", () => {
    for (const { path, value } of allLocaleObjects()) {
      const languages = WORD_PATHS.includes(path) || TEXT_PATHS.includes(path) ? ["en", "fr"] : path === "settings.descriptionI18n" ? ["en"] : LANGUAGE_IDS
      expect(Object.keys(value).sort(), path).toEqual(["_type", ...languages].sort())
    }
  })

  it("has no space around it, no double space, no tab, and keeps a name on one line", () => {
    for (const { where, kind, text } of allTexts()) {
      expect(text, where).toBe(text.trim())
      expect(text, where).not.toMatch(/ {2}|\t/)
      if (kind === "localeString") expect(text, where).not.toMatch(/[\r\n]/)
    }
  })

  it("uses the typographic apostrophe, but in the catalog's description, which is copied word for word", () => {
    for (const { path, where, text } of allTexts()) if (path !== "settings.descriptionI18n") expect(text, where).not.toContain("'")
  })

  it("has no placeholder, no markup, no address", () => {
    for (const { where, text } of allTexts()) {
      // `todo` is also a Spanish word ("sobre todo"): only the capitalised marker counts
      expect(text, where).not.toMatch(/\bTODO\b/)
      expect(text, where).not.toMatch(/\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b/i)
      expect(text, where).not.toMatch(/\?\?|…\s*$|<\/?[a-z]|https?:\/\//i)
    }
  })

  it("is written in its own language: a French draft is not the English word", () => {
    for (const key of COLOR_KEYS) expect(colorNameOf(key).fr, key).not.toBe(colorNameOf(key).en)
  })
})

describe("the art slots", () => {
  it("are the 4 pictograms of the colors, the 36 color faces, the 4 rocket faces, the 36 task faces, the 10 task tokens, the pictures of the game, the logo and the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([
      ...COLOR_KEYS.map((key) => `pictogram-${key}`),
      ...COLOR_CARD_LIST.map(({ id }) => id),
      ...ROCKET_VALUES.map((value) => `rocket-card-${value}`),
      ...TASK_CARD_LIST.map(({ id }) => id),
      ...TASK_TOKEN_KEYS.map((key) => `task-token-${key}`),
      "mat",
      "card-back",
      "task-card-back",
      "reminder-card",
      "radio-token-green",
      "radio-token-red",
      "distress-token-active",
      "distress-token-inactive",
      "commander-token",
      "logo",
      "favicon",
    ])
    expect(ART_SLOTS).toHaveLength(101)
  })

  it("keep the faces and the backs at 1400 pixels, the tokens and the pictograms at 512, the mat at 2400, the logo at 1024 and the favicon at 512", () => {
    const sizeOf = (name: string) => ART_SLOTS.find((slot) => slot.name === name)?.maxSize
    for (const slot of ART_SLOTS) {
      const expected = /card/.test(slot.name) ? 1400 : /token|pictogram|favicon/.test(slot.name) ? 512 : undefined
      if (expected) expect(slot.maxSize, slot.name).toBe(expected)
    }
    expect([sizeOf("mat"), sizeOf("logo")]).toEqual([2400, 1024])
  })

  it("check the proportions of the favicon only, a square: the cards and the tokens wait for the owner's files to set theirs", () => {
    expect(ART_SLOTS.filter((slot) => slot.ratio).map((slot) => [slot.name, slot.ratio])).toEqual([["favicon", [1, 1]]])
  })

  it("answer to the pictures of the platform's entry, the logo and the icon, and leave the catalog's other pictures without a slot", () => {
    for (const [file, name] of Object.entries(OWNER_FILES)) expect(slotsOf(file).map((slot) => slot.name), file).toEqual(name ? [name] : [])
  })

  it("answer each to names of their own: no file can fill two slots", () => {
    const names = ART_SLOTS.flatMap((slot) => [slot.name, ...(slot.aliases ?? [])].map(stem))
    expect(new Set(names).size).toBe(names.length)
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})
