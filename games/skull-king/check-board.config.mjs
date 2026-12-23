// What only Skull King knows about its board, for `pnpm check:board skull-king` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig.
// The tool does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler. The seats play through the API (`bot`), as the engine
// plays for an absent player, so that every move is written in the log of the table and the board plays it: a debug command writes nothing to the log.

/** The order the board holds a hand in (`sortedHand` of `scene.tsx`): suit by suit, each by its numbers, then the special cards, the weakest first */
const SUITS = ["parrot", "map", "chest", "jolly-roger"]
const SPECIALS = ["escape", "tigress", "mermaid-alyra", "mermaid-sirena", "pirate-rosie", "pirate-bendt", "pirate-rascal", "pirate-juanita", "pirate-harry", "skull-king"]
const rank = (face) => {
  const match = /^(parrot|map|chest|jolly-roger)-(\d+)$/.exec(face.type)
  return match ? SUITS.indexOf(match[1]) * 100 + Number(match[2]) : 1000 + SPECIALS.indexOf(face.type)
}
const boardOrder = (hand) => [...hand].sort((a, b) => rank(a) - rank(b) || a.id - b.id)

/** The player the game waits for alone, by id: who plays a card, or deals between two rounds */
const turnOf = (view) => (view.phase.kind === "play" ? view.phase.player : view.phase.kind === "between" ? view.phase.dealer : null)
/** The cards played to the trick going on, and how many a trick has: one per player, and Graybeard's ghost's at two */
const handsOf = (view) => view.players.length + (view.ghost ? 1 : 0)

/**
 * How a seat plays, through the API: bids one trick (none can be bid in a round of one card, where a bid of one is still allowed: the board offers 0 to the cards dealt), plays the first card the view lets it play, the Tigress as an Escape, and deals when the deal is
 * its own. The engine's `autoPlayFor` would do as well; this one is plain and quick
 */
function bot({ state }) {
  const { phase, me, cards } = state.view
  if (phase.kind === "bid") return me && me.bid === null ? { type: "bid", amount: Math.min(1, cards) } : null
  if (phase.kind === "play") {
    const card = me.playable[0]
    const face = me.hand.find((held) => held.id === card)
    return face.type === "tigress" ? { type: "play", card, as: "escape" } : { type: "play", card }
  }
  if (phase.kind === "between") return { type: "deal" }
  return null
}

/** Lets the announcement of a round, of the bids shown or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The seat of a player at the table of the check, by id */
const seatOf = (table, id) => table.ids.indexOf(id)

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],
  bot,

  // The situations the windows are photographed in: the viewer's bid in a round of five cards or more (two bid cards across the middle), the viewer's turn on a trick that has begun (the lead suit in the middle), and a round scored, which another player deals
  scenes: {
    async bid(table) {
      await table.advance({ until: (state) => state.view.phase.kind === "bid" && state.view.cards >= 5 && state.view.me?.bid === null, max: 2000, label: "the viewer's bid in a round of five cards" })
      await pause(2500)
    },
    async play(table) {
      await table.advance({ until: (state) => state.view.phase.kind === "play" && turnOf(state.view) === state.view.me?.id && state.view.trick.length >= 1 && state.view.cards >= 3, max: 2000, label: "the viewer's turn on a trick" })
      await pause(2500)
    },
    async between(table) {
      await table.advance({ until: (state) => state.view.phase.kind === "between" && turnOf(state.view) !== state.view.me?.id, max: 3000, label: "a round scored, another player to deal" })
      await pause(3000)
    },
  },

  // What the viewer presses, in the order the game offers it: a number of the bid cards across the middle (the top one of the 0–4, a bid of 0), a card of the hand to play, and once the Tigress (rigged into the hand: `tigressInHand`), which is picked and
  // then played with the button beside the hand that says what she is (`declare`: As an Escape, the lower). The deal is the board's own, after a pause: nothing to press. Everything else is played through the API
  presses: {
    expect: ["bid", "card", "tigress", "declare"],
    max: 40,
    budgetSeconds: 360,
    async plan({ state, me, table, exercised }) {
      const { view } = state
      if (view.phase.kind === "bid") return view.me?.bid === null ? { label: "bid" } : null
      if (view.phase.kind !== "play" || turnOf(view) !== me) return null
      const playableOf = (seen) => seen.me.hand.filter((face) => seen.me.playable.includes(face.id))
      const other = playableOf(view).some((face) => face.type !== "tigress")
      // a card first, the first the board holds that is not the Tigress
      if (!exercised.has("card") && other) return { label: "card" }
      // then the Tigress: picked, a press that changes what the board offers and not the table, then the button that says she is an Escape. She is rigged into the hand when it holds none (`tigressInHand` gives her to the
      // player of the turn), which cannot be done when she was played this round, or lies in another hand while this one holds no special card to give for her: a card is played then, and the next turn tries again
      if (!exercised.has("declare")) {
        let tigress = playableOf(view).find((face) => face.type === "tigress")
        if (tigress && picked === tigress.id) return { label: "declare" }
        if (!tigress) {
          await table.rig("tigressInHand")
          const rigged = (await table.state(0)).view
          tigress = rigged.me ? playableOf(rigged).find((face) => face.type === "tigress") : undefined
        }
        if (tigress) return { label: "tigress", local: true }
      }
      return other ? { label: "card" } : null
    },
    // Where the controls lie, from what the board offers: the numbers of the bid cards, invisible areas a hair above the cards across the middle (y under 0.1); the cards of the hand, held at the bottom left of the screen in the frame of the camera (y beyond
    // 3), the ones that can be played and nothing else being pressable on the viewer's turn; and the two buttons of the Tigress, held right of the hand, the two rightmost of what the hand's frame holds, As an Escape the lower on the screen
    find({ label, pressables, state }) {
      const world = (pressable) => pressable.world
      if (label === "bid") {
        const bands = pressables.filter((pressable) => world(pressable) && world(pressable)[1] < 0.1 && Math.abs(world(pressable)[0]) < 4 && Math.abs(world(pressable)[2] + 0.6) < 2.5)
        bands.sort((a, b) => world(a)[0] - world(b)[0] || world(a)[2] - world(b)[2])
        // the numbers lie one under the other; cards side by side are the last trick of the round before, which the board has not cleared yet
        const numbers = bands.filter((band) => Math.abs(world(band)[0] - world(bands[0])[0]) < 0.05)
        if (numbers.length < Math.min(4, state.view.cards) + 1) return undefined
        // the top number of the leftmost card: 0
        return numbers[0]
      }
      const held = pressables.filter((pressable) => world(pressable) && world(pressable)[1] > 3).sort((a, b) => (a.pixel?.[0] ?? 0) - (b.pixel?.[0] ?? 0))
      const { me } = state.view
      if (label === "declare") {
        const buttons = held.slice(-2)
        if (buttons.length < 2) return undefined
        return buttons.sort((a, b) => (b.pixel?.[1] ?? 0) - (a.pixel?.[1] ?? 0))[0]
      }
      const playable = boardOrder(me.hand).filter((face) => me.playable.includes(face.id))
      if (held.length !== playable.length) return undefined
      const index = label === "tigress" ? playable.findIndex((face) => face.type === "tigress") : playable.findIndex((face) => face.type !== "tigress")
      if (index < 0) return undefined
      if (label === "tigress") picked = playable[index].id
      return held[index]
    },
  },

  // The cases of the board, each recorded as frames, closer together than the tool's half a second, since a card flies in under one (nine frames, `step` apart: the gather's are wider, the trick that lay won lingering, flying, then the lead coming)
  scenarios: {
    // the last bid is in: every bid card turns over together, and the bids are shown (p. 6)
    async reveal({ table, record, settle }) {
      await table.advance({ until: (state) => state.view.phase.kind === "bid" && state.view.cards >= 2, max: 2000, label: "the bids of a round of two cards" })
      for (let seat = 0; seat < table.seats - 1; seat++) await table.act(seat, { type: "bid", amount: 1 })
      await settle()
      return record(() => table.act(table.seats - 1, { type: "bid", amount: 0 }), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // another player plays the last card of a trick: it flies from their hand, and the trick won stays whole in the middle a while (at two players, Graybeard's ghost may win it and lead the next at once: then it is gathered first)
    async trick({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === handsOf(state.view) - 1 && state.view.cards >= 2, max: 2000, label: "the last card of a trick, another player's" })
      const state = await table.state(0)
      await settle()
      return record(() => table.play(seatOf(table, turnOf(state.view))), { seconds: 7, step: 0.25, lead: 0.2 })
    },
    // the winner of a trick, another player, leads the next one: the trick that lay won in the middle stays a moment, goes to their row of tricks, then their card comes
    async gather({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === 0 && state.view.lastTrick !== null, max: 2000, label: "a trick won lying in the middle, another player to lead" })
      const state = await table.state(0)
      await settle()
      return record(() => table.play(seatOf(table, turnOf(state.view))), { seconds: 6, step: 0.4, lead: 0.2 })
    },
    // the last card of a round: the trick won, the round scored, the cards that earned a bonus come up on the rows of tricks and the points of the round on the plates
    async scored({ table, record, settle }) {
      await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.trick.length === handsOf(state.view) - 1 && state.view.players.every((player) => player.cards <= 1), max: 3000, label: "the last card of a round, another player's" })
      const state = await table.state(0)
      await settle()
      return record(() => table.play(seatOf(table, turnOf(state.view))), { seconds: 8, step: 0.25, lead: 0.2 })
    },
    // the clock of the break deals the next round: what lay on the table goes back and the hands come in
    async deal({ table, record, settle }) {
      await table.advance({ until: (state) => state.view.phase.kind === "between" && turnOf(state.view) !== state.view.me?.id, max: 3000, label: "a round scored, another player to deal" })
      await settle()
      return record(() => table.advance({ until: (state) => state.view.phase.kind === "bid", label: "the next round, dealt by the clock of the break" }), { seconds: 12, step: 0.4, lead: 0.2 })
    },
    // the Tigress, given to the player of the turn and played as a Pirate (p. 10). The rig cannot give her when she was played this round, or lies in another hand while this one holds no special card to give for her: that turn
    // is played then, and the next one tried
    async tigress({ table, record, settle }) {
      for (let tries = 0; tries < 20; tries++) {
        await table.advance({ until: (state, who) => who > 0 && state.view.phase.kind === "play" && state.view.cards >= 2, max: 2000, label: "another player's turn" })
        await table.rig("tigressInHand")
        const seat = seatOf(table, turnOf((await table.state(0)).view))
        const tigress = (await table.state(seat)).view.me.hand.find((face) => face.type === "tigress")
        if (tigress) {
          await settle()
          return record(() => table.act(seat, { type: "play", card: tigress.id, as: "pirate" }), { seconds: 6, step: 0.25, lead: 0.2 })
        }
        await table.play(seat)
      }
      throw new Error("the Tigress could not be given to another player in twenty turns")
    },
    // the Skull King played on a Pirate that leads: +30 for the one who takes the trick, if they made their bid (p. 13)
    async kingTakesPirate({ table, record, settle }) {
      await table.advance({ until: (state) => state.view.phase.kind === "play" && state.view.trick.length === 0 && state.view.cards >= 3, max: 2000, label: "a trick to lead" })
      await table.rig("kingTakesPirate")
      const turn = turnOf((await table.state(0)).view)
      const seat = seatOf(table, turn)
      const king = (await table.state(seat)).view.me.hand.find((face) => face.type === "skull-king")
      await settle()
      return record(() => (king ? table.act(seat, { type: "play", card: king.id }) : table.play(seat)), { seconds: 6, step: 0.25, lead: 0.2 })
    },
  },
}

/** The Tigress the plan asked the viewer to pick last, by id: once she is picked, the next press is the button that says what she is */
let picked = null

export default config
