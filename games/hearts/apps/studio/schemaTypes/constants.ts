// Plain data, no Sanity import: read by the schema, by the seed (games/hearts/content) and by its tests.

/** The four suits of the 52-card deck, in the order the engine sorts a hand: the key is the engine's (`SUITS` of `@hearts/engine`), the same in Sanity and in the art. Append only, never rename. */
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
  ["passLeft", "Announcement · the cards go to the next player"],
  ["passRight", "Announcement · the cards go to the player before"],
  ["passAcross", "Announcement · the cards go across the table"],
  ["passHold", "Announcement · nobody gives cards this round"],
  ["passPick", "Ticker, spoken · choose the cards to give ({count})"],
  ["passChange", "Ticker, spoken · the cards are chosen, another choice changes them until everybody has chosen"],
  ["passTo", "Spoken · give the chosen cards to a player ({player})"],
  ["hasPassed", "Status · a player has chosen the cards they give"],
  ["playCard", "Ticker, spoken · play a card"],
  ["followSuit", "Ticker, spoken · play a card of the lead suit ({suit})"],
  ["playHere", "Spoken · play the card picked here"],
  ["playNamed", "Spoken · a card of the hand that can be picked ({card})"],
  ["cardName", "A card, spoken ({rank}, {suit})"],
  ["jack", "The name of the jack"],
  ["queen", "The name of the queen"],
  ["king", "The name of the king"],
  ["ace", "The name of the ace"],
  ["clubs", "The name of the clubs suit"],
  ["diamonds", "The name of the diamonds suit"],
  ["spades", "The name of the spades suit"],
  ["hearts", "The name of the hearts suit"],
  ["roundPoints", "Status · the points a player took this round ({points})"],
  ["heartsBroken", "Ticker · a heart has been played this round"],
  ["moonShot", "Announcement · a player took every point of the round ({player})"],
  ["eventRound", "History · a round is dealt ({number})"],
  ["eventPassed", "History · the cards are given"],
  ["eventPlay", "History · a card is played ({card})"],
  ["eventHearts", "History · the first heart of the round is played"],
  ["eventTrick", "History · a player wins the trick ({points})"],
  ["eventMoon", "History · a player took every point of the round"],
  ["eventScored", "History · a round is scored ({number})"],
  ["momentQueen", "Moment · a player gives the viewer the queen of spades in a trick ({player})"],
  ["momentPassed", "Moment · the player who passes the viewer their 3 cards ({player})"],
]
