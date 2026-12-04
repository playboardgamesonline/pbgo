// What only Trio knows about its board, for `pnpm check:board trio` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool does the rest (seats,
// windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler. The seats play through the API (`bot`), so that every move is written in the log of the
// table and the board plays it (a turn that fails keeps its cards on show, a trio goes to the player who won it): a debug command writes nothing to the log.

/** The state is the view the viewer reads; `who` is the seat the game waits for (-1: nobody) */
const viewerTurn = (state, who) => who === 0 && state.view.results === null
/** The player of the turn has revealed a card and the turn goes on */
const midTurn = (state) => state.view.shown.length > 0 && state.view.results === null
/** Every player of the table has won a trio */
const everyTrio = (state) => state.view.players.every((player) => player.trios.length > 0)

/** A face-down place of the middle, the first one */
const facedown = (view) => view.middle.findIndex((slot) => slot !== null && slot.face === null)

/**
 * How a seat plays, through the API, one card at a time, as a player who remembers nothing: their own lowest card while their hand holds one, else the first face-down card of the middle, else the lowest card of the first other hand that holds one. A turn so
 * fails often (two different numbers), which is what the board has to show most
 */
function bot({ state, me }) {
  const { view } = state
  const mine = view.players.find((player) => player.id === me)
  if (mine && mine.cards > 0) return { type: "reveal", target: me, end: "lowest" }
  const place = facedown(view)
  if (place >= 0) return { type: "reveal", place }
  const other = view.players.find((player) => player.id !== me && player.cards > 0)
  return other ? { type: "reveal", target: other.id, end: "lowest" } : null
}

// --- Seeing through the hands: each seat reads its own hand, so the script, which sits at every seat, knows every hand (never the middle). It is how a turn that fails, or a trio, is brought about on purpose

/** Every hand of the table, by player id, lowest first, as each seat reads its own */
async function handsOf(table) {
  const hands = new Map()
  for (let seat = 0; seat < table.seats; seat++) {
    const state = await table.state(seat)
    const me = state.view.players.find((player) => player.id === table.ids[seat])
    hands.set(table.ids[seat], (me?.hand ?? []).map((face) => face.number))
  }
  return hands
}

/** The numbers of the cards of the middle the table has seen, by place: a card revealed shows its number until it is turned back (the view's `shown`, and `missed` for a turn that failed) */
function learnMiddle(known, view) {
  for (const card of [...view.shown, ...view.missed]) if ("place" in card.from) known.set(card.from.place, card.card.number)
}

/**
 * Three reveals that make a trio: from the ends of the hands, the cards of a hand coming out one by one at an end, and from the places of the middle whose card the table has seen and which lie face down again; null when no number has three copies in
 * reach. The reveals from the middle come first, so that the last card, the one recorded, comes from a hand when it can
 */
function trioPlan(hands, known = new Map(), view = null) {
  for (let number = 1; number <= 12; number++) {
    const plan = []
    if (view) for (const [place, seen] of known) if (seen === number && view.middle[place] !== null && view.middle[place]?.face === null && plan.length < 3) plan.push({ place })
    for (const [id, hand] of hands) {
      let low = 0
      while (low < hand.length && hand[low] === number && plan.length < 3) {
        plan.push({ target: id, end: "lowest" })
        low++
      }
      let high = hand.length - 1
      while (high >= low && hand[high] === number && plan.length < 3) {
        plan.push({ target: id, end: "highest" })
        high--
      }
    }
    if (plan.length === 3) return plan
  }
  return null
}

/** Two reveals from the ends of two hands that hold two different numbers there: a turn that fails on its second card */
function missPlan(hands) {
  const ends = [...hands].filter(([, hand]) => hand.length > 0)
  for (const [a, handA] of ends) for (const [b, handB] of ends) if (a !== b && handA[0] !== handB[0]) return [{ target: a, end: "lowest" }, { target: b, end: "lowest" }]
  return null
}

/** Lets an announcement (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],
  bot,

  // The situations the windows are photographed in: a table where everybody has won a trio (the rows of the lines filled), the viewer's turn, and an opponent's turn under way with a card on show in front of them
  scenes: {
    // the engine's rig deals the cards again so that every player wins a trio in turn: it needs a game where no trio is won yet and no card is on show (a turn that failed leaves its cards on the table until the next reveal), which the start of the game is
    async trios(table) {
      await table.rig("trios")
      await table.advance({ until: (state) => everyTrio(state), max: 5, label: "a trio won by everybody" })
      await pause(2500)
    },
    async turn(table) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      await pause(2500)
    },
    async revealed(table) {
      await table.advance({ until: (state, who) => who > 0 && midTurn(state), max: 300, label: "an opponent's turn under way" })
      await pause(1500)
    },
  },

  // What the viewer presses, in the order the game offers it: a card of the middle, then the two ends of their own hand, then an end of an opponent's hand. A press reveals one card: the table moves at every press. Everything else is played through the API
  presses: {
    expect: ["middle", "own", "other"],
    max: 40,
    budgetSeconds: 300,
    plan({ state, me, exercised }) {
      const { view } = state
      if (view.turn !== me || view.results !== null) return null
      if (!exercised.has("middle") && facedown(view) >= 0) return { label: "middle" }
      const mine = view.players.find((player) => player.id === me)
      if (!exercised.has("own") && mine && mine.cards > 0) return { label: "own" }
      if (!exercised.has("other") && view.players.some((player) => player.id !== me && player.cards > 0)) return { label: "other" }
      return null
    },
    // Where the controls lie, from what the board offers (every card takes the pointer, the ones that can be pressed and the ones that are only read, so the controls are told apart by where they lie): the cards of the middle lie flat on the bare table round
    // its middle (low, |x| within 3, z between -3 and 2), in rows from the far one, each from the left, a card for each place that is not empty, of which the face-down ones are pressed; the cards of the viewer's hand are held at the bottom left of the screen
    // in the frame of the camera (so far above the table, y beyond 3), the lowest on the left; the two ends of an opponent's hand are pressed through the areas over the two halves of the fan, invisible planes at their seat
    find({ label, pressables, state }) {
      const world = (pressable) => pressable.world
      const reachable = pressables.filter((pressable) => world(pressable) && pressable.reachable !== false)
      if (label === "middle") {
        const cards = pressables.filter((pressable) => world(pressable) && !/Mesh$/.test(pressable.path ?? "") && world(pressable)[1] < 0.2 && Math.abs(world(pressable)[0]) < 3 && world(pressable)[2] > -3 && world(pressable)[2] < 2)
        const places = state.view.middle.flatMap((slot, place) => (slot === null ? [] : [{ place, down: slot.face === null }]))
        if (cards.length !== places.length) return undefined
        // the rows from the far one, each from the left: the order of the places
        const ordered = [...cards].sort((a, b) => (Math.abs(world(a)[2] - world(b)[2]) > 0.3 ? world(a)[2] - world(b)[2] : world(a)[0] - world(b)[0]))
        const index = places.findIndex((place) => place.down)
        const card = index < 0 ? undefined : ordered[index]
        return card && card.reachable !== false ? card : undefined
      }
      if (label === "own") return reachable.filter((pressable) => world(pressable)[1] > 3).sort((a, b) => world(a)[0] - world(b)[0])[0]
      if (label === "other") {
        // the areas over the two halves of an opponent's fan, which take the press of its two ends: invisible planes (a mesh, where a card is a group) at a seat, far from the middle
        return reachable.find((pressable) => /Mesh$/.test(pressable.path ?? "") && Math.hypot(world(pressable)[0], world(pressable)[2]) > 2.5)
      }
      return undefined
    },
  },

  // The moves that tell something, each recorded as frames, closer together than the tool's half a second: a card flies or turns over in under one
  scenarios: {
    // an opponent's turn that fails on its second card: both cards stay face up about two seconds (reading 6), then go back to their hands
    async miss({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.shown.length === 0, max: 300, label: "an opponent's turn begins" })
      const state = await table.state(0)
      const who = table.waitedFor(state)
      const plan = missPlan(await handsOf(table))
      if (!plan) throw new Error("no two hands with two different numbers at their low ends")
      await table.act(who, { type: "reveal", ...plan[0] })
      await settle()
      return record(() => table.act(who, { type: "reveal", ...plan[1] }), { seconds: 5, step: 0.45, lead: 0.2 })
    },
    // a card of the middle turned over by an opponent, then a turn that fails on it
    async middle({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.shown.length === 0 && facedown(state.view) >= 0, max: 300, label: "an opponent's turn begins, a card face down in the middle" })
      const state = await table.state(0)
      const who = table.waitedFor(state)
      await settle()
      return record(() => table.act(who, { type: "reveal", place: facedown(state.view) }), { seconds: 2.5, step: 0.15, lead: 0.2 })
    },
    // a trio: its three cards stay on show a moment, then go to the player who won it. The script brings it about: it knows every hand (each seat reads its own) and learns the cards of the middle as the players of the turn reveal the ones it has not seen, until
    // three copies of a number are in reach
    async trio({ table, record, settle }) {
      const known = new Map()
      for (let tries = 0; tries < 40; tries++) {
        const state = await table.advance({ until: (s, who) => who >= 0 && s.view.shown.length === 0, max: 300, label: "a turn begins" })
        learnMiddle(known, state.view)
        const who = table.waitedFor(state)
        const plan = trioPlan(await handsOf(table), known, state.view)
        if (plan) {
          await table.act(who, { type: "reveal", ...plan[0] })
          await table.act(who, { type: "reveal", ...plan[1] })
          await settle()
          return record(() => table.act(who, { type: "reveal", ...plan[2] }), { seconds: 5, step: 0.38, lead: 0.2 })
        }
        // reveal the cards of the middle the table has not seen yet, one after the other, while the turn goes on
        for (let reveal = 0; reveal < 3; reveal++) {
          const now = await table.state(0)
          if (table.waitedFor(now) !== who || now.view.results !== null) break
          learnMiddle(known, now.view)
          const place = now.view.middle.findIndex((slot, i) => slot !== null && slot.face === null && !known.has(i))
          if (place < 0) {
            await table.play(who)
            break
          }
          await table.act(who, { type: "reveal", place })
          learnMiddle(known, (await table.state(0)).view)
        }
      }
      throw new Error("no trio in reach in 40 turns")
    },
  },
}

export default config
