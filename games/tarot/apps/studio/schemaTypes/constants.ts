// Plain data, no Sanity import: read by the schema, by the seed (games/tarot/content) and by its tests.

/** The four suits of the deck, the engine's order (`SUITS` of `@tarot/engine`), the same keys in Sanity and in the art. Append only, never rename. */
export const SUIT_KEYS = ["clubs", "diamonds", "spades", "hearts"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

/** What a card is: one of the four suits, a trump or the excuse (`suit` of a card of the engine) */
export type KindKey = SuitKey | "trump" | "excuse"

/** What the Studio lists a card's suit under: its English name. */
export const SUITS: { title: string; value: KindKey }[] = [
  { title: "Clubs", value: "clubs" },
  { title: "Diamonds", value: "diamonds" },
  { title: "Spades", value: "spades" },
  { title: "Hearts", value: "hearts" },
  { title: "Trump", value: "trump" },
  { title: "Excuse", value: "excuse" },
]

/** The ranks of a suit, as the engine counts them: the ace (1), 2 to 10, then the jack (11), the knight (12), the queen (13) and the king (14). */
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export type Rank = (typeof RANKS)[number]

/** The trumps, 1 (the petit) to 21; the excuse has the rank 0 */
export const TRUMP_RANKS = Array.from({ length: 21 }, (_, i) => i + 1)

const COURT: Record<number, string> = { 0: "Excuse", 1: "Ace", 11: "Jack", 12: "Knight", 13: "Queen", 14: "King" }

/** What the Studio lists a rank under: the figure, or the name of a court card, of the ace and of the excuse (a trump reads its figure). */
export const RANK_CHOICES: { title: string; value: number }[] = [0, ...TRUMP_RANKS].map((rank) => ({ title: COURT[rank] ?? String(rank), value: rank }))

/** The name of a card for the Studio's previews and the art's labels */
export function cardTitle(suit: KindKey | undefined, rank: number | undefined): string {
  if (suit === "excuse") return "Excuse"
  if (suit === "trump") return `Trump ${rank ?? "?"}`
  return `${(rank !== undefined && COURT[rank]) || (rank ?? "?")} of ${titleOf(SUITS, suit) ?? "?"}`
}

/** The title of a key in a list of choices, for the previews. */
export const titleOf = <T extends string | number>(list: { title: string; value: T }[], value: T | undefined) => list.find((choice) => choice.value === value)?.title

/**
 * The words of the board, the fields of the Board tab of `texts`, with what the Studio calls each one: the title names the `{placeholders}` the board fills in. The names are `WORD_FIELDS` of `src/lib/words.ts`,
 * the sentences are the seed's (`content/data/texts.ts`); `board-words.test.ts` keeps the three in step.
 */
export const BOARD_WORD_TITLES: [name: string, title: string][] = [
  ["start", "Announcement · the game starts"],
  ["toRounds", "Announcement · how many rounds the game lasts, under the start ({count})"],
  ["roundNumber", "Announcement and ticker · a round ({number})"],
  ["dealer", "Announcement · who deals the round, under its number ({player})"],
  ["bidTitle", "Window and ticker · the player's bid"],
  ["petite", "The petite (the lowest contract)"],
  ["garde", "The garde"],
  ["gardeSans", "The garde sans (the chien goes to the taker unseen)"],
  ["gardeContre", "The garde contre (the chien goes to the defence)"],
  ["pass", "Button · pass"],
  ["passed", "Status · a player passed"],
  ["callTitle", "Window and ticker · the taker at 5 calls a king"],
  ["called", "Ticker · the card the taker called ({card})"],
  ["taker", "Status · under the taker's name, with the contract ({contract})"],
  ["partner", "Status · under the partner's name at 5, once known"],
  ["contract", "Announcement · a player takes ({player}, {contract})"],
  ["partnerKnown", "Announcement · the called card is played: its player is the partner ({player})"],
  ["redeal", "Announcement · nobody took, the cards are dealt again"],
  ["discard", "Ticker, spoken · the taker puts cards aside ({count})"],
  ["discardHere", "Spoken · put the cards picked aside here"],
  ["pickNamed", "Spoken · a card of the hand that can be put aside ({card})"],
  ["playCard", "Ticker, spoken · play a card"],
  ["followSuit", "Ticker, spoken · play a card of the lead suit ({suit})"],
  ["playHere", "Spoken · play the card picked here"],
  ["playNamed", "Spoken · a card of the hand that can be picked ({card})"],
  ["cardName", "A card, spoken ({rank}, {suit})"],
  ["trumpName", "A trump, spoken ({number})"],
  ["excuse", "The excuse"],
  ["ace", "The name of the ace"],
  ["jack", "The name of the jack"],
  ["knight", "The name of the knight"],
  ["queen", "The name of the queen"],
  ["king", "The name of the king"],
  ["clubs", "The name of the clubs suit"],
  ["diamonds", "The name of the diamonds suit"],
  ["spades", "The name of the spades suit"],
  ["hearts", "The name of the hearts suit"],
  ["trumps", "The trumps, as a suit to follow"],
  ["made", "Announcement · the taker's side made its contract"],
  ["failed", "Announcement · the taker's side lost its contract"],
  ["roundPoints", "Announcement · the points the taker's side made and needed ({points}, {needed})"],
  ["petitAuBout", "Announcement · the petit was won in the last trick"],
  ["eventRound", "History · a round is dealt ({number})"],
  ["eventBid", "History · a player bids ({contract})"],
  ["eventPass", "History · a player passes"],
  ["eventRedeal", "History · nobody took, new deal"],
  ["eventCall", "History · the taker calls a card ({card})"],
  ["eventDiscard", "History · the taker puts cards aside ({count})"],
  ["eventPlay", "History · a card is played ({card})"],
  ["eventPartner", "History · the partner is known"],
  ["eventTrick", "History · a player wins the trick"],
  ["eventScored", "History · a round is scored ({points}, {needed})"],
  ["momentCut", "Moment · a player trumps the viewer's card, which held the trick ({player})"],
  ["momentOver", "Moment · a player takes the trick the viewer's card held ({player})"],
  ["momentCalled", "Moment · the taker calls the king that the viewer holds, at 5 players ({player})"],
  ["slamTitle", "Window and ticker · the taker announces a chelem or not, before the first trick"],
  ["slamYes", "Option of the chelem window: announce it"],
  ["slamNo", "Option of the chelem window: do not announce it"],
  ["slam", "Under the taker's name, and in the round's result: the chelem"],
  ["slamAnnounced", "Announcement · a taker announced a chelem ({player})"],
  ["eventSlam", "History · the taker announced a chelem"],
  ["handfulTitle", "Window · on the first turn, show a poignée or not"],
  ["handfulSimple", "Option of the poignée window ({count} trumps)"],
  ["handfulDouble", "Option of the poignée window ({count} trumps)"],
  ["handfulTriple", "Option of the poignée window ({count} trumps)"],
  ["handfulNone", "Option of the poignée window: show nothing"],
  ["handful", "In the round's result: a poignée was shown"],
  ["handfulShown", "Announcement · a player shows a poignée ({player}, {count}); the trumps are its subtitle"],
  ["eventHandful", "History · a player showed a poignée ({count})"],
]
