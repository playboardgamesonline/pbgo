import { EngineError, type SentAction, noteEvent, refusal, seatAtTable, shuffle, startTimer } from "@pbgo/engine-kit"
import { type Ctx, handsNeeded, holding, levelsOf, starAsked } from "./machine"
import { type Action, MAX_LIVES, MAX_STARS, READY_SECONDS, REWARDS, type Shown, TOTAL, cardNumbered } from "./types"

/** The vote for a star is over: every hand goes down */
function closeVote(ctx: Ctx): void {
  for (const player of ctx.s.players) Object.assign(player, { star: false, against: false })
}

/** The count is over: the cards may be played */
export function go(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.phase !== "counting" && s.phase !== "focus") throw refusal("begin")
  s.phase = "playing"
  delete s.count
  if (at !== undefined) s.since = at
  noteEvent(ctx, { type: "focused" })
}

/** Everybody gathers again: nobody has their hand on the table, and what was asked of a star is forgotten */
function gather(ctx: Ctx): void {
  const { s } = ctx
  s.phase = "focus"
  closeVote(ctx)
  for (const player of s.players) player.ready = false
}

/** The cards are shuffled anew for each level, and each player gets as many as its number */
export function startLevel(ctx: Ctx, level: number): void {
  const { s } = ctx
  const deck = shuffle(Array.from({ length: TOTAL }, (_, i) => cardNumbered(i + 1, level)), ctx.rng)
  Object.assign(s, { level, pile: [], aside: [] })
  delete s.break
  for (const player of s.players) player.hand = deck.splice(0, level).sort((a, b) => a - b)
  gather(ctx)
  noteEvent(ctx, { type: "level", level })
}

function end(ctx: Ctx, won: boolean): void {
  ctx.s.phase = "over"
  noteEvent(ctx, { type: "ended", won })
}

/** The last card of the level is out of the hands: what it gives, then the break before the next one, or the win */
function checkCleared(ctx: Ctx): boolean {
  const { s } = ctx
  if (holding(s).length > 0) return false
  const promised = REWARDS[s.level] ?? null
  // The table never has more than the box holds
  const reward = (promised === "life" && s.lives === MAX_LIVES) || (promised === "star" && s.stars === MAX_STARS) ? null : promised
  if (reward === "life") s.lives += 1
  if (reward === "star") s.stars += 1
  noteEvent(ctx, { type: "levelCleared", level: s.level, reward })
  if (s.level === levelsOf(s)) end(ctx, true)
  else s.phase = "cleared"
  return true
}

/** Takes cards out of the hands and shows them, the lowest first */
function setAside(ctx: Ctx, of: (hand: readonly number[]) => number[]): Shown[] {
  const { s } = ctx
  const shown = s.players.flatMap((player) => {
    const cards = of(player.hand)
    player.hand = player.hand.filter((card) => !cards.includes(card))
    return cards.map((card) => ({ playerId: player.id, card }))
  })
  shown.sort((a, b) => a.card - b.card)
  s.aside.push(...shown.map(({ card }) => card))
  return shown
}

function play(ctx: Ctx, seat: number, card: number): void {
  const { s } = ctx
  const player = s.players[seat]!
  player.hand.shift()
  s.pile.push(card)
  noteEvent(ctx, { type: "played", playerId: player.id, card })
  const shown = setAside(ctx, (hand) => hand.filter((other) => other < card))
  if (shown.length > 0) {
    s.lives -= 1
    noteEvent(ctx, { type: "mistake", playerId: player.id, card, shown, lives: s.lives })
    if (s.lives === 0) return end(ctx, false)
  }
  if (checkCleared(ctx)) return
  // The table gathers after a mistake
  if (shown.length > 0) gather(ctx)
}

/** Enough hands are up: everybody who has cards shows their lowest, those who said no too, and keeps it: it goes back to the hand once the table is ready, and is played in its turn (the owner, 2026-12-30) */
function throwStar(ctx: Ctx): void {
  const { s } = ctx
  s.stars -= 1
  const voters = s.players.filter(({ star }) => star).map(({ id }) => id)
  const shown = holding(s).map(({ id, hand }): Shown => ({ playerId: id, card: hand[0]! }))
  shown.sort((a, b) => a.card - b.card)
  noteEvent(ctx, { type: "star", voters, shown, stars: s.stars })
  gather(ctx)
  s.shown = shown
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const seat = seatAtTable(s.players.map(({ id }) => id), action.playerId)
  const player = s.players[seat]!
  if (action.at !== undefined) s.since = action.at as number

  if (action.type === "ready") {
    if (s.phase !== "focus" || player.ready) throw refusal("be ready")
    player.ready = true
    noteEvent(ctx, { type: "ready", playerId: player.id })
    if (s.players.some(({ ready }) => !ready)) return
    // The cards shown for a star go back to the hands
    delete s.shown
    // With no clock (an action played with no time, as a test may) the cards are played at once
    if (action.at === undefined) return go(ctx)
    s.phase = "counting"
    s.count = startTimer(action.at as number, READY_SECONDS)
    return
  }

  if (s.phase !== "playing") throw refusal(action.type)

  if (action.type === "stop") {
    gather(ctx)
    noteEvent(ctx, { type: "stopped", playerId: player.id })
    return
  }

  if (action.type === "star") {
    if (s.stars === 0) throw new EngineError("NO_STAR", "The table has no star left")
    if (player.hand.length === 0) throw refusal("throw a star")
    if (typeof action.agree !== "boolean") throw new EngineError("INVALID_ACTION", "A vote is yes or no")
    if (action.agree ? player.star : !player.star && (player.against || !starAsked(s))) throw refusal("vote that way")
    const voters = holding(s)
    if (!action.agree && !player.star) {
      player.against = true
      // Too many said no for enough hands to go up
      const over = voters.filter(({ against }) => !against).length < handsNeeded(s)
      noteEvent(ctx, { type: "starRefused", playerId: player.id, over })
      if (over) closeVote(ctx)
      return
    }
    Object.assign(player, { star: action.agree, against: false })
    noteEvent(ctx, { type: "starAsked", playerId: player.id, agree: action.agree })
    if (voters.filter(({ star }) => star).length >= handsNeeded(s)) throwStar(ctx)
    // The last hand went down
    else if (!starAsked(s)) closeVote(ctx)
    return
  }

  const card = player.hand.find((each) => each === action.card)
  if (card === undefined) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (card !== player.hand[0]) throw new EngineError("NOT_LOWEST", "You always play your lowest card")
  play(ctx, seat, card)
  // A card played while a star was asked for changes what the vote was about: it is over
  if (s.phase === "playing") closeVote(ctx)
}
