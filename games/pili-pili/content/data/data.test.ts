import { readFileSync } from "node:fs"
import { join } from "node:path"
import { LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import { describe, expect, it } from "vitest"
import { MISSION_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { MISSION_CARDS, missionEffectOf, missionNameOf } from "./missions.ts"
import { AUTHORS, DESCRIPTIONS } from "./settings.ts"
import { seedDocs } from "./test-fixtures.ts"
import { VICTORY_PHRASES } from "./texts.ts"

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

describe("the Pili Pili content", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
  })

  it("gives every document an id of its own, and the singletons the name of their type", () => {
    const ids = seedDocs().map((doc) => doc._id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const type of ["game", "settings", "texts"]) expect(ids).toContain(type)
    for (const id of ids) expect(id.startsWith("drafts."), id).toBe(false)
  })

  it("seeds no rules document and no sounds: the rules are the publisher's PDF", () => {
    expect(seedDocs().filter((doc) => ["rules", "audio", "interface"].includes(doc._type))).toEqual([])
  })
})

describe("every text the seed writes", () => {
  it("is in the four languages", () => {
    for (const { path, value } of allLocaleObjects()) expect(Object.keys(value).sort(), path).toEqual(["_type", ...LANGUAGE_IDS].sort())
  })

  it("is trimmed, with no double space, no tab, no straight apostrophe, no space that does not break, no placeholder or markup", () => {
    for (const { path, value } of allLocaleObjects()) {
      for (const language of LANGUAGE_IDS) {
        const text = value[language] ?? ""
        const where = `${path}.${language}`
        expect(text, where).toBe(text.trim())
        expect(text, where).not.toMatch(/ {2}|\t|[\r\n]|[\u00a0\u202f]/)
        expect(text, where).not.toContain("'")
        expect(text, where).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|xxx)\b|\?\?|<\/?[a-z]|https?:\/\//i)
        expect(text.length, where).toBeLessThanOrEqual(4000)
      }
    }
  })
})

describe("the Mission cards", () => {
  it("are named once per kind: two cards that do the same have the same name", () => {
    for (const key of MISSION_KEYS) {
      for (const other of MISSION_KEYS) {
        const [a, b] = [MISSION_CARDS[key], MISSION_CARDS[other]]
        if (JSON.stringify(a) === JSON.stringify(b)) expect(missionNameOf(a), `${key} / ${other}`).toEqual(missionNameOf(b))
      }
    }
  })

  it("say in their effect the numbers printed on the card: the bet forbidden, the hot numbers", () => {
    for (const key of MISSION_KEYS) {
      const card = MISSION_CARDS[key]
      const effect = missionEffectOf(card)
      for (const language of LANGUAGE_IDS) {
        if (card.kind === "no-bet") expect(effect[language], `${key} (${language})`).toContain(String(card.forbidden))
        if (card.kind === "hot") for (const number of [card.from, card.to]) expect(effect[language], `${key} (${language})`).toContain(String(number))
      }
    }
  })

  it("tell the two directions of the arrows apart: clockwise to the left, counter-clockwise to the right", () => {
    expect(missionEffectOf(MISSION_CARDS["pass-1-cw-3"]).en).toContain("on their left")
    expect(missionEffectOf(MISSION_CARDS["pass-2-ccw-4"]).en).toContain("on their right")
    expect(missionEffectOf(MISSION_CARDS["pass-hand-ccw-3"]).fr).toContain("à sa droite")
  })

  it("have a face each, and a slot for each back, for the Pili and for the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name).filter((name) => name.startsWith("mission-"))).toHaveLength(MISSION_KEYS.length + 1)
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual(expect.arrayContaining(["card-back", "mission-back", "pili", "favicon", "card-joker"]))
  })
})

describe("the settings", () => {
  it("describe the game in every language, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    for (const language of LANGUAGE_IDS) {
      expect(DESCRIPTIONS[language].length, language).toBeGreaterThanOrEqual(80)
      expect(DESCRIPTIONS[language].length, language).toBeLessThanOrEqual(400)
    }
  })

  it("credit the designers as the booklet signs it (p. 20)", () => {
    expect(AUTHORS).toBe("Ben, Martin & JB")
  })
})

describe("the victory phrase", () => {
  it("is one sentence in each language that ends with the winner and holds no other placeholder", () => {
    for (const language of LANGUAGE_IDS) {
      expect(VICTORY_PHRASES[language], language).toHaveLength(1)
      for (const phrase of VICTORY_PHRASES[language]) {
        expect(phrase.endsWith("{pseudo}"), phrase).toBe(true)
        expect([...phrase.matchAll(/\{(\w+)\}/g)].map((match) => match[1]), phrase).toEqual(["pseudo"])
      }
    }
  })
})
