// What only Skull knows about its board, for `pnpm check:board skull` (`docs/scripts.md`): the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool does the rest. Plain
// JavaScript, read by Node: no import of the game's code. The bids and the pass are buttons of the page, so they are played through the API.

/** Lets the announcement of a round or of the viewer's turn go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const mine = ({ view }) => view.moves
const stageIs = (kind) => (state, who) => who === 0 && state.view.stage === kind

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold
  ignoreConsole: [/\[missing/],

  // The viewer lays a disc; the numbers of the bidding over the table; the mats a challenger may press; the disc to give up
  scenes: {
    async place(table) {
      await table.advance({ until: stageIs("turn"), max: 1500, label: "the viewer's turn" })
      await pause(3000)
    },
    async bid(table) {
      await table.advance({ until: stageIs("bid"), max: 1500, label: "the viewer's bid" })
      await pause(3000)
    },
    // Rigged: at a small table a whole game can end before the viewer holds a challenge
    async challenge(table) {
      await table.rig("challenge")
      await pause(3000)
    },
  },

  presses: {
    expect: ["disc"],
    max: 8,
    plan({ state }) {
      const moves = mine(state)
      if (!moves) return null
      if (moves.place) return { label: "disc" }
      // One's own discs turn over by themselves
      return moves.flip.length > 0 && !moves.flip.includes(state.view.me.id) ? { label: "mat" } : null
    },
    // The discs of the hand are held at the foot of the screen, in the frame of the camera; the mats lie on the table
    find({ label, pressables }) {
      const held = ({ world }) => world && world[1] > 3
      return pressables.find((each) => (label === "disc" ? held(each) : each.world && !held(each)))
    },
  },

  scenarios: {
    // a challenger turns the discs over
    async challenge({ table, record, settle }) {
      await table.rig("challenge")
      await settle()
      return record(() => table.rig("turn"), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // a challenger who turned their own skull over gives a disc up, and the table swallows it
    async ownSkull({ table, record, settle }) {
      await table.rig("ownSkull")
      await settle()
      return record(() => table.rig("turn"), { seconds: 5, step: 0.25, lead: 0.2 })
    },
  },
}

export default config
