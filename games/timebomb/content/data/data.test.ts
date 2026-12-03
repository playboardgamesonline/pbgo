import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { FACES_PER_TEAM, TEAM_KEYS, WIRE_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildSeedDocs } from "./index.ts"
import { ROLE_CARD_LIST, buildRoleCards, roleCardId } from "./role-cards.ts"
import { buildSettings, DESCRIPTIONS, TITLE } from "./settings.ts"
import { buildTeams, teamId } from "./teams.ts"
import { seedDocs } from "./test-fixtures.ts"
import { buildTexts, VICTORY_PHRASES } from "./texts.ts"
import { WIRE_CARD_LIST, buildWireCards, wireCardId } from "./wire-cards.ts"

const ofType = (type: string) => seedDocs().filter((doc) => doc._type === type)

/** The art slots a file name fills, by the rule of the art step: case does not matter, and spaces and underscores count as hyphens. */
const slotsOf = (file: string) => {
  const name = file.toLowerCase().replace(/[\s_]+/g, "-")
  return ART_SLOTS.filter((slot) => slot.name === name || slot.aliases?.includes(name))
}

describe("the seed", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
    expect(DATASET).toBe("production")
  })

  it("writes the two teams, the eight role cards, the three wire cards, the game, the settings and the words of the board, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(2 + 8 + 3 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    expect(docs.map((doc) => doc._type).sort()).toEqual([...Array(2).fill("team"), ...Array(8).fill("roleCard"), ...Array(3).fill("wireCard"), "game", "settings", "texts"].sort())
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    const safe = first.find((doc) => doc._id === wireCardId("safe")) as unknown as { quantity: number }
    safe.quantity = 99
    expect(buildSeedDocs().find((doc) => doc._id === wireCardId("safe"))).not.toBe(safe)
    expect((buildSeedDocs().find((doc) => doc._id === wireCardId("safe")) as unknown as { quantity: number }).quantity).toBe(31)
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.")).toBe(false)
  })
})

describe("the teams", () => {
  const teams = ofType("team")

  it("are the two of the box, the Sherlock team first as the rulebook lists them, each under the id of its key", () => {
    expect(teams.map((team) => team.key)).toEqual([...TEAM_KEYS])
    expect(teams.map((team) => team._id)).toEqual(["team-sherlock", "team-moriarty"])
    expect(teamId("moriarty")).toBe("team-moriarty")
    expect(buildTeams()).toHaveLength(2)
  })

  it("are named as the rulebook names them in French and as the rules spec words them in English", () => {
    expect(teams.map((team) => team.name.fr)).toEqual(["Équipe Sherlock", "Équipe Moriarty"])
    expect(teams.map((team) => team.name.en)).toEqual(["Sherlock team", "Moriarty team"])
  })

  it("hold their key and their name, nothing else", () => {
    for (const team of teams) expect(Object.keys(team).sort(), String(team._id)).toEqual(["_id", "_type", "key", "name"])
  })
})

describe("the role cards", () => {
  const roleCards = ofType("roleCard")

  it("are the eight of the box: five faces of the Sherlock team and three of the Moriarty team, one card each, the Sherlock team first", () => {
    expect(FACES_PER_TEAM).toEqual({ sherlock: 5, moriarty: 3 })
    expect(roleCards.map((card) => `${card.team} ${card.face}`)).toEqual(["sherlock 1", "sherlock 2", "sherlock 3", "sherlock 4", "sherlock 5", "moriarty 1", "moriarty 2", "moriarty 3"])
    expect(roleCards.map((card) => card._id)).toEqual(ROLE_CARD_LIST.map((card) => card.id))
    expect(roleCardId("sherlock", 1)).toBe("role-card-sherlock-1")
    expect(buildRoleCards()).toHaveLength(8)
  })

  it("hold their team and their face, nothing else: no name, which the team carries, no quantity, one card per face, and no effect or rule", () => {
    for (const card of roleCards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "face", "team"])
  })
})

describe("the wire cards", () => {
  const wireCards = ofType("wireCard")
  const quantityOf = (key: string) => wireCards.find((card) => card.key === key)?.quantity as number

  it("are the three kinds of the box, in the order of the rulebook, each under the id of its key", () => {
    expect(WIRE_CARD_LIST.map((card) => card.key)).toEqual([...WIRE_KEYS])
    expect(wireCards.map((card) => card._id)).toEqual(["wire-card-safe", "wire-card-defusing", "wire-card-bomb"])
    expect(buildWireCards()).toHaveLength(3)
  })

  it("make the 40 wire cards of the box: 31 safe wires, 8 defusing wires and 1 bomb", () => {
    expect(Object.fromEntries(wireCards.map((card) => [card.key, card.quantity]))).toEqual({ safe: 31, defusing: 8, bomb: 1 })
    expect(wireCards.reduce((sum, card) => sum + (card.quantity as number), 0)).toBe(40)
  })

  it("are all dealt at eight players, the largest table: as many defusing wires as players, one bomb, and five cards a player (rules spec, Setup)", () => {
    const players = 8
    expect(quantityOf("defusing")).toBe(players)
    expect(quantityOf("bomb")).toBe(1)
    expect(quantityOf("safe") + quantityOf("defusing") + quantityOf("bomb")).toBe(5 * players)
  })

  it("are named as the rulebook names them in French and as the rules spec words them in English", () => {
    expect(wireCards.map((card) => card.name.fr)).toEqual(["Câble Sécurisé", "Câble de Désamorçage", "Bombe"])
    expect(wireCards.map((card) => card.name.en)).toEqual(["Safe wire", "Defusing wire", "Bomb"])
  })

  it("hold their key, their name and their copies, nothing else: no effect and no rule", () => {
    for (const card of wireCards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "key", "name", "quantity"])
  })
})

describe("the names", () => {
  const named = () => [...ofType("team"), ...ofType("wireCard")]
  const names = () => named().flatMap((doc: Doc) => (["en", "fr"] as const).map((language) => ({ where: `${doc._id}.name.${language}`, text: doc.name[language] as string })))

  it("are written in English and in French, and leave Spanish and German empty: nothing is translated that has no source, and the Studio shows the gap", () => {
    expect(named()).toHaveLength(5)
    for (const doc of named()) expect(Object.keys(doc.name).sort(), String(doc._id)).toEqual(["_type", "en", "fr"])
    for (const doc of named()) expect(doc.name._type, String(doc._id)).toBe("localeString")
  })

  it("follow the typography of the other seeds: trimmed, one line, one space at a time, no straight apostrophe, no marker", () => {
    for (const { where, text } of names()) {
      expect(typeof text, where).toBe("string")
      expect(text, where).toBe(text.trim())
      expect(text.length, where).toBeGreaterThan(0)
      expect(text, where).not.toMatch(/ {2}|\t|[\r\n]|[  ]/)
      expect(text, where).not.toContain("'")
      expect(text, where).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|[{}<>]/i)
    }
  })

  it("are written in their own language: no name is the same in English and in French", () => {
    for (const doc of named()) expect(doc.name.fr, String(doc._id)).not.toBe(doc.name.en)
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the title and the description of the catalog, the credits and the publisher, and nothing else", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl", "title"])
  })

  it("name the author and the publisher of the booklet, with the publisher's link of the catalog, and no illustrator, which `settings` has no field for", () => {
    expect(settings().creditsAuthors).toBe("Yusuke Sato")
    expect(settings().creditsAuthorsI18n).toEqual({ _type: "localeString", fr: "Yusuke Sato", en: "Yusuke Sato", es: "Yusuke Sato", de: "Yusuke Sato" })
    expect(settings().publisher).toBe("IELLO")
    expect(settings().publisherUrl).toBe("https://iello.fr/")
  })

  it("are titled with the name of the game in the platform's catalog, TimeBomb", () => {
    expect(TITLE).toBe("TimeBomb")
    expect(settings().title).toBe(TITLE)
  })

  it("describe the game in every language, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    const description = settings().descriptionI18n as Record<string, string>
    expect(description._type).toBe("localeText")
    expect(Object.keys(description).sort()).toEqual(["_type", ...LANGUAGE_IDS].sort())
    for (const language of LANGUAGE_IDS) {
      const text = description[language]!
      expect(text, language).toBe(DESCRIPTIONS[language])
      expect(text.length, language).toBeGreaterThanOrEqual(80)
      expect(text.length, language).toBeLessThanOrEqual(400)
      expect(text, language).toBe(text.trim())
      expect(text, language).not.toMatch(/ {2}|\t|[\r\n]/)
    }
    // The localized description is read first and holds every language, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("write the description in each language's own words: no two languages share it", () => {
    expect(new Set(LANGUAGE_IDS.map((language) => DESCRIPTIONS[language])).size).toBe(LANGUAGE_IDS.length)
  })
})

describe("the victory phrases", () => {
  const phrases = () => (buildTexts() as Doc).victoryPhrases as { _type: string } & Record<string, string[]>
  const every = (check: (phrase: string, where: string) => void) => {
    for (const language of ["fr", "en"] as const) for (const phrase of VICTORY_PHRASES[language]) check(phrase, `${language}: ${phrase}`)
  }
  /** What core's announcement of the end shows of a phrase: what comes before `{pseudo}`, the separators at its end dropped (`winnerAnnouncement`) */
  const announced = (phrase: string) => phrase.split("{pseudo}")[0]!.replace(/[\s:,–-]+$/, "").trim()

  it("are a localeStringList in English and in French, Spanish and German left empty like the other words: the English is shown", () => {
    expect(phrases()._type).toBe("localeStringList")
    expect(Object.keys(phrases()).sort()).toEqual(["_type", "en", "fr"])
    expect(phrases().en).toEqual(VICTORY_PHRASES.en)
    expect(phrases().fr).toEqual(VICTORY_PHRASES.fr)
  })

  it("are three in each language, a French phrase for each English one", () => {
    expect(VICTORY_PHRASES.en).toHaveLength(3)
    expect(VICTORY_PHRASES.fr).toHaveLength(3)
  })

  it("end with the winners and say something before them, since the announcement shows only what comes before `{pseudo}`", () => {
    every((phrase, where) => {
      expect(phrase.match(/\{pseudo\}/g), where).toHaveLength(1)
      expect(phrase.endsWith("{pseudo}"), where).toBe(true)
      expect(announced(phrase).length, where).toBeGreaterThan(20)
    })
  })

  it("never name points, which the game does not count, and hold no other braces", () => {
    every((phrase, where) => {
      expect(phrase, where).not.toContain("{points}")
      expect(phrase.replace("{pseudo}", ""), where).not.toMatch(/[{}]/)
    })
  })

  it("name no team, since a phrase is picked whichever team won", () => {
    every((phrase, where) => expect(phrase, where).not.toMatch(/sherlock|moriarty|équipe|team/i))
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, no space that does not break, no marker", () => {
    every((phrase, where) => {
      expect(phrase, where).toBe(phrase.trim())
      expect(phrase, where).not.toMatch(/ {2}|\t|[\r\n]|[  ]/)
      expect(phrase, where).not.toContain("'")
      expect(phrase, where).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\//i)
      expect(phrase.length, where).toBeLessThanOrEqual(90)
    })
    for (const [index, phrase] of VICTORY_PHRASES.fr.entries()) expect(phrase).not.toBe(VICTORY_PHRASES.en[index])
  })
})

describe("the art slots", () => {
  it("are the eight role faces, the three wire faces, the two backs, the wire cutters token, the mat and the logo", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([
      ...ROLE_CARD_LIST.map(({ team, face }) => `${team}-${face}`),
      ...WIRE_KEYS.map((key) => `wire-${key}`),
      "role-card-back",
      "wire-card-back",
      "wire-cutters",
      "mat",
      "logo",
    ])
    expect(ART_SLOTS).toHaveLength(16)
  })

  it("give the faces and the backs the proportions of the owner's cards, 330 by 600", () => {
    const cards = ART_SLOTS.filter((slot) => !["wire-cutters", "mat", "logo"].includes(slot.name))
    expect(cards).toHaveLength(13)
    for (const slot of cards) expect(slot.ratio, slot.name).toEqual([330, 600])
  })

  it("answer to the names of the owner's files, as they are", () => {
    const files = [
      ...[1, 2, 3, 4, 5].map((face) => `CARD_SHERLOCK_${face}.png`),
      ...[1, 2, 3].map((face) => `CARD_MORIARTY_${face}.png`),
      "CARD_ROLE_BACK.png",
      "CARD_WIRE_DEFUSE.png",
      "CARD_BOMB.png",
      "TOKEN_PLIERS.png",
      "LOGO_TIME_BOMB.png",
    ].map((file) => file.replace(/\.png$/, ""))
    expect(files).toHaveLength(13)
    for (const file of files) expect(slotsOf(file), file).toHaveLength(1)
    expect(slotsOf("CARD_WIRE_DEFUSE")[0]?.name).toBe("wire-defusing")
    expect(slotsOf("TOKEN_PLIERS")[0]?.name).toBe("wire-cutters")
  })

  it("leave to the art step the two wire pictures the rulebook names the other way round, and the round-counter tokens, which the rules spec leaves out", () => {
    for (const file of ["CARD_WIRE_BACK", "CARD_WIRE_SAFE", "TOKEN_ROUND_1", "TOKEN_ROUND_2", "TOKEN_ROUND_3"]) expect(slotsOf(file), file).toEqual([])
    expect(slotsOf("wire-card-back")[0]?.docId).toBe("game")
    expect(slotsOf("wire-safe")[0]?.docId).toBe(wireCardId("safe"))
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})
