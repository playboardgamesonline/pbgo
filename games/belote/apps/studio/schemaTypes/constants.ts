// Plain data, no Sanity import: read by the schema, by the seed (games/belote/content) and by its tests.

/** The four suits of the 32-card deck, in the order the engine sorts a hand: the key is the engine's (`SUITS` of `@belote/engine`), the same in Sanity and in the art. Append only, never rename. */
export const SUIT_KEYS = ["clubs", "diamonds", "spades", "hearts"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

/** What the Studio lists a suit under: its English name. */
export const SUITS: { title: string; value: SuitKey }[] = [
  { title: "Clubs", value: "clubs" },
  { title: "Diamonds", value: "diamonds" },
  { title: "Spades", value: "spades" },
  { title: "Hearts", value: "hearts" },
]

/** The ranks, as the engine counts them: 7 to 10, then the jack (11), the queen (12), the king (13) and the ace (14). */
export const RANKS = [7, 8, 9, 10, 11, 12, 13, 14] as const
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
  ["bidFirst", "Window and ticker · first turn of the bidding: take the suit of the card turned up ({suit})"],
  ["bidSecond", "Window and ticker · second turn of the bidding: name another suit or pass"],
  ["take", "Button · take"],
  ["takeSuit", "Button and status · take a suit as trump ({suit})"],
  ["pass", "Button · pass"],
  ["passed", "Status · a player passed"],
  ["taker", "Status · under the taker's name, with the trump ({suit})"],
  ["trump", "Ticker · the trump of the round ({suit})"],
  ["contract", "Announcement · a player takes ({player}, {suit})"],
  ["redeal", "Announcement · nobody took, the cards are dealt again"],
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
  ["belote", "Announcement · the king or queen of trumps is played first by the player who holds both"],
  ["rebelote", "Announcement · the second of the king and queen of trumps is played"],
  ["roundPoints", "Announcement · the points of the two teams this round ({a}, {b})"],
  ["made", "Announcement · the taker's team made its contract"],
  ["failed", "Announcement · the taker's team lost its contract"],
  ["capot", "Announcement · a team took every trick"],
  ["eventRound", "History · a round is dealt ({number})"],
  ["eventTake", "History · a player takes ({suit})"],
  ["eventPass", "History · a player passes"],
  ["eventRedeal", "History · nobody took, new deal"],
  ["eventPlay", "History · a card is played ({card})"],
  ["eventBelote", "History · belote or rebelote ({word})"],
  ["eventTrick", "History · a player wins the trick ({points})"],
  ["eventScored", "History · a round is scored ({a}, {b})"],
  ["momentCut", "Moment · a player trumps the viewer's card, which held the trick ({player})"],
  ["momentOver", "Moment · a player takes the trick the viewer's card held ({player})"],
]
