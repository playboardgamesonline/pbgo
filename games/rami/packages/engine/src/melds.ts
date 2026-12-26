import { ACE, type Card, type Meld, type Placed, SUITS, type Suit } from "./types"

/** What a card is worth: its number up to 10, 10 for a jack, a queen or a king, 11 for an ace (1 when it is below the 2) */
export const valueOf = (rank: number, aceLow = false): number => (rank === ACE ? (aceLow ? 1 : 11) : Math.min(rank, 10))

/** What a card left in a hand costs at the end of a round: its value, and 20 for a joker */
export const JOKER_PENALTY = 20
export const penaltyOf = (card: Card): number => (card.rank === null ? JOKER_PENALTY : valueOf(card.rank))

/** What a meld is worth: the value of the cards it holds, a joker worth the card it stands for */
export function meldValue(meld: Pick<Meld, "kind" | "cards">): number {
  const aceLow = meld.kind === "run" && meld.cards[0]?.rank === 1
  return meld.cards.reduce((sum, placed) => sum + valueOf(placed.rank === 1 ? ACE : placed.rank, aceLow), 0)
}

const isJoker = (card: Card) => card.rank === null

/** A set: 3 or 4 cards of one rank, each suit once, a joker in place of a missing suit; at least 2 cards that are not jokers */
function asSet(cards: readonly Card[]): Placed[] | null {
  if (cards.length < 3 || cards.length > 4) return null
  const natural = cards.filter((card) => !isJoker(card))
  if (natural.length < 2) return null
  const rank = natural[0]!.rank!
  if (natural.some((card) => card.rank !== rank)) return null
  const suits = new Set(natural.map((card) => card.suit))
  if (suits.size !== natural.length) return null
  const missing = SUITS.filter((suit) => !suits.has(suit))
  const jokers = cards.filter(isJoker)
  // a joker of a set of 4 stands for the one suit that is missing; in a set of 3, for one of the two
  return [...natural.map((card) => ({ card, suit: card.suit, rank })), ...jokers.map((card) => ({ card, suit: cards.length === 4 ? missing[0]! : null, rank }))]
}

/**
 * A run: 3 cards or more of one suit in a row, the ace below the 2 (written rank 1) or above the king, never both, jokers filling the gaps and then the ends (above first, below when the run reaches the ace);
 * at least 2 cards that are not jokers, and no two jokers side by side
 */
function asRun(cards: readonly Card[]): Placed[] | null {
  if (cards.length < 3) return null
  const natural = cards.filter((card) => !isJoker(card))
  const jokers = cards.filter(isJoker)
  if (natural.length < 2) return null
  const suit = natural[0]!.suit!
  if (natural.some((card) => card.suit !== suit)) return null
  for (const aceLow of [false, true]) {
    const ranks = natural.map((card) => (aceLow && card.rank === ACE ? 1 : card.rank!)).sort((a, b) => a - b)
    if (new Set(ranks).size !== ranks.length) continue
    const low = ranks[0]!
    const high = ranks[ranks.length - 1]!
    const gaps = high - low + 1 - ranks.length
    let spare = jokers.length - gaps
    if (spare < 0) continue
    let from = low
    let to = high
    const top = aceLow ? 13 : ACE
    for (; spare > 0 && to < top; spare--) to++
    for (; spare > 0 && from > (aceLow ? 1 : 2); spare--) from--
    if (spare > 0) continue
    const byRank = new Map(natural.map((card) => [aceLow && card.rank === ACE ? 1 : card.rank!, card]))
    const free = [...jokers]
    const placed: Placed[] = []
    for (let rank = from; rank <= to; rank++) {
      const card = byRank.get(rank) ?? free.shift()!
      placed.push({ card, suit, rank })
    }
    if (placed.some((p, i) => i > 0 && isJoker(p.card) && isJoker(placed[i - 1]!.card))) continue
    return placed
  }
  return null
}

/** The meld these cards make, or null */
export function meldOf(cards: readonly Card[], ownerId: string): Meld | null {
  const set = asSet(cards)
  if (set) return { kind: "set", cards: set, ownerId }
  const run = asRun(cards)
  if (run) return { kind: "run", cards: run, ownerId }
  return null
}

/** The meld with one card more, or null when it does not fit */
export function extended(meld: Meld, card: Card): Meld | null {
  const next = meldOf([...meld.cards.map((placed) => placed.card), card], meld.ownerId)
  if (!next || next.kind !== meld.kind) return null
  // the jokers already on the table keep the card they stand for
  const before = new Map(meld.cards.map((placed) => [placed.card.id, placed]))
  if (next.kind === "run" && next.cards.some((placed) => before.has(placed.card.id) && isJoker(placed.card) && before.get(placed.card.id)!.rank !== placed.rank)) return null
  return next
}

/** The joker of a meld that this card can take the place of: in a run, the joker that stands for this very card; in a set, a joker of the set when the card's suit is missing */
export function jokerFor(meld: Meld, card: Card): number {
  if (card.rank === null) return -1
  return meld.cards.findIndex((placed) => {
    if (!isJoker(placed.card)) return false
    if (meld.kind === "run") return placed.suit === card.suit && (placed.rank === card.rank || (placed.rank === 1 && card.rank === ACE))
    return placed.rank === card.rank && !meld.cards.some((other) => !isJoker(other.card) && other.card.suit === card.suit) && (placed.suit === null || placed.suit === card.suit)
  })
}

/** The meld with the card in place of its joker */
export function swapped(meld: Meld, index: number, card: Card): Meld {
  const cards = meld.cards.map((placed, i) => (i === index ? { card, suit: card.suit as Suit, rank: placed.rank } : placed))
  return { ...meld, cards }
}

/**
 * The melds these cards make together, every card used once, or null: what the board sends when a player lays the cards they picked, in whatever order they picked them. A search over the cards, the jokers kept
 * for last, each meld built round its first card from the cards of its rank or of its suit
 */
export function partitionMelds(cards: readonly Card[]): Card[][] | null {
  const sorted = [...cards].sort((a, b) => Number(isJoker(a)) - Number(isJoker(b)))
  const failed = new Set<string>()
  const search = (left: readonly Card[]): Card[][] | null => {
    if (left.length === 0) return []
    const key = left.map((card) => card.id).join(",")
    if (failed.has(key) || left.length < 3) return null
    const [first, ...rest] = left
    if (isJoker(first!)) return null
    const pool = rest.filter((card) => isJoker(card) || card.rank === first!.rank || card.suit === first!.suit)
    // every group of the pool with the first card, the smallest first
    const n = pool.length
    const groups: Card[][] = []
    for (let mask = 1; mask < 1 << n; mask++) {
      const group = [first!, ...pool.filter((_, i) => mask & (1 << i))]
      if (group.length >= 3 && meldOf(group, "") !== null) groups.push(group)
    }
    groups.sort((a, b) => a.length - b.length)
    for (const group of groups) {
      const others = left.filter((card) => !group.includes(card))
      const found = search(others)
      if (found) return [group, ...found]
    }
    failed.add(key)
    return null
  }
  return search(sorted)
}
