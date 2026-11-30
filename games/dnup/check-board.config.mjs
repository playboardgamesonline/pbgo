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

/** Plays the table on until it is the turn of `seat`, and reads that seat's own view */
async function turnOf(table, seat) {
  await table.advance({ until: (state, who) => who === seat && state.view.phase.kind === "turn", label: `the turn of ${table.names[seat]}` })
  return (await table.state(seat)).view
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

  // What the viewer presses: the Rotate pad (D), a set of an opponent to take (C, a set of one is laid first so that there is one: `beatable`), a card of the hand picked and the Play pad that plays it (A, the viewer is left one card they may play:
  // `lastCard`, which also brings the round to its end sooner) and, once the round is over and the viewer won it, the pad that deals. Everything else the viewer does is played through the API, to come to the next of these
  presses: {
    expect: ["rotate", "take", "pick", "play", "deal"],
    max: 40,
    budgetSeconds: 240,
    plan({ state, me, exercised }) {
      const { phase } = state.view
      if (phase.kind === "between") return phase.dealer === me && !exercised.has("deal") ? { label: "deal" } : null
      if (phase.kind !== "turn" || phase.player !== me) return null
      if (!exercised.has("rotate")) return { label: "rotate" }
      if (!exercised.has("take")) return { label: "take", prepare: (table) => table.rig("beatable") }
      if (!exercised.has("pick")) return { label: "pick", local: true, prepare: (table) => table.rig("lastCard") }
      if (!exercised.has("play")) return { label: "play" }
      return null
    },
    // Where the controls lie, from what the board offers. The pads lie flat on the table (y under 0.1) below the mat, in a row toward the viewer (z about 1.55): Play on the left (under the pictogram of A), Rotate on the right (under D), the pad that
    // deals in the middle. A set of an opponent is pressed through the invisible area over it, whose plane lies a card's height over the table (y about 0.35); the word over it is a pressable too, higher. The cards of the hand are held in front of
    // the camera, far above the table (y over 2)
    find({ label, pressables }) {
      const pad = (low, high) => pressables.find((p) => p.world && p.world[1] < 0.1 && Math.abs(p.world[2] - 1.55) < 0.5 && p.world[0] > low && p.world[0] < high)
      if (label === "rotate") return pad(1, 5)
      if (label === "play") return pad(-5, -1)
      if (label === "deal") return pad(-1, 1)
      if (label === "take") return pressables.find((p) => p.world && p.world[1] > 0.2 && p.world[1] < 0.5 && p.reachable)
      // a card of the hand, once the hand has stopped moving: the cards that leave it (`lastCard` sends them to the discard pile) glide the others to their new places
      if (label === "pick") {
        const cards = pressables.filter((p) => p.world && p.world[1] > 2)
        return still(cards) ? cards.find((p) => p.reachable) : undefined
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
      await turnOf(table, 1)
      await table.rig("beatable")
      const view = (await table.state(1)).view
      const highest = [...view.me.hand].sort((a, b) => b.value - a.value)[0]
      if (!view.me.moves.play.some((option) => option.value === highest.value && option.sizes.includes(1))) throw new Error("the highest card cannot be played alone")
      await settle()
      return record(() => table.act(1, { type: "play", cards: [highest.id] }), { seconds: 6 })
    },
    // the next player is left one card they may play, and plays it: they are out of cards and win their letter tokens, or the round at two players (p. 2)
    async finish({ table, record, settle }) {
      await turnOf(table, 1)
      await table.rig("lastCard")
      const view = (await table.state(1)).view
      const [card] = view.me.hand
      await settle()
      return record(() => table.act(1, { type: "play", cards: [card.id] }), { seconds: 6 })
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
      await turnOf(table, 0)
      await table.rig("nearWin")
      await table.rig("lastCard")
      const view = (await table.state(0)).view
      const [card] = view.me.hand
      await settle()
      return record(() => table.act(0, { type: "play", cards: [card.id] }), { seconds: 14, step: 1.5 })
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
