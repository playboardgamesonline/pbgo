// What only Flip 7: With a Vengeance knows about its board, for `pnpm check:board flip-7-vengeance` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and the cases that the engine's
// debug commands rig. Flip 7's config (`games/flip-7/check-board.config.mjs`), with this game's cards. The tool does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's
// code, since the board's files are TypeScript for the bundler.

/** The view of a seat in a state the tool read */
const seatOf = (state, table, index) => state.view.players.find((player) => player.id === table.ids[index])
const holds = (seat, wanted) => seat.cards.some((card) => wanted(card.type))
const isNumber = (type) => type.startsWith("number-")
/** The player whose line holds the card `id` (a view lists the cards a Swap may exchange, not the line each is in) */
const ownerOf = (view, id) => view.players.find((player) => player.cards.some((card) => card.id === id))?.id

/** The two cards a Swap exchanges: the first it may, and the first of another line */
const swapOf = (view, cards) => {
  const first = cards[0]
  return [first, cards.find((id) => ownerOf(view, id) !== ownerOf(view, first))]
}

/**
 * What a seat does on its move: stays once it holds `stayAt` cards (it can only stay with one, and never with The Zero), plays the card it holds on the first player who can get it, takes, discards or swaps the first cards it may, and deals a round
 * that ended with no clock (a debug command's). The clock of the break deals every other round: nobody is waited for meanwhile, and the tool waits for it
 */
function player({ state, me }, stayAt = 2) {
  const { phase, players } = state.view
  if (phase.kind === "between") return { type: "deal" }
  if (phase.kind === "target") return { type: "target", target: phase.targets[0] }
  if (phase.kind === "steal") return { type: "steal", card: phase.cards[0] }
  if (phase.kind === "discard") return { type: "discard", card: phase.cards[0] }
  if (phase.kind === "swap") return { type: "swap", cards: swapOf(state.view, phase.cards) }
  const mine = players.find((seat) => seat.id === me)
  return { type: phase.canStay && mine.cards.length >= stayAt ? "stay" : "hit" }
}
/** A quicker table: a round ends sooner */
const quick = (context) => player(context, 1)

const viewerTurn = (state, who) => who === 0 && state.view.phase.kind === "turn"
/** Lets the announcement of a round or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
/** Plays the table on until it is the turn of a seat (to hit or stay) */
const atTurn = (table, seat) => table.advance({ until: (state, who) => who === seat && state.view.phase.kind === "turn", label: `the turn of ${table.names[seat]}` })

/** The card a press of the viewer chose among the cards that can be chosen: the plan of the presses keeps the first card of a Swap, picked with a press that changes nothing on the server */
let swapPicked = null

/**
 * Seat 1 draws the card a debug command put on top of the draw pile, and the case records what that seat does with it: where it plays it (`act`), from the state that waits for it. A card that the engine played by itself (one possible answer)
 * leaves nothing to record: the case says so
 */
async function drawAndPlay({ table, record, settle }, rig, act, seconds = 7) {
  await atTurn(table, 1)
  await table.rig(rig)
  await table.act(1, { type: "hit" })
  await settle()
  const state = await table.state(1)
  if (table.waitedFor(state) !== 1 || state.view.phase.kind === "turn") throw new Error(`${rig}: the card was played by the engine at once, nothing was left to choose`)
  return record(() => table.act(1, act(state)), { seconds })
}

/** Seat 1 and the last seat are the two opponents the cases are played with; the viewer is seat 0 */
const config = {
  // a long game, so that no case ends it
  options: { targetScore: 500 },
  bot: player,
  // the platform logs `[missing: <key>]` for every word the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],

  // The situations the windows are photographed in: the viewer's turn with a card or two on every line, the break between two rounds (the ring of the banner counting it down), and the viewer holding a card to play on a player (every seat that
  // can get it is pressable)
  scenes: {
    async turn(table) {
      for (let round = 0; round < 2; round++) {
        await table.advance({ until: viewerTurn, label: "the viewer's turn" })
        await table.act(0, { type: "hit" })
      }
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
    },
    async between(table) {
      await table.advance({ until: (state) => state.view.phase.kind === "between", bot: quick, label: "the end of a round" })
      await pause(2000)
    },
    async target(table) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      await table.rig("flipFourOnTop")
      await table.act(0, { type: "hit" })
      await pause(4000)
    },
  },

  // What the viewer presses, in the order the game offers it: the draw pile (hit), the area of a seat to play a card on (the first hit is rigged to turn a Just One More over), the cards a Steal, a Discard and a Swap can reach (rigged in turn), and
  // Stay, on the table at the right of the viewer's own cards. Everything else the viewer does is played through the API, to come to the next of these; the clock of the break deals the next round
  presses: {
    expect: ["hit", "target", "steal", "discard", "swap", "stay"],
    max: 50,
    budgetSeconds: 240,
    bot: quick,
    plan({ state, me, exercised }) {
      const { phase, players } = state.view
      const mine = players.find((seat) => seat.id === me)
      if (phase.kind === "turn" && phase.player === me) {
        if (!exercised.has("hit")) return { label: "hit", prepare: (table) => table.rig("justOneMoreOnTop") }
        if (!exercised.has("steal")) return { label: "hit", prepare: (table) => table.rig("stealOnTop") }
        if (!exercised.has("discard")) return { label: "hit", prepare: (table) => table.rig("discardOnTop") }
        if (!exercised.has("swap")) return { label: "hit", prepare: (table) => table.rig("swapOnTop") }
        if (exercised.has("stay")) return null
        return phase.canStay && mine.cards.length >= 2 ? { label: "stay" } : { label: "hit" }
      }
      if (phase.player !== me) return null
      // a Steal the viewer can use takes a card of another line in one press; any other card goes to the first seat the board offers
      if (phase.kind === "target") return { label: phase.cards.length > 0 ? "steal" : "target" }
      if (phase.kind === "steal") return { label: "steal" }
      if (phase.kind === "discard") return { label: "discard" }
      if (phase.kind === "swap") {
        if (swapPicked !== state.version) {
          swapPicked = state.version
          return { label: "swapFirst", local: true }
        }
        return { label: "swap" }
      }
      return null
    },
    // Where the controls lie, from what the board offers: the draw pile left of the middle (x about -1.95, or -1 while the discard pile is empty), at the z of the piles (`pilesZ`); Stay, a disc in the plane of the table at the
    // right of the viewer's cards; the areas of the seats, invisible planes a card's height above the table and larger than a card; the cards that can be chosen, lying on the table
    find({ label, pressables }) {
      const world = (pressable) => pressable.world
      // a card, which has a thickness: neither the plane under the whole table that takes a tap beside everything, nor the one over a name a Steal is given to
      const onTable = (pressable) => world(pressable) && world(pressable)[1] < 0.3 && (pressable.size?.[1] ?? 0) > 0.002 && pressable.reachable
      const area = (pressable) => world(pressable) && world(pressable)[1] > 0.3 && world(pressable)[1] < 0.5 && Math.max(pressable.size?.[0] ?? 0, pressable.size?.[2] ?? 0) > 1.4 && pressable.reachable
      // the top card of the draw pile, which stands as high as the pile is thick, or the word over it
      if (label === "hit") return pressables.find((pressable) => world(pressable) && pressable.reachable && world(pressable)[1] < 2 && world(pressable)[0] < -0.4 && Math.abs(world(pressable)[2] - 0.35) < 1.6)
      if (label === "stay") return pressables.find((pressable) => world(pressable) && pressable.reachable && world(pressable)[2] > 4 && world(pressable)[0] > 0.4 && world(pressable)[1] < 0.2)
      if (label === "target") return pressables.find(area)
      // a card that can be chosen: a Steal takes from another line, a Discard and a Swap from any; the second card of a Swap is the lowest, since the first stands picked, lifted, and takes a press too (it puts it back)
      const cards = pressables.filter(onTable)
      if (label === "swap") return cards.sort((a, b) => world(a)[1] - world(b)[1])[0]
      if (label === "steal" || label === "discard" || label === "swapFirst") return cards[0]
      return undefined
    },
  },

  // The cases of the Rig the deck folder of the debug panel, each recorded as frames
  scenarios: {
    // Ben draws a Flip Four and plays it on the last player, who flips four cards
    flipfour: (context) => drawAndPlay(context, "flipFourOnTop", (state) => ({ type: "target", target: state.view.phase.targets.at(-1) }), 9),
    // Ben draws a Just One More and plays it on the last player, who takes one card and stays
    justonemore: (context) => drawAndPlay(context, "justOneMoreOnTop", (state) => ({ type: "target", target: state.view.phase.targets.at(-1) })),
    // Ben draws a −N or the ÷2 and plays it on the last player: it goes on the right of their Number cards, a little apart, in the same row, and their plate stays where it is
    modifier: (context) => drawAndPlay(context, "divideOnTop", (state) => ({ type: "target", target: state.view.phase.targets.at(-1) })),
    // Ben draws a Steal and plays it on himself, then takes the first card he may from another line
    async steal(context) {
      const { table, record, settle } = context
      await atTurn(table, 1)
      await table.rig("stealOnTop")
      await table.act(1, { type: "hit" })
      let state = await table.state(1)
      if (state.view.phase.kind === "target") {
        await table.act(1, { type: "target", target: state.view.phase.targets.includes(table.ids[1]) ? table.ids[1] : state.view.phase.targets[0] })
        state = await table.state(1)
      }
      await settle()
      const waited = table.waitedFor(state)
      if (state.view.phase.kind !== "steal") throw new Error("stealOnTop: the Steal was played by the engine at once")
      return record(() => table.act(waited, { type: "steal", card: state.view.phase.cards[0] }), { seconds: 6 })
    },
    // Ben draws a Swap and exchanges a card of one line with a card of another
    swap: (context) => drawAndPlay(context, "swapOnTop", (state) => ({ type: "swap", cards: swapOf(state.view, state.view.phase.cards) })),
    // Ben draws a Discard and sends a card of a line to the discard pile
    discard: (context) => drawAndPlay(context, "discardOnTop", (state) => ({ type: "discard", card: state.view.phase.cards.at(-1) })),
    // Ben draws the Unlucky 7: the other cards of his line go to the discard pile
    async unlucky7({ table, record, settle }) {
      for (let tries = 0; tries < 8; tries++) {
        const state = await atTurn(table, 1)
        if (holds(seatOf(state, table, 1), isNumber)) break
        await table.act(1, { type: "hit" })
      }
      await table.rig("unlucky7OnTop")
      await settle()
      return record(() => table.act(1, { type: "hit" }), { seconds: 6 })
    },
    // the last player holds a number and draws one they hold: bust, the line turned face down under the BUST! stamp
    async bust({ table, seats, record, settle }) {
      const last = seats - 1
      for (let tries = 0; tries < 8; tries++) {
        const state = await atTurn(table, last)
        if (holds(seatOf(state, table, last), isNumber)) break
        await table.act(last, { type: "hit" })
      }
      await table.rig("bustOnTop")
      await settle()
      return record(() => table.act(last, { type: "hit" }), { seconds: 6 })
    },
    // Ben holds six numbers and draws a seventh: Flip 7, the round ends at once
    async flip7({ table, record, settle }) {
      await atTurn(table, 1)
      await table.rig("flip7")
      await settle()
      return record(() => table.act(1, { type: "hit" }), { seconds: 9 })
    },
  },
}

export default config
