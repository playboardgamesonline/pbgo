import { describe, expect, it } from "vitest"
import { buildCatalog, entryIn } from "./catalog"
import {
  AGE_LIMITS,
  ANY_AGE,
  ANY_COMPLEXITY,
  COMPLEXITY_LEVELS,
  DEFAULT_FILTER,
  DEFAULT_SORT,
  DURATION_LIMITS,
  FIRST_PLAYERS,
  MANY_PLAYERS,
  NO_FILTER,
  PLAYER_COUNTS,
  SORTS,
  agePick,
  canStep,
  categoriesOf,
  complexityLevel,
  complexityPick,
  countFilters,
  filterFromParams,
  filterGames,
  filterToParams,
  indexEntry,
  isNewGame,
  isFiltered,
  normalize,
  optionOf,
  sortFromParams,
  sortGames,
  sortToParams,
  searchAsCategory,
  stepOption,
  suggestGames,
  words,
  type GameFilter,
} from "./filter"
import { catalogGame, registryGame } from "./testing"

// A catalog in the shape of the real one: the live games in registry order, each with its game of the Studio or, with none, the line the
// registry makes of it, then the games to come by name. Players, durations, complexities, ages and categories cover what the real games have:
// a fixed count, a range, "N or more", a game that does not say, a game with several categories, a game with none, a weight on each side of
// a rounding (2.49 and 2.5).
const catalog = buildCatalog(
  [
    // No game in the Studio: the registry's line, its name and its figures (a duration only when the registry gives one figure, not a range)
    registryGame("courtisans", { name: "Courtisans", live: true, players: { min: 2, max: 5 }, duration: { min: 30, max: 30 } }),
    // A game of the Studio, which wins over the registry, whose Skyjo takes 15 to 45 minutes
    registryGame("skyjo", { name: "Skyjo", live: true, players: { min: 2, max: 8 }, duration: { min: 15, max: 45 } }),
    registryGame("tichu", { name: "Tichu", live: true }),
  ],
  [
    catalogGame("skyjo", { name: "Skyjo", players: { min: 2, max: 8 }, duration: 45, complexity: 1.13, age: 8, categories: ["Cards"], creators: [{ name: "Nadia Okafor", roles: ["designer"] }] }),
    catalogGame("zen", { name: "Zen" }),
    catalogGame("6-nimmt", { name: "6 nimmt!", players: { min: 2, max: 10 }, duration: 45, complexity: 1.15, age: 10, categories: ["Cards", "Party"] }),
    catalogGame("flip-7", {
      name: "Flip 7",
      players: { min: 3, max: null },
      duration: 20,
      complexity: 1.06,
      age: 8,
      categories: ["Cards"],
      creators: [{ name: "Eric Olsen", roles: ["designer"] }],
      publishers: [{ name: "The Op Games", url: null }],
    }),
    catalogGame("hanabi", { name: "Hanabi", players: { min: 2, max: 5 }, duration: 25, complexity: 1.74, age: 8, categories: ["Co-op", "Cards"], creators: [{ name: "Antoine Bauza", roles: ["designer"] }] }),
    catalogGame("mystery-night", {
      name: "Mystery Night",
      players: { min: 4, max: 7 },
      duration: 30,
      complexity: 2.49,
      age: 12,
      categories: ["Bluffing", "Party"],
      creators: [{ name: "Hervé Marly", roles: ["designer"] }, { name: "Régis Torres", roles: ["artist"] }],
      publishers: [{ name: "Spiral Éditions", url: "https://example.com" }],
    }),
    catalogGame("millers-hollow", {
      name: "Werewolves of Miller's Hollow",
      players: { min: 8, max: null },
      duration: 30,
      complexity: 2.5,
      age: 10,
      categories: ["Bluffing", "Party"],
    }),
    catalogGame("solo-quest", { name: "Solo Quest", players: { min: 1, max: 1 }, duration: 15, complexity: 4.6, age: 6, categories: ["Co-op"] }),
    catalogGame("time-bomb", {
      name: "Time Bomb",
      players: { min: 4, max: 8 },
      categories: ["Bluffing"],
      descriptions: { en: "A game of bluffing and secret roles" },
    }),
  ],
)
const games = catalog.map(indexEntry)

/** The categories the fixture offers. */
const OFFERED = categoriesOf(games)

const slugs = (list: readonly { slug: string }[]) => list.map((game) => game.slug)
const kept = (filter: Partial<GameFilter>) => slugs(filterGames(games, { ...NO_FILTER, ...filter }))

describe("normalize", () => {
  it("lower-cases and drops the marks of accented letters", () => {
    expect(normalize("Hervé RÉGIS Spiral Éditions")).toBe("herve regis spiral editions")
  })

  it("reads an accent the same composed or apart", () => {
    expect(normalize("é")).toBe("e")
    expect(normalize("é")).toBe("e")
  })

  it("spells out the letters that have no mark to drop", () => {
    expect(normalize("Œuvre Æsir Straße Øye Łódź")).toBe("oeuvre aesir strasse oye lodz")
  })

  it("drops the apostrophes, straight or curly", () => {
    expect(normalize("Miller's Hollow, Miller’s Hollow")).toBe("millers hollow, millers hollow")
  })

  it("leaves digits and punctuation alone", () => {
    expect(normalize("6 nimmt!")).toBe("6 nimmt!")
  })
})

describe("words", () => {
  it("splits on anything that is not a letter or a digit, and normalises", () => {
    expect(words("  Hervé   Marly ")).toEqual(["herve", "marly"])
    expect(words("flip-7")).toEqual(["flip", "7"])
    expect(words("6 nimmt!")).toEqual(["6", "nimmt"])
  })

  it("keeps an apostrophe out of the way: one word, not two", () => {
    expect(words("Miller's")).toEqual(["millers"])
  })

  it("is empty for a query of blanks or punctuation", () => {
    expect(words("")).toEqual([])
    expect(words("   ")).toEqual([])
    expect(words("!? - ,")).toEqual([])
  })
})

describe("the options", () => {
  it("offers 1 to 7 players, then 8 or more as the last", () => {
    expect(PLAYER_COUNTS).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(PLAYER_COUNTS.at(-1)).toBe(MANY_PLAYERS)
  })

  it("offers up to 5, 10, 15 and so on to 55 minutes, five at a time, the twelfth step of the slider (1h+) being no limit", () => {
    expect(DURATION_LIMITS).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
  })

  it("offers the five levels of the weight BoardGameGeek gives a game", () => {
    expect(COMPLEXITY_LEVELS).toEqual([1, 2, 3, 4, 5])
  })

  it("offers the ages of 6, 8, 10, 12, 14 and 18 years", () => {
    expect(AGE_LIMITS).toEqual([6, 8, 10, 12, 14, 18])
  })

  it("starts on nothing, so that every game is listed: no number of players, no limit on the duration, no limit on the complexity or the age", () => {
    expect(DEFAULT_FILTER).toEqual({ query: "", categories: [], players: null, duration: null, complexity: null, age: null })
    expect(DEFAULT_FILTER).toEqual(NO_FILTER)
  })

  it("picks a table of four on the first press of the stepper, one of the counts it offers", () => {
    expect(FIRST_PLAYERS).toBe(4)
    expect(PLAYER_COUNTS).toContain(FIRST_PLAYERS)
  })

  it("ends the scale of the complexity and the ages on the step that is no limit", () => {
    expect(ANY_COMPLEXITY).toBe(5)
    expect(COMPLEXITY_LEVELS.at(-1)).toBe(ANY_COMPLEXITY)
    expect(ANY_AGE).toBe(18)
    expect(AGE_LIMITS.at(-1)).toBe(ANY_AGE)
  })

  it("takes the last bar and the last age for no pick, and the others for what they are", () => {
    expect(COMPLEXITY_LEVELS.map(complexityPick)).toEqual([1, 2, 3, 4, null])
    expect(AGE_LIMITS.map(agePick)).toEqual([6, 8, 10, 12, 14, null])
  })

  it("finds the option that a text spells exactly, else none", () => {
    expect(optionOf(PLAYER_COUNTS, "4")).toBe(4)
    expect(optionOf(COMPLEXITY_LEVELS, "3")).toBe(3)
    expect(optionOf(AGE_LIMITS, "12")).toBe(12)
    for (const bad of [null, "", "any", "04", "4.0", "9", " 4"]) expect(optionOf(PLAYER_COUNTS, bad)).toBeNull()
    expect(optionOf(["soon"], "SOON")).toBeNull()
  })
})

describe("stepping along the options", () => {
  it("picks what the stepper offers on the first press, whichever way it goes", () => {
    expect(stepOption(PLAYER_COUNTS, null, 1, FIRST_PLAYERS)).toBe(4)
    expect(stepOption(PLAYER_COUNTS, null, -1, FIRST_PLAYERS)).toBe(4)
  })

  it("then moves one place at a time, stays on the last option, and goes back to nothing down from the first", () => {
    expect(stepOption(PLAYER_COUNTS, 3, 1, 3)).toBe(4)
    expect(stepOption(PLAYER_COUNTS, 3, -1, 3)).toBe(2)
    expect(stepOption(PLAYER_COUNTS, 1, -1, 3)).toBeNull()
    expect(stepOption(PLAYER_COUNTS, MANY_PLAYERS, 1, 3)).toBe(MANY_PLAYERS)
    expect(stepOption(AGE_LIMITS, 10, 1, 8)).toBe(12)
    expect(stepOption(AGE_LIMITS, 8, -1, 8)).toBe(6)
    expect(stepOption(AGE_LIMITS, 6, -1, 8)).toBeNull()
  })

  it("reads a pick that is not an option as no pick", () => {
    expect(stepOption(PLAYER_COUNTS, 99, 1, 3)).toBe(3)
    expect(canStep(PLAYER_COUNTS, 99, -1)).toBe(true)
  })

  it("can step while nothing is picked, down from any option, and up until the last", () => {
    expect(canStep(PLAYER_COUNTS, null, -1)).toBe(true)
    expect(canStep(PLAYER_COUNTS, null, 1)).toBe(true)
    expect(canStep(PLAYER_COUNTS, 1, -1)).toBe(true)
    expect(canStep(PLAYER_COUNTS, 1, 1)).toBe(true)
    expect(canStep(PLAYER_COUNTS, MANY_PLAYERS, 1)).toBe(false)
    expect(canStep(PLAYER_COUNTS, MANY_PLAYERS, -1)).toBe(true)
  })

  it("walks every option up and down, never off the last, and back to nothing at the first", () => {
    for (const options of [PLAYER_COUNTS, AGE_LIMITS]) {
      let current: number | null = stepOption(options, null, 1, options[0])
      expect(current).toBe(options[0])
      for (const expected of options.slice(1)) {
        expect(canStep(options, current, 1)).toBe(true)
        current = stepOption(options, current, 1, options[0])
        expect(current).toBe(expected)
      }
      expect(canStep(options, current, 1)).toBe(false)
      expect(stepOption(options, current, 1, options[0])).toBe(current)
      for (const expected of [...options].reverse().slice(1)) {
        expect(canStep(options, current, -1)).toBe(true)
        current = stepOption(options, current, -1, options[0])
        expect(current).toBe(expected)
      }
      expect(canStep(options, current, -1)).toBe(true)
      expect(stepOption(options, current, -1, options[0])).toBeNull()
    }
  })
})

describe("complexityLevel", () => {
  it("rounds a weight to the nearest level", () => {
    expect(complexityLevel(1)).toBe(1)
    expect(complexityLevel(1.49)).toBe(1)
    expect(complexityLevel(1.5)).toBe(2)
    expect(complexityLevel(2.35)).toBe(2)
    expect(complexityLevel(2.5)).toBe(3)
    expect(complexityLevel(4.49)).toBe(4)
    expect(complexityLevel(5)).toBe(5)
  })

  it("keeps a weight that is off the scale on it", () => {
    expect(complexityLevel(0.4)).toBe(1)
    expect(complexityLevel(5.4)).toBe(5)
  })
})

describe("indexEntry", () => {
  const entry = (slug: string) => {
    const found = catalog.find((candidate) => candidate.slug === slug)
    if (!found) throw new Error(`no ${slug} in the fixture`)
    return found
  }

  it("indexes a live game with no game in the Studio by its name, with the players and the duration of the registry", () => {
    expect(indexEntry(entry("courtisans"))).toEqual({
      slug: "courtisans",
      name: "Courtisans",
      live: true,
      addedAt: null,
      order: null,
      text: "courtisans",
      players: { min: 2, max: 5 },
      duration: 30,
      complexity: null,
      age: null,
      categories: [],
    })
  })

  it("indexes a live game with a game in the Studio like any other game: by what the game says", () => {
    expect(indexEntry(entry("skyjo"))).toEqual({
      slug: "skyjo",
      name: "Skyjo",
      live: true,
      addedAt: null,
      order: null,
      text: "skyjo nadia okafor",
      players: { min: 2, max: 8 },
      duration: 45,
      complexity: 1.13,
      age: 8,
      categories: ["Cards"],
    })
  })

  it("leaves unknown what a game does not say", () => {
    expect(indexEntry(entry("tichu"))).toEqual({
      slug: "tichu",
      name: "Tichu",
      live: true,
      addedAt: null,
      order: null,
      text: "tichu",
      players: null,
      duration: null,
      complexity: null,
      age: null,
      categories: [],
    })
    expect(indexEntry(entry("zen"))).toEqual({
      slug: "zen",
      name: "Zen",
      live: false,
      addedAt: null,
      order: null,
      text: "zen",
      players: null,
      duration: null,
      complexity: null,
      age: null,
      categories: [],
    })
  })

  it("leaves the duration of a live game with no game in the Studio unknown when the registry gives a range", () => {
    const [bridge] = buildCatalog([registryGame("bridge", { name: "Bridge", live: true, duration: { min: 20, max: 40 } })], [])
    if (!bridge) throw new Error("no bridge in the catalog")
    expect(indexEntry(bridge).duration).toBeNull()
  })

  it("indexes a game to come by its name, the people credited on it and its publishers, normalised", () => {
    expect(indexEntry(entry("mystery-night"))).toEqual({
      slug: "mystery-night",
      name: "Mystery Night",
      live: false,
      addedAt: null,
      order: null,
      text: "mystery night herve marly regis torres spiral editions",
      players: { min: 4, max: 7 },
      duration: 30,
      complexity: 2.49,
      age: 12,
      categories: ["Bluffing", "Party"],
    })
  })

  it("does not index the descriptions, nor the categories as text", () => {
    expect(indexEntry(entry("time-bomb")).text).toBe("time bomb")
  })

  it("keeps the open end of a game for N or more", () => {
    expect(indexEntry(entry("flip-7")).players).toEqual({ min: 3, max: null })
  })

  it("keeps the categories in the order of the row", () => {
    expect(indexEntry(entry("hanabi")).categories).toEqual(["Co-op", "Cards"])
  })

  it("indexes the day a game was added, as the Studio gives it, for the sort by date", () => {
    const [added] = buildCatalog([], [catalogGame("amen", { name: "Amen", addedAt: "2026-11-02T09:30:00Z" })])
    if (!added) throw new Error("no amen in the catalog")
    expect(indexEntry(added)).toMatchObject({ name: "Amen", addedAt: "2026-11-02T09:30:00Z" })
  })

  it("indexes the order of the game in the Studio, a live game's too, for the sort by hotness", () => {
    const built = buildCatalog([registryGame("trio", { name: "Trio", live: true })], [catalogGame("trio", { name: "Trio", order: 7 }), catalogGame("amen", { name: "Amen", order: 0 }), catalogGame("zoo", { name: "Zoo" })])
    expect(built.map((candidate) => [candidate.slug, indexEntry(candidate).order])).toEqual([["trio", 7], ["amen", 0], ["zoo", null]])
  })

  it("is lean: nothing but what the filter and the sort read, so that the page can send it to the browser", () => {
    expect(Object.keys(indexEntry(entry("flip-7"))).sort()).toEqual(["addedAt", "age", "categories", "complexity", "duration", "live", "name", "order", "players", "slug", "text"])
  })
})

describe("categoriesOf", () => {
  it("lists every category of the games once, by name", () => {
    expect(OFFERED).toEqual(["Bluffing", "Cards", "Co-op", "Party"])
  })

  it("reads numbers in their order and takes no notice of the case", () => {
    expect(categoriesOf([{ categories: ["10 minutes", "Party"] }, { categories: ["2 minutes", "bluffing"] }])).toEqual([
      "2 minutes",
      "10 minutes",
      "bluffing",
      "Party",
    ])
  })

  it("is empty when no game has a category", () => {
    expect(categoriesOf([{ categories: [] }, { categories: [] }])).toEqual([])
    expect(categoriesOf([])).toEqual([])
  })
})

describe("filterGames", () => {
  it("keeps every game, in the catalog's order, for no filter", () => {
    expect(kept({})).toEqual([
      "courtisans",
      "skyjo",
      "tichu",
      "6-nimmt",
      "flip-7",
      "hanabi",
      "mystery-night",
      "solo-quest",
      "time-bomb",
      "millers-hollow",
      "zen",
    ])
  })

  it("returns the games it was given, with whatever else they carry, in their order", () => {
    const cards = games.map((game) => ({ ...game, props: { href: `/game/${game.slug}` } }))
    const filtered = filterGames(cards, { ...NO_FILTER, players: 6 })
    expect(slugs(filtered)).toEqual(["skyjo", "6-nimmt", "flip-7", "mystery-night", "time-bomb"])
    expect(filtered[0]).toBe(cards[1])
    expect(filtered[0]?.props.href).toBe("/game/skyjo")
  })

  describe("the search", () => {
    it("finds a game by a part of its name, whatever the case", () => {
      expect(kept({ query: "flip" })).toEqual(["flip-7"])
      expect(kept({ query: "FLI" })).toEqual(["flip-7"])
      expect(kept({ query: "night" })).toEqual(["mystery-night"])
    })

    it("finds a live game too", () => {
      expect(kept({ query: "sky" })).toEqual(["skyjo"])
      expect(kept({ query: "courtisans" })).toEqual(["courtisans"])
    })

    it("takes no notice of accents, in the query or in the game", () => {
      expect(kept({ query: "herve" })).toEqual(["mystery-night"])
      expect(kept({ query: "HERVÉ" })).toEqual(["mystery-night"])
      expect(kept({ query: "spiral editions" })).toEqual(["mystery-night"])
    })

    it("takes no notice of an apostrophe", () => {
      expect(kept({ query: "miller's" })).toEqual(["millers-hollow"])
      expect(kept({ query: "millers" })).toEqual(["millers-hollow"])
      expect(kept({ query: "miller’s hollow" })).toEqual(["millers-hollow"])
    })

    it("finds a game by the people credited on it, whatever they did, and its publishers, a live game with a game in the Studio included", () => {
      expect(kept({ query: "olsen" })).toEqual(["flip-7"])
      expect(kept({ query: "torres" })).toEqual(["mystery-night"])
      expect(kept({ query: "op games" })).toEqual(["flip-7"])
      expect(kept({ query: "okafor" })).toEqual(["skyjo"])
    })

    it("takes the words in any order, each one a part of a word", () => {
      expect(kept({ query: "marly herve" })).toEqual(["mystery-night"])
      expect(kept({ query: "myst nig" })).toEqual(["mystery-night"])
    })

    it("asks for every word in the same game", () => {
      expect(kept({ query: "herve olsen" })).toEqual([])
    })

    it("reads punctuation as a separator", () => {
      expect(kept({ query: "flip-7" })).toEqual(["flip-7"])
      expect(kept({ query: "6 nimmt!" })).toEqual(["6-nimmt"])
    })

    it("does not look into the descriptions, nor into the categories", () => {
      expect(kept({ query: "bluffing" })).toEqual([])
      expect(kept({ query: "party" })).toEqual([])
    })

    it("keeps every game for a query of blanks or punctuation", () => {
      expect(kept({ query: "   " })).toHaveLength(games.length)
      expect(kept({ query: "!?" })).toHaveLength(games.length)
    })

    it("keeps none for a word that is in no game", () => {
      expect(kept({ query: "xylophone" })).toEqual([])
    })
  })

  describe("the categories", () => {
    it("keeps the games that have the picked category", () => {
      expect(kept({ categories: ["Cards"] })).toEqual(["skyjo", "6-nimmt", "flip-7", "hanabi"])
      expect(kept({ categories: ["Bluffing"] })).toEqual(["mystery-night", "time-bomb", "millers-hollow"])
    })

    it("keeps the games that have any of the picked categories", () => {
      expect(kept({ categories: ["Co-op", "Party"] })).toEqual(["6-nimmt", "hanabi", "mystery-night", "solo-quest", "millers-hollow"])
    })

    it("does not care in which order the categories were picked", () => {
      expect(kept({ categories: ["Party", "Co-op"] })).toEqual(kept({ categories: ["Co-op", "Party"] }))
    })

    it("takes the names as they are spelled", () => {
      expect(kept({ categories: ["cards"] })).toEqual([])
      expect(kept({ categories: ["Dice"] })).toEqual([])
    })

    it("leaves out a game that has no category as soon as one is picked", () => {
      const fits = kept({ categories: OFFERED })
      for (const slug of ["courtisans", "tichu", "zen"]) expect(fits).not.toContain(slug)
    })

    it("keeps every game when none is picked", () => {
      expect(kept({ categories: [] })).toHaveLength(games.length)
    })
  })

  describe("the number of players", () => {
    const fourOrFive = ["courtisans", "skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "time-bomb"]
    const sixOrSeven = ["skyjo", "6-nimmt", "flip-7", "mystery-night", "time-bomb"]

    it.each<[number, string[]]>([
      [1, ["solo-quest"]],
      [2, ["courtisans", "skyjo", "6-nimmt", "hanabi"]],
      [3, ["courtisans", "skyjo", "6-nimmt", "flip-7", "hanabi"]],
      [4, fourOrFive],
      [5, fourOrFive],
      [6, sixOrSeven],
      [7, sixOrSeven],
    ])("keeps the games that seat %i players", (players, expected) => {
      expect(kept({ players })).toEqual(expected)
    })

    it("reads the last count as that many or more, whatever the lower limit of the game", () => {
      expect(kept({ players: MANY_PLAYERS })).toEqual(["skyjo", "6-nimmt", "flip-7", "time-bomb", "millers-hollow"])
    })

    it("seats any number from its lower limit up for a game that says N or more", () => {
      expect(kept({ players: 2 })).not.toContain("flip-7")
      expect(kept({ players: 3 })).toContain("flip-7")
      expect(kept({ players: 7 })).toContain("flip-7")
    })

    it("leaves out a game that does not say its players, whatever the number: it cannot be said to seat them, and none is asked for until one is picked", () => {
      // Tichu and Zen say nothing of their players
      for (const players of PLAYER_COUNTS) {
        expect(kept({ players })).not.toContain("tichu")
        expect(kept({ players })).not.toContain("zen")
      }
      expect(kept({ players: null })).toEqual(expect.arrayContaining(["tichu", "zen"]))
    })
  })

  describe("the duration", () => {
    it.each<[number, string[]]>([
      [5, []],
      [10, []],
      [15, ["solo-quest"]],
      [20, ["flip-7", "solo-quest"]],
      [25, ["flip-7", "hanabi", "solo-quest"]],
      [30, ["courtisans", "flip-7", "hanabi", "mystery-night", "solo-quest", "millers-hollow"]],
      [45, ["courtisans", "skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "solo-quest", "millers-hollow"]],
    ])("keeps the games that take %i minutes at most", (duration, expected) => {
      expect(kept({ duration })).toEqual(expected)
    })

    it("counts a game by the one figure it gives: a live game by its game in the Studio, not by the range of the registry", () => {
      // The registry has Skyjo at 15 to 45 minutes, its game in the Studio at 45
      expect(kept({ duration: 30 })).not.toContain("skyjo")
      expect(kept({ duration: 45 })).toContain("skyjo")
    })

    it("counts a live game with no game in the Studio by the one figure of the registry", () => {
      expect(kept({ duration: 30 })).toContain("courtisans")
      expect(kept({ duration: 15 })).not.toContain("courtisans")
    })

    it("leaves out a game that does not say its duration, whatever the limit: it cannot be said to fit, and none is asked for until one is picked", () => {
      for (const duration of DURATION_LIMITS) {
        const fits = kept({ duration })
        for (const slug of ["tichu", "time-bomb", "zen"]) expect(fits).not.toContain(slug)
      }
      expect(kept({ duration: null })).toEqual(expect.arrayContaining(["tichu", "time-bomb", "zen"]))
    })
  })

  describe("the complexity", () => {
    it.each<[number, string[]]>([
      [1, ["skyjo", "6-nimmt", "flip-7"]],
      [2, ["skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night"]],
      [3, ["skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "millers-hollow"]],
      [4, ["skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "millers-hollow"]],
      [5, ["skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "solo-quest", "millers-hollow"]],
    ])("keeps the games of level %i or lighter: those whose weight rounds to that or less", (complexity, expected) => {
      expect(kept({ complexity })).toEqual(expected)
    })

    it("puts a game on the level its weight rounds to", () => {
      // Mystery Night weighs 2.49 and Miller's Hollow 2.5
      expect(kept({ complexity: 2 })).toContain("mystery-night")
      expect(kept({ complexity: 2 })).not.toContain("millers-hollow")
    })

    it("leaves out a game that does not say its weight, whatever the level: it cannot be said to fit, and none is asked for until a bar is pressed", () => {
      for (const complexity of COMPLEXITY_LEVELS) {
        const fits = kept({ complexity })
        for (const slug of ["courtisans", "tichu", "time-bomb", "zen"]) expect(fits).not.toContain(slug)
      }
      expect(kept({ complexity: null })).toEqual(expect.arrayContaining(["courtisans", "tichu", "time-bomb", "zen"]))
    })
  })

  describe("the age", () => {
    const upToTwelve = ["skyjo", "6-nimmt", "flip-7", "hanabi", "mystery-night", "solo-quest", "millers-hollow"]

    it.each<[number, string[]]>([
      [6, ["solo-quest"]],
      [8, ["skyjo", "flip-7", "hanabi", "solo-quest"]],
      [10, ["skyjo", "6-nimmt", "flip-7", "hanabi", "solo-quest", "millers-hollow"]],
      [12, upToTwelve],
      [14, upToTwelve],
      [18, upToTwelve],
    ])("keeps the games a player of %i years can play: those whose minimum age is that or less", (age, expected) => {
      expect(kept({ age })).toEqual(expected)
    })

    it("leaves out a game that does not say its minimum age, whatever the age: it cannot be said to fit, and none is asked for until one is picked", () => {
      for (const age of AGE_LIMITS) {
        const fits = kept({ age })
        for (const slug of ["courtisans", "tichu", "time-bomb", "zen"]) expect(fits).not.toContain(slug)
      }
      expect(kept({ age: null })).toEqual(expect.arrayContaining(["courtisans", "tichu", "time-bomb", "zen"]))
    })
  })

  describe("together", () => {
    it("keeps the games that meet every criterion", () => {
      expect(kept({ categories: ["Cards"], age: 8 })).toEqual(["skyjo", "flip-7", "hanabi"])
      expect(kept({ categories: ["Cards"], players: 6 })).toEqual(["skyjo", "6-nimmt", "flip-7"])
      expect(kept({ categories: ["Bluffing"], players: 6 })).toEqual(["mystery-night", "time-bomb"])
      expect(kept({ players: MANY_PLAYERS, duration: 30, age: 10 })).toEqual(["flip-7", "millers-hollow"])
      expect(kept({ categories: ["Cards"], complexity: 1, duration: 30 })).toEqual(["flip-7"])
      expect(kept({ query: "night", duration: 30 })).toEqual(["mystery-night"])
      expect(kept({ query: "night", duration: 15 })).toEqual([])
      expect(kept({ query: "night", categories: ["Bluffing"] })).toEqual(["mystery-night"])
      expect(kept({ query: "night", categories: ["Cards"] })).toEqual([])
    })
  })
})

describe("sortGames", () => {
  // What the sort reads of a game; the order the games come in is the catalog's
  const named = (name: string, addedAt: string | null = null) => ({ name, addedAt, live: false, order: null })
  // What Trending reads: whether the game is live and its order
  const ranked = (name: string, order: number | null, live = false) => ({ name, addedAt: null, live, order })
  const names = (list: readonly { name: string }[]) => list.map((game) => game.name)

  it("offers Trending, A-Z and Newest, in this order, and starts on Trending", () => {
    expect(SORTS).toEqual(["trending", "name", "newest"])
    expect(DEFAULT_SORT).toBe("trending")
  })

  describe("Trending", () => {
    it("is the hotness: the live games first, then the games to come, each group by its order, lowest first, whatever order the games come in", () => {
      const list = [ranked("c", 30), ranked("live-b", 20, true), ranked("a", 10), ranked("live-a", 5, true), ranked("b", 20)]
      expect(names(sortGames(list, "trending"))).toEqual(["live-a", "live-b", "a", "b", "c"])
      expect(names(sortGames([...list].reverse(), "trending"))).toEqual(["live-a", "live-b", "a", "b", "c"])
    })

    it("puts a game with no order after the games that have one, in its group, and the order 0 first: it is an order like any other", () => {
      const list = [ranked("none", null), ranked("late", 900), ranked("zero", 0), ranked("live-none", null, true), ranked("live", 3, true)]
      expect(names(sortGames(list, "trending"))).toEqual(["live", "live-none", "zero", "late", "none"])
    })

    it("keeps the order the games came in for games with the same order", () => {
      const list = [ranked("b", 20), ranked("a", 20), ranked("c", 20), ranked("live-b", 1, true), ranked("live-a", 1, true)]
      expect(names(sortGames(list, "trending"))).toEqual(["live-b", "live-a", "b", "a", "c"])
    })

    it("is the order the catalog gives, which has the same rule: the catalog's entries come back as they came whatever order they are handed in", () => {
      const built = buildCatalog(
        [registryGame("trio", { name: "Trio", live: true }), registryGame("courtisans", { name: "Courtisans", live: true }), registryGame("alone", { name: "Alone", live: true })],
        [
          catalogGame("zen", { name: "Zen", order: 2 }),
          catalogGame("amen", { name: "Amen", order: 9 }),
          catalogGame("trio", { name: "Trio", order: 7 }),
          catalogGame("bang", { name: "Bang", order: 1 }),
          catalogGame("courtisans", { name: "Courtisans", order: 5 }),
          catalogGame("none", { name: "None" }),
          catalogGame("zero", { name: "Zero", order: 0 }),
        ],
      ).map(indexEntry)
      expect(slugs(built)).toEqual(["courtisans", "trio", "alone", "zero", "bang", "zen", "amen", "none"])
      expect(slugs(sortGames([...built].reverse(), "trending"))).toEqual(slugs(built))
      expect(slugs(sortGames(built, "trending"))).toEqual(slugs(built))
    })
  })

  it("returns a new list, and does not change the one it is given", () => {
    const list = [named("b"), named("a")]
    for (const sort of SORTS) {
      const sorted = sortGames(list, sort)
      expect(sorted).not.toBe(list)
      expect(names(list)).toEqual(["b", "a"])
    }
  })

  it("returns the games it was given, each as it came in, with whatever else it carries", () => {
    const cards = games.map((game) => ({ ...game, props: { href: `/game/${game.slug}` } }))
    for (const sort of SORTS) {
      const sorted = sortGames(cards, sort)
      expect(sorted).toHaveLength(cards.length)
      expect(sorted.every((card) => cards.includes(card))).toBe(true)
      expect(sorted[0]?.props.href).toBe(`/game/${sorted[0]?.slug}`)
    }
  })

  describe("by name", () => {
    it("is alphabetical, case and accents aside, and reads numbers in their order", () => {
      const list = ["zen", "Élan", "bang", "10 Minutes", "7 Wonders", "6 nimmt!", "Azul", "élan blanc"].map((name) => named(name))
      expect(names(sortGames(list, "name"))).toEqual(["6 nimmt!", "7 Wonders", "10 Minutes", "Azul", "bang", "Élan", "élan blanc", "zen"])
    })

    it("does not put the live games first: A-Z is A-Z", () => {
      expect(slugs(sortGames(games, "name"))).toEqual(["6-nimmt", "courtisans", "flip-7", "hanabi", "mystery-night", "skyjo", "solo-quest", "tichu", "time-bomb", "millers-hollow", "zen"])
    })

    it("keeps the order the games came in for names it cannot tell apart", () => {
      const list = [{ id: 1, name: "Skyjo" }, { id: 2, name: "skyjo" }, { id: 3, name: "Skÿjo" }, { id: 4, name: "Amen" }]
      expect(sortGames(list.map((game) => ({ ...game, addedAt: null, live: false, order: null })), "name").map((game) => game.id)).toEqual([4, 1, 2, 3])
    })

    it("sorts what a filter left, and a filter leaves them in the order they came in", () => {
      const party = filterGames(games, { ...NO_FILTER, categories: ["Party"] })
      expect(slugs(sortGames(party, "name"))).toEqual(["6-nimmt", "mystery-night", "millers-hollow"])
    })
  })

  describe("by the day a game was added", () => {
    it("puts the game added last first, and a game that says no day after those that do", () => {
      const list = [
        named("old", "2026-10-30T14:02:41Z"),
        named("none", null),
        named("new", "2026-11-05T08:00:00Z"),
        named("mid", "2026-11-01T00:00:00Z"),
        named("odd", "not a date"),
      ]
      expect(names(sortGames(list, "newest"))).toEqual(["new", "mid", "old", "none", "odd"])
    })

    it("compares the moments, not the way they are written: an offset and a fraction of a second count", () => {
      const list = [named("a", "2026-11-01T10:00:00Z"), named("b", "2026-11-01T11:00:00+02:00"), named("c", "2026-11-01T10:00:00.5Z")]
      expect(names(sortGames(list, "newest"))).toEqual(["c", "a", "b"])
    })

    it("keeps the order of the catalog for the games added at one moment, as those of the first seed were", () => {
      const seed = "2026-10-30T14:02:41Z"
      expect(names(sortGames(["c", "a", "b"].map((name) => named(name, seed)), "newest"))).toEqual(["c", "a", "b"])
      // A game added after them comes first, and the others stay as they were
      const list = [named("c", seed), named("a", seed), named("fresh", "2026-11-08T09:00:00Z"), named("b", seed)]
      expect(names(sortGames(list, "newest"))).toEqual(["fresh", "c", "a", "b"])
    })

    it("keeps the order of the catalog for games that say no day at all, a live game with no game in the Studio among them", () => {
      expect(slugs(sortGames(games, "newest"))).toEqual(slugs(games))
    })
  })
})

describe("isFiltered", () => {
  it("is false where the filter starts: nothing typed, nothing picked", () => {
    expect(isFiltered(DEFAULT_FILTER)).toBe(false)
    expect(isFiltered(NO_FILTER)).toBe(false)
  })

  it("is true as soon as one thing is typed or picked", () => {
    expect(isFiltered({ ...DEFAULT_FILTER, query: "flip" })).toBe(true)
    expect(isFiltered({ ...DEFAULT_FILTER, categories: ["Cards"] })).toBe(true)
    expect(isFiltered({ ...DEFAULT_FILTER, players: 3 })).toBe(true)
    expect(isFiltered({ ...DEFAULT_FILTER, duration: 15 })).toBe(true)
    expect(isFiltered({ ...DEFAULT_FILTER, complexity: 1 })).toBe(true)
    expect(isFiltered({ ...DEFAULT_FILTER, age: 6 })).toBe(true)
  })

  it("takes a query of blanks for nothing", () => {
    expect(isFiltered({ ...DEFAULT_FILTER, query: "   " })).toBe(false)
  })
})

describe("filterFromParams", () => {
  const read = (search: string, offered: readonly string[] = OFFERED) => filterFromParams(new URLSearchParams(search), offered)

  it("starts where the filter starts, on nothing, for a link with no parameter", () => {
    expect(read("")).toEqual(DEFAULT_FILTER)
  })

  it("reads the picks that were the starting picks before the filter started on nothing as picks like any other", () => {
    expect(read("players=4&duration=20&complexity=3&age=8")).toEqual({ ...DEFAULT_FILTER, players: 4, duration: 20, complexity: 3, age: 8 })
  })

  it("reads each pick", () => {
    expect(read("category=Cards&players=6&duration=30&complexity=2&age=10")).toEqual({
      query: "",
      categories: ["Cards"],
      players: 6,
      duration: 30,
      complexity: 2,
      age: 10,
    })
    expect(read(`players=${MANY_PLAYERS}`).players).toBe(MANY_PLAYERS)
  })

  it("reads the last bar, the last age and the old no limit of the duration as no pick: they are where the filter starts", () => {
    expect(read(`complexity=${ANY_COMPLEXITY}`).complexity).toBeNull()
    expect(read(`age=${ANY_AGE}`).age).toBeNull()
    expect(read("duration=any").duration).toBeNull()
    expect(read("complexity=4&age=14")).toMatchObject({ complexity: 4, age: 14 })
  })

  it("reads a category for each time the link names it, in the order of the link, each once", () => {
    expect(read("category=Party&category=Cards").categories).toEqual(["Party", "Cards"])
    expect(read("category=Cards&category=Co-op&category=Cards").categories).toEqual(["Cards", "Co-op"])
  })

  it("reads a category whose name was written out", () => {
    expect(read("category=Party+%26+Co", ["Party & Co"]).categories).toEqual(["Party & Co"])
  })

  it("never reads a query: what a visitor types stays in the page", () => {
    expect(read("q=flip").query).toBe("")
    expect(read("q=herv%C3%A9+marly&players=3")).toEqual({ ...DEFAULT_FILTER, players: 3 })
  })

  it("ignores a value the filters do not offer", () => {
    for (const bad of ["category=Dice", "category=cards", "category=Cards+", "category="]) expect(read(bad).categories).toEqual([])
    for (const bad of ["players=0", "players=9", "players=04", "players=4.0", "players=-1", "players=1e1", "players=four", "players="]) {
      expect(read(bad).players).toBeNull()
    }
    for (const bad of ["duration=0", "duration=7", "duration=60", "duration=030", "duration=30min", "duration=-30", "duration=30-60", "duration=Any", "duration="]) {
      expect(read(bad).duration).toBeNull()
    }
    for (const bad of ["complexity=0", "complexity=6", "complexity=03", "complexity=2.5", "complexity=heavy", "complexity="]) {
      expect(read(bad).complexity).toBeNull()
    }
    for (const bad of ["age=0", "age=7", "age=08", "age=8.0", "age=eight", "age="]) expect(read(bad).age).toBeNull()
  })

  it("ignores every category when the games have none to offer", () => {
    expect(read("category=Cards", []).categories).toEqual([])
  })

  it("ignores the old availability of a link written before it went", () => {
    expect(read("show=soon&players=5")).toEqual({ ...DEFAULT_FILTER, players: 5 })
  })

  it("keeps the good picks of a link whose other ones are bad", () => {
    expect(read("category=Dice&players=99&duration=15&age=7")).toEqual({ ...DEFAULT_FILTER, duration: 15 })
  })

  it("takes the first of a pick that comes twice, and nothing from the others", () => {
    expect(read("players=2&players=3&utm_source=newsletter").players).toBe(2)
    expect(read("utm_source=newsletter&ref=home")).toEqual(DEFAULT_FILTER)
  })
})

describe("countFilters", () => {
  it("is none where the filter starts, and for a text alone", () => {
    expect(countFilters(DEFAULT_FILTER)).toBe(0)
    expect(countFilters({ ...DEFAULT_FILTER, query: "flip seven" })).toBe(0)
  })

  it("counts each pick that is set, each category included", () => {
    expect(countFilters({ ...DEFAULT_FILTER, players: 5 })).toBe(1)
    expect(countFilters({ ...DEFAULT_FILTER, players: 5, age: 10, complexity: 2, duration: 30 })).toBe(4)
    expect(countFilters({ ...DEFAULT_FILTER, categories: ["Party", "Cards"], players: 4 })).toBe(3)
  })
})

describe("filterToParams", () => {
  it("is empty where the filter starts, on nothing: the link to the list as it opens is the hub's", () => {
    expect(filterToParams(DEFAULT_FILTER).toString()).toBe("")
    expect(filterToParams(NO_FILTER).toString()).toBe("")
  })

  it("writes the picks that are set, and only those", () => {
    expect(filterToParams({ ...DEFAULT_FILTER, categories: ["Cards"] }).toString()).toBe("category=Cards")
    expect(filterToParams({ ...DEFAULT_FILTER, players: 5 }).toString()).toBe("players=5")
    expect(filterToParams({ ...DEFAULT_FILTER, duration: 45 }).toString()).toBe("duration=45")
    expect(filterToParams({ ...DEFAULT_FILTER, complexity: 4 }).toString()).toBe("complexity=4")
    expect(filterToParams({ ...DEFAULT_FILTER, age: 10 }).toString()).toBe("age=10")
    expect(filterToParams({ ...DEFAULT_FILTER, players: 5, age: 10 }).toString()).toBe("players=5&age=10")
    expect(filterToParams({ ...DEFAULT_FILTER, duration: 45, complexity: 2 }).toString()).toBe("duration=45&complexity=2")
  })

  it("writes a table of four, 20 minutes, level 3 and 8+ as it writes any other pick: they are no longer where the filter starts", () => {
    expect(filterToParams({ ...DEFAULT_FILTER, players: 4, duration: 20, complexity: 3, age: 8 }).toString()).toBe("players=4&duration=20&complexity=3&age=8")
  })

  it("writes a category for each one that is picked, in the order they were picked", () => {
    expect(filterToParams({ ...DEFAULT_FILTER, categories: ["Party", "Cards"] }).toString()).toBe("category=Party&category=Cards")
  })

  it("writes them in a fixed order", () => {
    expect(
      filterToParams({ query: "", categories: ["Cards"], players: 3, duration: 30, complexity: 2, age: 10 }).toString(),
    ).toBe("category=Cards&players=3&duration=30&complexity=2&age=10")
  })

  it("writes a name that needs it as a URL does", () => {
    expect(filterToParams({ ...DEFAULT_FILTER, categories: ["Party & Co"] }).toString()).toBe("category=Party+%26+Co")
  })

  it("never writes the query: the address of the page goes to analytics with every event", () => {
    expect(filterToParams({ ...DEFAULT_FILTER, query: "hervé marly" }).toString()).toBe("")
    expect(
      filterToParams({ query: "flip", categories: [], players: 3, duration: 30, complexity: null, age: null }).toString(),
    ).toBe("players=3&duration=30")
  })
})

describe("sortFromParams", () => {
  const read = (search: string) => sortFromParams(new URLSearchParams(search))

  it("starts on Trending for a link with no sort", () => {
    expect(read("")).toBe(DEFAULT_SORT)
    expect(read("players=6&category=Cards")).toBe(DEFAULT_SORT)
  })

  it("reads each sort, whatever else the link holds", () => {
    for (const sort of SORTS) expect(read(`sort=${sort}`)).toBe(sort)
    expect(read("players=6&sort=newest&category=Cards")).toBe("newest")
  })

  it("ignores a sort the list does not offer, spelled any other way", () => {
    for (const bad of ["sort=", "sort=Name", "sort=NEWEST", "sort=name+", "sort=alphabetical", "sort=date", "sort=hot", "sort=0", "sort=trending,name"]) expect(read(bad)).toBe(DEFAULT_SORT)
  })

  it("takes the first of a sort that comes twice", () => {
    expect(read("sort=name&sort=newest")).toBe("name")
  })

  it("is no pick: the filters read the same link as they did without it", () => {
    expect(filterFromParams(new URLSearchParams("sort=name&players=5&category=Cards"), OFFERED)).toEqual({ ...DEFAULT_FILTER, categories: ["Cards"], players: 5 })
    expect(filterFromParams(new URLSearchParams("sort=newest"), OFFERED)).toEqual(DEFAULT_FILTER)
  })
})

describe("sortToParams", () => {
  it("is empty for Trending, where the list starts: the link to the list as it opens is the hub's", () => {
    expect(sortToParams("trending").toString()).toBe("")
    expect(sortToParams(DEFAULT_SORT, filterToParams(DEFAULT_FILTER)).toString()).toBe("")
  })

  it("writes any other sort as `sort`", () => {
    expect(sortToParams("name").toString()).toBe("sort=name")
    expect(sortToParams("newest").toString()).toBe("sort=newest")
  })

  it("adds it after the picks of the link, which it does not change", () => {
    const picks = filterToParams({ ...DEFAULT_FILTER, categories: ["Cards"], players: 5 })
    expect(sortToParams("name", picks).toString()).toBe("category=Cards&players=5&sort=name")
    expect(picks.toString()).toBe("category=Cards&players=5")
    expect(sortToParams("trending", filterToParams({ ...DEFAULT_FILTER, players: 5 })).toString()).toBe("players=5")
  })

  it("comes back as it left, through the text of the link", () => {
    for (const sort of SORTS) {
      for (const filter of [DEFAULT_FILTER, { ...DEFAULT_FILTER, categories: ["Cards"], players: 5, duration: null }]) {
        const link = sortToParams(sort, filterToParams(filter)).toString()
        expect(sortFromParams(new URLSearchParams(link))).toBe(sort)
        expect(filterFromParams(new URLSearchParams(link), OFFERED)).toEqual(filter)
      }
    }
  })
})

describe("a filter in a link", () => {
  const offered = [...OFFERED, "Party & Co"]
  // What the controls of the search bar can hold: no pick, or one of the options but the last bar and the last age, which are no pick; the duration is a limit, or none ("1h+")
  const COMPLEXITY_PICKS = [null, ...COMPLEXITY_LEVELS.slice(0, -1)]
  const AGE_PICKS = [null, ...AGE_LIMITS.slice(0, -1)]
  const every = (): GameFilter[] =>
    [[], ["Cards"], ["Party", "Cards"], ["Party & Co"]].flatMap((categories) =>
      [null, ...PLAYER_COUNTS].flatMap((players) =>
        [null, ...DURATION_LIMITS].flatMap((duration) =>
          COMPLEXITY_PICKS.flatMap((complexity) => AGE_PICKS.map((age) => ({ ...DEFAULT_FILTER, categories, players, duration, complexity, age }))),
        ),
      ),
    )

  it("goes through every combination of options", () => {
    expect(every()).toHaveLength(4 * (PLAYER_COUNTS.length + 1) * (DURATION_LIMITS.length + 1) * COMPLEXITY_PICKS.length * AGE_PICKS.length)
  })

  it("comes back as it left, through the text of the link", () => {
    for (const filter of every()) {
      const link = filterToParams(filter).toString()
      expect(filterFromParams(new URLSearchParams(link), offered)).toEqual(filter)
    }
  })

  it.each(["flip", "Hervé Marly", "50% & co/ +x=y #z?"])("leaves what was typed out of the link, whatever it is (query %j)", (query) => {
    for (const filter of every()) {
      const link = filterToParams({ ...filter, query }).toString()
      expect(link).toBe(filterToParams(filter).toString())
      expect(new URLSearchParams(link).has("q")).toBe(false)
      expect(filterFromParams(new URLSearchParams(link), offered)).toEqual(filter)
    }
  })
})

describe("a game with a name in another language", () => {
  const omens = catalogGame("omen", { name: "Omens", names: { en: "Omens", fr: "Présages" } })
  const index = [catalogGame("other", { name: "Another", creators: [{ name: "Omens Fan", roles: [] }] }), omens].map((game) => indexEntry(entryIn({ slug: game.slug, live: false, indexable: false, game, related: [] }, "fr")))

  it("is found by each of its names, and comes first for them", () => {
    expect(index[1]?.name).toBe("Présages")
    expect(slugs(suggestGames(index, "presa"))).toEqual(["omen"])
    expect(slugs(suggestGames(index, "omens"))).toEqual(["omen", "other"])
  })
})

describe("suggestGames", () => {
  const suggested = (query: string, limit?: number) => slugs(suggestGames(games, query, limit))

  it("suggests nothing for a query with no word", () => {
    expect(suggested("")).toEqual([])
    expect(suggested("  !! ")).toEqual([])
  })

  it("suggests the games a search would find, the names that start with the query first", () => {
    expect(suggested("sky")).toEqual(["skyjo"])
    // Solo Quest and Skyjo start with "s"; the others only hold it, in the order of the catalog
    const found = suggested("s", 20)
    expect(found.slice(0, 2).sort()).toEqual(["skyjo", "solo-quest"])
    expect([...found].sort()).toEqual(slugs(filterGames(games, { ...NO_FILTER, query: "s" })).sort())
  })

  it("puts a word of the name before a name that only holds the query, and the credits last", () => {
    // "Hollow" starts a word of Werewolves of Miller's Hollow; "Hervé Marly" is only credited on Mystery Night
    expect(suggested("hol")).toEqual(["millers-hollow"])
    expect(suggested("herve")).toEqual(["mystery-night"])
    // "of" starts a word of Werewolves of Miller's Hollow, and Solo Quest only holds an "o"
    expect(suggested("of")).toEqual(["millers-hollow"])
  })

  it("keeps to the limit", () => {
    expect(suggested("e", 2)).toHaveLength(2)
  })
})

describe("searchAsCategory", () => {
  it("sends the name of a category as that category, with or without \"games\" after it", () => {
    expect(searchAsCategory({ ...NO_FILTER, query: "party" }, OFFERED)).toEqual({ ...NO_FILTER, categories: ["Party"] })
    expect(searchAsCategory({ ...NO_FILTER, query: " Party Games " }, OFFERED)).toEqual({ ...NO_FILTER, categories: ["Party"] })
    expect(searchAsCategory({ ...NO_FILTER, query: "co op game" }, OFFERED)).toEqual({ ...NO_FILTER, categories: ["Co-op"] })
  })

  it("keeps the other picks, and a category picked already once", () => {
    expect(searchAsCategory({ ...NO_FILTER, query: "cards", categories: ["Party"], players: 4 }, OFFERED)).toEqual({ ...NO_FILTER, categories: ["Party", "Cards"], players: 4 })
    expect(searchAsCategory({ ...NO_FILTER, query: "cards", categories: ["Cards"] }, OFFERED)).toEqual({ ...NO_FILTER, categories: ["Cards"] })
  })

  it("gives any other search back as it is", () => {
    const search = { ...NO_FILTER, query: "party animals" }
    expect(searchAsCategory(search, OFFERED)).toBe(search)
    expect(searchAsCategory(NO_FILTER, OFFERED)).toBe(NO_FILTER)
    expect(searchAsCategory({ ...NO_FILTER, query: "games" }, OFFERED)).toEqual({ ...NO_FILTER, query: "games" })
  })
})

describe("isNewGame", () => {
  const now = new Date("2026-12-06T12:00:00Z")
  it("is new for 30 days after the game was added", () => {
    expect(isNewGame({ addedAt: "2026-12-05T10:00:00Z" }, now)).toBe(true)
    expect(isNewGame({ addedAt: "2026-11-07T13:00:00Z" }, now)).toBe(true)
    expect(isNewGame({ addedAt: "2026-11-06T11:00:00Z" }, now)).toBe(false)
  })
  it("is not new without a date, with a date that is none, or with a date to come", () => {
    expect(isNewGame({ addedAt: null }, now)).toBe(false)
    expect(isNewGame({ addedAt: "soon" }, now)).toBe(false)
    expect(isNewGame({ addedAt: "2026-12-07T00:00:00Z" }, now)).toBe(false)
  })
})
