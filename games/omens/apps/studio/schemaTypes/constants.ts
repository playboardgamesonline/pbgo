// Plain data, no Sanity import: read by the schema, by the seed (games/omens/content) and by their tests.

/**
 * The cards by the engine's keys (`CARD_KEYS`, in its order: the card at index `i` is worth `i + 1`), one document each in the Studio (`card`). Append only, never rename: the engine, the seed and the board read these keys. The titles are what
 * the Studio lists a card under.
 */
export const CARDS: { title: string; value: string }[] = [
  { title: "1 · Life", value: "life" },
  { title: "2 · Love", value: "love" },
  { title: "3 · Friendship", value: "friendship" },
  { title: "4 · Calm", value: "calm" },
  { title: "5 · Feast", value: "feast" },
  { title: "6 · Hope", value: "hope" },
  { title: "7 · Spring", value: "spring" },
  { title: "8 · Death", value: "death" },
  { title: "9 · Lie", value: "lie" },
  { title: "10 · Enigma", value: "riddle" },
  { title: "11 · Summer", value: "summer" },
  { title: "12 · Fear", value: "fear" },
  { title: "13 · Luck", value: "luck" },
  { title: "14 · Mirror", value: "mirror" },
  { title: "15 · Law", value: "law" },
  { title: "16 · Truth", value: "truth" },
  { title: "17 · Mischief", value: "mischief" },
  { title: "18 · Day", value: "day" },
  { title: "19 · Autumn", value: "autumn" },
  { title: "20 · Harmony", value: "harmony" },
  { title: "21 · Dream", value: "dream" },
  { title: "22 · Pride", value: "pride" },
  { title: "23 · Jealousy", value: "jealousy" },
  { title: "24 · Secret", value: "secret" },
  { title: "25 · Night", value: "night" },
  { title: "26 · Sadness", value: "sadness" },
  { title: "27 · Winter", value: "winter" },
  { title: "28 · Wrath", value: "wrath" },
  { title: "29 · Betrayal", value: "betrayal" },
  { title: "30 · The Absolute", value: "absolute-30" },
  { title: "31 · The Absolute", value: "absolute-31" },
  { title: "32 · The Absolute", value: "absolute-32" },
  { title: "33 · The Absolute", value: "absolute-33" },
  { title: "34 · The Absolute", value: "absolute-34" },
  { title: "35 · The Absolute", value: "absolute-35" },
]

/** The cards of the teams, in the order of the engine's symbols (`symbolOf`): the field of the `game` document that holds the plain side, and the one of the side in its laurels, turned up once the team has won a round, and the one of its symbol alone */
export const TEAM_CARDS = [
  { title: "Star", field: "teamStarCard", laurels: "teamStarCardLaurels", mark: "teamStar" },
  { title: "Moon", field: "teamMoonCard", laurels: "teamMoonCardLaurels", mark: "teamMoon" },
  { title: "Diamond", field: "teamDiamondCard", laurels: "teamDiamondCardLaurels", mark: "teamDiamond" },
] as const

export const titleOf = (value: unknown) => CARDS.find((card) => card.value === value)?.title
