// Plain data, no Sanity import: read by the schema, by the seed (games/rami/content) and by its tests.

/** The four suits of the 52-card decks, in the order the engine sorts a hand: the key is the engine's (`SUITS` of `@rami/engine`), the same in Sanity and in the art. Append only, never rename. */
export const SUIT_KEYS = ["clubs", "diamonds", "spades", "hearts"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

/** What the Studio lists a suit under: its English name. */
export const SUITS: { title: string; value: SuitKey }[] = [
  { title: "Clubs", value: "clubs" },
  { title: "Diamonds", value: "diamonds" },
  { title: "Spades", value: "spades" },
  { title: "Hearts", value: "hearts" },
]

/** The ranks, as the engine counts them: 2 to 10, then the jack (11), the queen (12), the king (13) and the ace (14). */
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export type Rank = (typeof RANKS)[number]

const COURT: Partial<Record<Rank, string>> = { 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" }

/** What the Studio lists a rank under: the figure, or the name of a court card and of the ace. */
export const RANK_CHOICES: { title: string; value: Rank }[] = RANKS.map((rank) => ({ title: COURT[rank] ?? String(rank), value: rank }))

/** The title of a key in a list of choices, for the previews. */
export const titleOf = <T extends string | number>(list: { title: string; value: T }[], value: T | undefined) => list.find((choice) => choice.value === value)?.title

/**
 * The words of the board, the fields of the Board tab of `texts`, with what the Studio calls each one: the title names the `{placeholders}` the board fills in. The names are `WORD_FIELDS` of `src/lib/words.ts`,
 * the sentences are the seed's (`content/data/texts.ts`); `board-words.test.ts` keeps the three in step.
 */
export const BOARD_WORD_TITLES: [name: string, title: string][] = [
  ["start", "Announcement · the game starts"],
  ["toPoints", "Announcement · the total that ends the game, under the start ({count})"],
  ["roundNumber", "Announcement and ticker · a round ({number})"],
  ["dealer", "Announcement · who deals the round, under its number ({player})"],
  ["opened", "Status · under the name of a player who opened this round"],
  ["stockCount", "Ticker · the cards left in the stock ({count})"],
  ["drawCard", "Ticker, spoken · draw a card from the stock or the discard pile"],
  ["playTurn", "Ticker, spoken · meld, lay off, then discard"],
  ["drawStock", "Spoken · draw the top card of the stock"],
  ["drawDiscard", "Spoken · take the top card of the discard pile ({card})"],
  ["meldHere", "Spoken · lay the cards picked as melds"],
  ["layOffHere", "Spoken · add the card picked to this meld"],
  ["discardHere", "Spoken · discard the card picked"],
  ["pickNamed", "Spoken · a card of the hand that can be picked ({card})"],
  ["cardName", "A card, spoken ({rank}, {suit})"],
  ["jack", "The name of the jack"],
  ["queen", "The name of the queen"],
  ["king", "The name of the king"],
  ["ace", "The name of the ace"],
  ["joker", "The name of the joker"],
  ["clubs", "The name of the clubs suit"],
  ["diamonds", "The name of the diamonds suit"],
  ["spades", "The name of the spades suit"],
  ["hearts", "The name of the hearts suit"],
  ["opening", "Announcement · a player opens ({player}, {points})"],
  ["wentOut", "Announcement · a player has no card left ({player})"],
  ["roundOver", "Announcement · the round is scored, under who went out"],
  ["eventRound", "History · a round is dealt ({number})"],
  ["eventDrawStock", "History · a player draws from the stock"],
  ["eventDrawDiscard", "History · a player takes the top of the discard pile ({card})"],
  ["eventMeld", "History · a player lays melds ({count})"],
  ["eventOpening", "History · a player opens ({count}, {points})"],
  ["eventLayOff", "History · a player adds a card to a meld ({card})"],
  ["eventJoker", "History · a player takes a joker back with a card ({card})"],
  ["eventDiscard", "History · a player discards ({card})"],
  ["eventReshuffle", "History · the discard pile becomes the stock again"],
  ["eventOut", "History · a player goes out"],
  ["eventScored", "History · the round is scored"],
  ["stockOut", "Announcement · the stock ran out a second time: the round ends with nobody out"],
  ["eventStockOut", "History · the stock ran out a second time"],
  ["momentJoker", "Moment · a player takes the joker of the viewer's meld, laying the card it stood for ({player})"],
  ["momentLaid", "Moment · a player lays a card on the viewer's meld ({player})"],
]
