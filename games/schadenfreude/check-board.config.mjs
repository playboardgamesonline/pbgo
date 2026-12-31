// What only Schadenfreude knows about its board, for `pnpm check:board schadenfreude` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where. Plain JavaScript, read by Node: no import of the
// game's code. The seats play through the API (`bot`), so that every move is written in the log of the table and the board plays it: a debug command writes nothing to the log.

/** The order the board holds a hand in (`sortedHand` of `scene.tsx`): suit by suit, each from the lowest value, then the Jesters */
const SUITS = ["dagger", "potion", "axe", "helm"]
const rank = (card) => (card.suit === null ? SUITS.length : SUITS.indexOf(card.suit)) * 100 + card.value
const boardOrder = (hand) => [...hand].sort((a, b) => rank(a) - rank(b))

const turnOf = (view) => (view.phase.kind === "play" ? view.phase.player : null)
const seatOf = (table, id) => table.ids.indexOf(id)

/** A seat plays the first card the view lets it play. The clock of the break deals */
function bot({ state }) {
  const { phase, me } = state.view
  return phase.kind === "play" && me?.playable.length ? { type: "play", card: me.playable[0] } : null
}

/** Lets an announcement (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const config = {
  ignoreConsole: [/\[missing/],
  bot,

  // The viewer's turn on a trick that has begun, late enough in the round for piles to lie in front of the players, and a round scored
  scenes: {
    async play(table) {
      await table.advance({
        until: (state) => state.view.phase.kind === "play" && turnOf(state.view) === state.view.me?.id && state.view.trick.length >= 1 && state.view.players[0].cards <= 5,
        max: 2000,
        label: "the viewer's turn on a trick, late in the round",
      })
      await pause(3500)
    },
    async between(table) {
      await table.advance({ until: (state) => state.view.phase.kind === "between" || state.view.phase.kind === "over", max: 3000, label: "a round scored" })
      await pause(6000)
    },
  },

  // A card of the hand is picked, then the trick is pressed: it lies in front of the score track, near the ground
  presses: {
    expect: ["card", "trick"],
    max: 8,
    budgetSeconds: 200,
    async plan({ state, me }) {
      const { view } = state
      if (turnOf(view) !== me) return null
      return picked === state.version ? { label: "trick" } : { label: "card", local: true }
    },
    find({ label, pressables, state }) {
      if (label === "trick") {
        // the widest area near the ground, in front of the score track
        return pressables.filter(({ world }) => world && world[1] < 0.5 && Math.abs(world[0]) < 0.5 && world[2] > 0.5).sort((a, b) => b.size[0] * b.size[2] - a.size[0] * a.size[2])[0]
      }
      const held = pressables.filter(({ world }) => world && world[1] > 3).sort((a, b) => (a.pixel?.[0] ?? 0) - (b.pixel?.[0] ?? 0))
      const playable = boardOrder(state.view.me.hand).filter((card) => state.view.me.playable.includes(card.id))
      if (held.length !== playable.length) return undefined
      picked = state.version
      return held[0]
    },
  },

  scenarios: {
    // another player plays the last card of a trick: the card that takes it is lit, then its winner takes what is theirs
    async trick({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === state.view.players.length - 1 && state.view.players[0].cards <= 9, max: 2000, label: "the last card of a trick, another player's" })
      const state = await table.state(0)
      await settle()
      return record(() => table.play(seatOf(table, turnOf(state.view))), { seconds: 7, step: 0.35, lead: 0.2 })
    },
    // the last card of a round: the points on the plates, the markers that walk, then the break and the next deal
    async scored({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === state.view.players.length - 1 && state.view.players.every((player) => player.cards <= 1), max: 3000, label: "the last card of a round, another player's" })
      const state = await table.state(0)
      await settle()
      return record(() => table.play(seatOf(table, turnOf(state.view))), { seconds: 12, step: 0.8, lead: 0.2 })
    },
  },
}

/** The version of the table at which the viewer's card was picked: the next press is the trick */
let picked = null

export default config
