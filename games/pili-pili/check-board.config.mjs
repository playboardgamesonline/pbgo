// What only Pili Pili knows about its board, for `pnpm check:board pili-pili` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool
// does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler. The bet is a row of buttons of the page, not of the table, so it
// is played through the API; a debug command writes nothing to the log.

/** How a seat plays, through the API: the first bet allowed, the first card it may play (the Joker at its strongest), the first cards to pass or give, and the next player for a partner or a swap */
function bot({ state, me }) {
  const { phase, me: mine, players } = state.view
  if (!mine) return null
  const other = players.find((player) => player.id !== me)?.id
  const cards = mine.hand.map((card) => card.id)
  if (phase.kind === "bet") return { type: "bet", amount: phase.allowed[0] }
  if (phase.kind === "pass") return { type: "pass", cards: cards.slice(0, phase.count) }
  if (phase.kind === "partner") return { type: "partner", target: other }
  if (phase.kind === "pick") return { type: "swap", target: other }
  if (phase.kind === "give") return { type: "give", card: cards[0] }
  if (phase.kind === "play") {
    const card = mine.playable[0] ?? cards[0]
    const type = mine.hand.find((held) => held.id === card)?.type
    // a card held face down may be the Joker: it says its value, as the board does
    return type === "joker" || type === null ? { type: "play", card, value: 56 } : { type: "play", card }
  }
  if (phase.kind === "between") return { type: "deal" }
  return null
}

const viewerPlays = (state) => state.view.phase.kind === "play" && state.view.phase.player === state.view.me?.id
/** Lets the announcement of a round or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
/** The numbered card the viewer plays: the first the board holds that needs no window */
const plainCard = (view) => view.me.hand.find((card) => view.me.playable.includes(card.id) && card.type !== "joker" && card.type !== null)

/** The card the plan asked the viewer to pick last, by id: once it is picked, the next press is the trick */
let picked = null

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold
  ignoreConsole: [/\[missing/],
  bot,

  // The situations the windows are photographed in: the viewer's bet (the row of numbers at the top), the viewer's turn on a trick that has begun, and a player to choose, whose light goes round every hand
  scenes: {
    async bet(table) {
      await table.advance({ until: (state, who) => who === 0 && state.view.phase.kind === "bet", max: 1500, label: "the viewer's bet" })
      await pause(3000)
    },
    async trick(table) {
      await table.rig("noMission")
      await table.advance({ until: (state) => viewerPlays(state) && state.view.trick.length >= 1, max: 1500, label: "the viewer's turn on a trick" })
      await pause(3000)
    },
    async partner(table) {
      await table.rig("partner")
      await table.advance({ until: (state) => state.view.phase.kind === "partner", max: 1500, label: "a partner to choose" })
      await pause(3000)
    },
  },

  // What the viewer presses, in the order the game offers it: a card of the hand, which rises (the table does not move), then the trick, where it goes. Everything else is played through the API
  presses: {
    expect: ["card", "trick"],
    max: 20,
    plan({ state }) {
      const { view } = state
      if (!viewerPlays(state)) return null
      const card = plainCard(view)
      if (!card) return null
      return picked === card.id ? { label: "trick" } : { label: "card", local: true }
    },
    // The cards of the hand are held at the bottom of the screen, in the frame of the camera (y beyond 3), in the order the engine gives them, those that can be played alone being pressable; the area of the trick lies flat in the middle of the table, nearer than
    // the Mission card, which can be pressed too
    find({ label, pressables, state }) {
      const { me } = state.view
      if (label === "trick") {
        const middle = pressables.filter(({ world }) => world && world[1] < 1 && Math.abs(world[0]) < 0.6 && world[2] > -0.6 && world[2] < 1.4)
        return middle.sort((a, b) => b.world[2] - a.world[2])[0]
      }
      const held = pressables.filter(({ world }) => world && world[1] > 3).sort((a, b) => (a.pixel?.[0] ?? 0) - (b.pixel?.[0] ?? 0))
      const playable = me.hand.filter((card) => me.playable.includes(card.id))
      if (held.length !== playable.length) return undefined
      const card = plainCard(state.view)
      picked = card.id
      return held[playable.indexOf(card)]
    },
  },

  // The cases of the board, each recorded as frames
  scenarios: {
    // another player plays the last card of a trick, which lies whole in the middle a while
    async trick({ table, seats, record, settle }) {
      await table.rig("noMission")
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === seats - 1, max: 1500, label: "the last card of a trick, another player's" })
      const seat = table.ids.indexOf((await table.state(0)).view.phase.player)
      await settle()
      return record(() => table.play(seat), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // the cards passed to the next player, all at once with the last choice
    async pass({ table, seats, record, settle }) {
      await table.rig("passTwo")
      await table.advance({ until: (state) => state.view.phase.kind === "pass", max: 1500, label: "the cards to pass" })
      for (let seat = 0; seat < seats - 1; seat++) await table.play(seat)
      await settle()
      return record(() => table.play(seats - 1), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // every player plays at once: the cards turn over together
    async together({ table, seats, record, settle }) {
      await table.rig("together")
      await table.advance({ until: (state) => state.view.phase.kind === "play", max: 1500, label: "a trick played together" })
      for (let seat = 0; seat < seats - 1; seat++) await table.play(seat)
      await settle()
      return record(() => table.play(seats - 1), { seconds: 7, step: 0.25, lead: 0.2 })
    },
  },
}

export default config
