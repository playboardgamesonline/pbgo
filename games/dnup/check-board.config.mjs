// What only dnup knows about its board, for `pnpm check:board dnup` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases that the engine's debug commands rig.
// The tool does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler.

/** Lets the announcement of a round or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The set a seat plays on its turn, as the view offers it: the most cards of the lowest value it may play at once, else null */
function biggestSet(view) {
  const moves = view.me?.moves
  if (!moves || moves.play.length === 0) return null
  const [option] = [...moves.play].sort((a, b) => Math.max(...b.sizes) - Math.max(...a.sizes) || a.value - b.value)
  const size = Math.max(...option.sizes)
  return view.me.hand.filter((card) => card.value === option.value).slice(0, size).map((card) => card.id)
}

/**
 * What a seat does when the game waits for it: deals between two rounds; on its turn plays the biggest set it may play, so that the table fills with sets and the rounds end, and rotates its hand when it may play none. It never adds and never takes: the
 * viewer's presses and the scenarios do. Every move is a real move posted by its player, which says in the log what happened and is paced on the board
 */
function player({ state, me }) {
  const { view } = state
  const { phase } = view
  if (phase.kind === "between") return phase.dealer === me ? { type: "deal" } : null
  if (phase.kind !== "turn" || phase.player !== me) return null
  const cards = biggestSet(view)
  return cards ? { type: "play", cards } : { type: "rotate" }
}

/** Whether the game waits for the viewer, on their turn */
const viewerTurn = (state, who) => who === 0 && state.view.phase.kind === "turn"
/** Whether a set lies in front of a player other than the viewer */
const setsOnTable = (state) => state.view.players.some((seat, i) => i !== 0 && seat.sets.some((set) => set.length > 0))

/** The other value of a card, at its bottom as it is held: the board holds the viewer's hand by active value, then by this one, then by id (`handOrder` of `turn.ts`) */
const inactive = (card) => {
  const [top, bottom] = card.type.split("-").map(Number)
  return card.turned ? top : bottom
}
const handOrder = (hand) => [...hand].sort((a, b) => a.value - b.value || inactive(a) - inactive(b) || a.id - b.id)

/** The cards of the viewer's hand that the board lets them press, as it holds them: those of a value of which a set can be played, and those that can be added to a set (`stepOf` of `turn.ts`); the others lie dark and take no press */
function pickable(view) {
  const moves = view.me?.moves
  if (!moves) return []
  const values = new Set(moves.play.map((option) => option.value))
  const added = new Set(moves.add.flatMap((option) => option.cards))
  return handOrder(view.me.hand).filter((card) => values.has(card.value) || added.has(card.id))
}

/** The place among the cards the viewer can press of the first one they may play alone now (a set of one), or -1 */
function aloneAt(view) {
  const moves = view.me?.moves
  if (!moves) return -1
  return pickable(view).findIndex((card) => moves.play.some((option) => option.value === card.value && option.sizes.includes(1)))
}

/** The version of the table at which the viewer's card was picked (a press that changes only what the board offers), so that the next look presses Play */
let pickedAt = null

/** Plays the table on until it is the turn of `seat`, and reads that seat's own view */
async function turnOf(table, seat) {
  await table.advance({ until: (state, who) => who === seat && state.view.phase.kind === "turn", label: `the turn of ${table.names[seat]}` })
  return (await table.state(seat)).view
}

/**
 * Leaves `seat` one card on its turn (`lastCard`), one it may play alone now when there is one, and plays the table on until it may: a card it cannot play alone (a set of one of a value as high on the table) is rotated, and the next turn of that seat
 * tries again. Gives the move that plays it, for the case to record
 */
async function lastCardOf(table, seat, tries = 12) {
  await turnOf(table, seat)
  for (let i = 0; i < tries; i++) {
    // a round that ended meanwhile dealt the seat a new hand: it is left one card again
    if ((await table.state(seat)).view.me.hand.length > 1) await table.rig("lastCard")
    const view = (await table.state(seat)).view
    const [card] = view.me.hand
    if (view.me.hand.length === 1 && view.me.moves.play.some((option) => option.value === card.value && option.sizes.includes(1))) return { type: "play", cards: [card.id] }
    await table.act(seat, { type: "rotate" })
    await turnOf(table, seat)
  }
  throw new Error(`${table.names[seat]} could never play their last card`)
}

/** Plays the table on until it is the turn of `seat` with a set of an opponent it may add a card to, `tries` turns of it at the most */
async function turnWithAdd(table, seat, tries = 16) {
  for (let i = 0; i < tries; i++) {
    const view = await turnOf(table, seat)
    if (view.me.moves.add.length > 0) return view
    await table.act(seat, player({ state: { view }, me: table.ids[seat] }))
  }
  throw new Error(`${table.names[seat]} never had a set to add a card to`)
}

const config = {
  bot: player,
  // the platform logs `[missing: <key>]` for every word and picture the game's Sanity does not publish yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],

  // The situations the windows are photographed in: the viewer's turn with sets in front of the others (every set of an opponent can be pressed), and between two rounds
  scenes: {
    async turn(table) {
      await table.advance({ until: (state, who) => viewerTurn(state, who) && setsOnTable(state), label: "the viewer's turn, sets on the table" })
      await pause(3000)
    },
    async between(table) {
      await table.rig("round")
      await table.advance({ until: (state) => state.view.phase.kind === "between", label: "between two rounds" })
      await pause(3000)
    },
  },

  // What the viewer presses: the Rotate pad (D), a set of an opponent to take (C, a set of one is laid first so that there is one: `beatable`), a card of the hand that may be played alone, picked, and the Play pad that plays it (A) and, once the
  // round is over and the viewer won it, the pad that deals. To win it, the viewer is left one card (`lastCard`), which they rotate, then play alone as soon as the table lets them. Everything else the viewer does is played through the API, to come
  // to the next of these
  presses: {
    expect: ["rotate", "take", "pick", "play", "deal"],
    max: 40,
    budgetSeconds: 240,
    plan({ state, me, exercised }) {
      const { phase } = state.view
      if (phase.kind === "between") return phase.dealer === me && !exercised.has("deal") ? { label: "deal" } : null
      if (phase.kind !== "turn" || phase.player !== me) return null
      if (pickedAt === state.version) {
        pickedAt = null
        return { label: "play" }
      }
      if (!exercised.has("rotate")) return { label: "rotate" }
      if (!exercised.has("take")) return { label: "take", prepare: (table) => table.rig("beatable") }
      if (exercised.has("play") && exercised.has("deal")) return null
      if (aloneAt(state.view) >= 0 && (!exercised.has("play") || state.view.me.hand.length === 1)) {
        pickedAt = state.version
        return { label: "pick", local: true }
      }
      return { label: "rotate", ...(exercised.has("play") && state.view.me.hand.length > 1 ? { prepare: (table) => table.rig("lastCard") } : {}) }
    },
    // Where the controls lie, from what the board offers. The pads lie flat on the table (y under 0.1) below the mat, in a row toward the viewer (z about 1.68): Play on the left (under the pictogram of A), Rotate on the right (under D), the pad that
    // deals in the middle. A set of an opponent is pressed through the invisible area over it, whose plane lies a card's height over the table (y about 0.35); the word over it is a pressable too, higher. The cards of the hand are held in front of
    // the camera, far above the table (y over 2)
    find({ label, pressables, state }) {
      const pad = (low, high) => pressables.find((p) => p.world && p.world[1] < 0.1 && Math.abs(p.world[2] - 1.68) < 0.5 && p.world[0] > low && p.world[0] < high)
      if (label === "rotate") return pad(1, 5)
      if (label === "play") return pad(-5, -1)
      if (label === "deal") return pad(-1, 1)
      if (label === "take") return pressables.find((p) => p.world && p.world[1] > 0.2 && p.world[1] < 0.5 && p.reachable)
      // the card of the hand that may be played alone, once the hand has stopped moving: the cards are held by value, from the left of the screen, so the card is the one at its place in that order among the cards that can be pressed, sorted by
      // where they are pressed
      if (label === "pick") {
        const cards = pressables.filter((p) => p.world && p.world[1] > 2 && p.pixel).sort((a, b) => a.pixel[0] - b.pixel[0])
        const at = aloneAt(state.view)
        return still(cards) && at >= 0 && cards.length === pickable(state.view).length ? cards[at] : undefined
      }
      return undefined
    },
  },

  // The cases of the debug panel and of the turns of the others, each recorded as frames, on one table in this order: the viewer's hand rotated (D), a set taken (C) and a card added (B) by the next player, a set beaten back into its player's hand, a
  // player out of cards, the next round dealt, and the end. `turn` and `over` are the tool's own cases, given here so that the game ends last and the way the case says
  scenarios: {
    // the viewer rotates their hand: every card turns half a turn where it is held, and the hand is held again by value
    async rotate({ table, record, settle }) {
      await turnOf(table, 0)
      await settle()
      return record(() => table.act(0, { type: "rotate" }), { seconds: 4 })
    },
    // the next player takes a set in front of another player (C): its cards fly into their hand, which grows (a set of one is laid first so that there is one)
    async take({ table, record, settle }) {
      await turnOf(table, 1)
      await table.rig("beatable")
      const view = (await table.state(1)).view
      const [set] = view.me.moves.take
      if (!set) throw new Error("there is no set to take")
      await settle()
      return record(() => table.act(1, { type: "take", target: set.target, area: set.area }), { seconds: 5 })
    },
    // the next player adds one card of their hand to a set in front of another player (B): it flies from their hand onto the set
    async add({ table, record, settle }) {
      const view = await turnWithAdd(table, 1)
      const [option] = view.me.moves.add
      await settle()
      return record(() => table.act(1, { type: "add", card: option.cards[0], target: option.target, area: option.area }), { seconds: 5 })
    },
    // the next player plays a set of one higher than a set of one in front of another player (a set of one is laid first: `beatable`): the lower set goes back into its player's hand (pp. 1–2)
    async beaten({ table, record, settle }) {
      // a set of one lies on the table (laid by `beatable` when there is none) and the next player may play a card alone: it is higher than that set, or the table would refuse it, so it beats it. Played on until both hold, a few turns at the most
      for (let tries = 0; tries < 12; tries++) {
        await turnOf(table, 1)
        await table.rig("beatable")
        const view = (await table.state(1)).view
        const lone = view.players.some((seat) => seat.sets.some((set) => set.length === 1))
        const option = view.me.moves.play.find((candidate) => candidate.sizes.includes(1))
        const card = option && view.me.hand.find((held) => held.value === option.value)
        if (lone && card) {
          await settle()
          return record(() => table.act(1, { type: "play", cards: [card.id] }), { seconds: 6 })
        }
        await table.act(1, player({ state: { view }, me: table.ids[1] }))
      }
      throw new Error("no set of one was ever there to beat")
    },
    // the next player is left one card they may play, and plays it: they are out of cards and win their letter tokens, or the round at two players (p. 2)
    async finish({ table, record, settle }) {
      const move = await lastCardOf(table, 1)
      await settle()
      return record(() => table.act(1, move), { seconds: 6 })
    },
    // the round is played to its end, and its winner deals the next one: the cards are dealt round the table from the middle (p. 1)
    async deal({ table, record, settle }) {
      await table.rig("round")
      const state = await table.advance({ until: (now) => now.view.phase.kind === "between", label: "between two rounds" })
      const dealer = table.ids.indexOf(state.view.phase.dealer)
      await settle()
      return record(() => table.act(dealer, { type: "deal" }), { seconds: 8 })
    },
    // one turn of the player the game waits for, the bot's move
    async turn({ table, record, settle }) {
      const state = await table.advance({ until: (now, who) => who >= 0 && now.view.phase.kind === "turn", label: "a turn" })
      const seat = table.ids.indexOf(state.view.phase.player)
      const view = (await table.state(seat)).view
      await settle()
      return record(() => table.act(seat, player({ state: { view }, me: table.ids[seat] })), { seconds: 5 })
    },
    // a player one letter token short of winning (one round at two players) plays their last card: the game is won at once, the end is announced and the end screen comes (a frame every second and a half, to reach it)
    async over({ table, record, settle }) {
      await table.rig("nearWin")
      const move = await lastCardOf(table, 0)
      await settle()
      return record(() => table.act(0, move), { seconds: 14, step: 1.5 })
    },
  },
}

/** Where the controls lay at the last look of `find`, as a line of text (see `still`) */
let looked = ""

/** Whether the controls have not moved since the last look, to the nearest twentieth of a unit of the table; the look is kept for the next one: a card still gliding is pressed where it no longer is */
function still(list) {
  const look = list.map((pressable) => pressable.world.map((value) => Math.round(value * 20)).join(",")).join(";")
  const quiet = look === looked && list.length > 0
  looked = look
  return quiet
}

export default config
