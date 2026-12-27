// What only Présages knows about its board, for `pnpm check:board omens` (`docs/scripts.md`): the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool does the rest. Plain
// JavaScript, read by Node. The other seats, and the viewer's answers to an effect, are played by the engine's own `turn`.

const viewerPlays = ({ view }) => view.phase.kind === "play" && view.phase.player === view.me?.id && view.phase.front === view.me.id
/** Lets the moment of a turn go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
/** The card the viewer plays: the first allowed, but for the Dream, which has several places to go to */
const plainCard = (view) => view.me.hand.find((card) => view.me.playable.includes(card.id) && card.type !== "dream")

/** The card the plan asked the viewer to pick last, by id: once it is picked, the next press is the place in front of them */
let picked = null

/** Rigs a card into the hand of the player whose turn it is, then plays it */
const effect = (name) => async ({ table, record, settle }) => {
  await table.advance({ until: ({ view }) => view.phase.kind === "play", max: 400, label: "a card to play" })
  await table.rig(name)
  await settle()
  return record(() => table.rig("turn"), { seconds: 6, step: 0.25, lead: 0.2 })
}

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold
  ignoreConsole: [/\[missing/],

  scenes: {
    async turn(table) {
      await table.advance({ until: (state) => viewerPlays(state) && state.view.table.length >= 2, max: 800, label: "the viewer's turn on a bout that has begun" })
      await pause(3000)
    },
  },

  // A card of the hand, which rises, then the place in front of the viewer, where it goes
  presses: {
    expect: ["card", "front"],
    max: 16,
    plan({ state }) {
      if (!viewerPlays(state)) return null
      const card = plainCard(state.view)
      if (!card) return null
      return picked === card.id ? { label: "front" } : { label: "card", local: true }
    },
    // The hand is held in the frame of the camera (y beyond 3), in the order the engine gives it; the place in front of the viewer lies flat in the middle, the nearest of all
    find({ label, pressables, state }) {
      if (label === "front") {
        // the whole table can be pressed too, to let go of the card picked: it is no place to lay it on
        const flat = pressables.filter(({ world, size }) => world && world[1] < 1 && Math.abs(world[0]) < 1 && size[0] < 6)
        return flat.sort((a, b) => b.world[2] - a.world[2])[0]
      }
      const { me } = state.view
      const held = pressables.filter(({ world }) => world && world[1] > 3).sort((a, b) => (a.pixel?.[0] ?? 0) - (b.pixel?.[0] ?? 0))
      const playable = me.hand.filter((card) => me.playable.includes(card.id))
      if (held.length !== playable.length) return undefined
      const card = plainCard(state.view)
      picked = card.id
      return held[playable.indexOf(card)]
    },
  },

  scenarios: {
    // The last card of a bout: the cards stay to be read, then leave or go back to the hands
    async bout({ table, seats, record, settle }) {
      await table.advance({ until: ({ view }) => view.phase.kind === "play" && view.table.length === seats - 1, max: 800, label: "the last card of a bout" })
      await settle()
      return record(() => table.rig("bout"), { seconds: 8, step: 0.25, lead: 0.2 })
    },
    law: effect("law"),
    jealousy: effect("jealousy"),
    wrath: effect("wrath"),
    betrayal: effect("betrayal"),
  },
}

export default config
