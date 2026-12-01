// What only Odin knows about its board, for `pnpm check:board odin` (`docs/scripts.md`): the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool does the rest (seats, windows,
// frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler. The seats play through the API (`bot`), as the engine plays for an absent player, so that every move is written in the log of the table and the board plays it: a debug command writes nothing to the log.

/** The state is the view the viewer reads; `who` is the seat the game waits for (-1: nobody) */
const viewerLead = (state, who) => who === 0 && state.view.phase.kind === "lead"
const viewerFollow = (state, who) => who === 0 && state.view.phase.kind === "follow"
/**
 * Between two hands: with the viewer to deal when the deal comes round to them while the next hand cannot end the game, else with whoever deals. A hand gives a player 9 points at most and the game ends at 15, so once a total is 6 or more the next hand may end
 * it; the deal goes round the table one seat a hand, and at a big table the game may end before it comes to the viewer
 */
const betweenHands = (state, who) => state.view.phase.kind === "between" && (who === 0 || Math.max(...state.view.players.map((player) => player.total)) >= 15 - 9)

// --- The rules of a play, written again from the rulebook (p. 1), to know which cards the board offers: the engine's are TypeScript

/** The colours in the order of the engine, which the board sorts a hand by */
const COLOR_ORDER = ["black", "blue", "green", "orange", "pink", "red"]
/** A face of the view as its colour and its number: `card-red-7` */
const cardOf = (face) => {
  const [, color, number] = face.type.split("-")
  return { id: face.id, color, number: Number(number) }
}
/** The viewer's hand as the board holds it: by colour, then the highest number first */
const boardOrder = (hand) => hand.map(cardOf).sort((a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || b.number - a.number)
const isSet = (cards) => cards.length > 0 && (cards.every((card) => card.number === cards[0].number) || cards.every((card) => card.color === cards[0].color))
const valueOf = (cards) =>
  cards
    .map((card) => card.number)
    .sort((a, b) => b - a)
    .reduce((value, digit) => value * 10 + digit, 0)
/** Every play of `hand` on `middle`: on a lead each card alone and the whole hand when it is one set; on a set every set of as many cards or one more that is worth more */
function playsOf(hand, middle) {
  if (middle.length === 0) return hand.length > 1 && isSet(hand) ? [...hand.map((card) => [card]), hand] : hand.map((card) => [card])
  const plays = []
  for (let mask = 1; mask < 1 << hand.length; mask++) {
    const cards = hand.filter((_, i) => mask & (1 << i))
    if ((cards.length === middle.length || cards.length === middle.length + 1) && isSet(cards) && valueOf(cards) > valueOf(middle)) plays.push(cards)
  }
  return plays
}
const handOf = (state) => (state.view.me?.hand ?? []).map(cardOf)
const middleOf = (state) => (state.view.middle?.cards ?? []).map(cardOf)

/**
 * How a seat plays, through the API: as the engine plays for an absent player (`autoplay.ts`). Between two hands it deals; on a lead it plays the whole hand when it is one set, else the card of the lowest number; on a set it plays the set of the most cards
 * the rules allow, the lowest worth among them, and takes back the first card of the set in the middle (the highest number), unless the play empties the hand; it passes when nothing beats the middle
 */
function bot({ state }) {
  const phase = state.view.phase
  if (phase.kind === "between") return { type: "deal" }
  const hand = handOf(state)
  if (phase.kind === "lead") {
    if (hand.length > 1 && isSet(hand)) return { type: "play", cards: hand.map((card) => card.id) }
    const lowest = hand.reduce((best, card) => (card.number < best.number ? card : best))
    return { type: "play", cards: [lowest.id] }
  }
  if (phase.kind !== "follow") return null
  const middle = middleOf(state)
  const plays = playsOf(hand, middle)
  if (plays.length === 0) return { type: "pass" }
  const best = plays.reduce((chosen, cards) => (cards.length > chosen.length || (cards.length === chosen.length && valueOf(cards) < valueOf(chosen)) ? cards : chosen))
  return { type: "play", cards: best.map((card) => card.id), ...(best.length === hand.length ? {} : { pick: middle[0].id }) }
}

/** Lets the announcement of a hand or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const config = {
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],
  bot,

  // The situations the windows are photographed in: the viewer's lead in the empty middle, the viewer's turn on a set of two cards or more (the one a card taken back is chosen from), and between two hands (the viewer to deal when the deal comes to them in time)
  scenes: {
    async lead(table) {
      await table.advance({ until: viewerLead, label: "the viewer's lead" })
    },
    async follow(table) {
      await table.advance({ until: (state, who) => viewerFollow(state, who) && middleOf(state).length >= 2, max: 600, label: "the viewer's turn on a set of two cards" })
      await pause(2500)
    },
    async between(table) {
      await table.advance({ until: betweenHands, max: 1500, label: "between two hands" })
      await pause(2500)
    },
  },

  // What the viewer presses, in the order the game offers it. Objects are pressed, so a move is a few presses: the cards of the hand are picked one by one (`card` on a lead, `pick` on a set: `local` presses, the table does not move), then the middle is pressed to
  // play them: the empty middle on a lead (`lead`), the card taken back on a set of several, or the set itself when its one card is taken back or the play empties the hand (`take`). Pass and Deal are the buttons below the mat. Everything else is played
  // through the API.
  presses: {
    expect: ["card", "lead", "pick", "take", "pass", "deal"],
    max: 80,
    budgetSeconds: 420,
    plan({ state, me, exercised }) {
      // a check begins with no move in mind: what the check before it left (a move that it stopped in the middle of) is forgotten
      if (running !== exercised) {
        running = exercised
        move = null
      }
      if (move?.final) move = null
      const { phase } = state.view
      if (phase.kind === "between" && phase.next === me) {
        move = null
        if (exercised.has("deal")) return null
        move = { final: true }
        return { label: "deal" }
      }
      if ((phase.kind !== "lead" && phase.kind !== "follow") || phase.player !== me) {
        move = null
        return null
      }
      if (!move) {
        const hand = handOf(state)
        const middle = middleOf(state)
        if (phase.kind === "lead") {
          if (exercised.has("lead") && exercised.has("card")) return null
          // the card of the lowest number, alone: a lead of one card
          const card = [...hand].sort((a, b) => a.number - b.number)[0]
          move = { kind: "lead", cards: [card.id], picked: [], hand, middle }
        } else {
          const plays = playsOf(hand, middle)
          // Pass first, on the first set the viewer meets (whether or not they could play: p. 1), then a play of several cards on a set that a play can beat
          if (!exercised.has("pass") || plays.length === 0) {
            if (exercised.has("pass")) return null
            move = { final: true }
            return { label: "pass" }
          }
          if (exercised.has("take") && exercised.has("pick")) return null
          // a play of two cards or more when there is one, the fewest such, so that several cards are picked one by one in a few presses
          const play = [...plays].sort((a, b) => (a.length >= 2 ? a.length : 99) - (b.length >= 2 ? b.length : 99))[0]
          move = { kind: "follow", cards: play.map((card) => card.id), picked: [], hand, middle }
        }
      }
      // the card asked for last was pressed: it is picked
      if (move.next !== undefined) {
        move.picked.push(move.next)
        move.next = undefined
      }
      // the cards to pick, one press each, then the middle
      if (move.picked.length < move.cards.length) {
        move.next = move.cards[move.picked.length]
        return { label: move.kind === "lead" ? "card" : "pick", local: true, prepare: rest }
      }
      move.final = true
      return { label: move.kind === "lead" ? "lead" : "take" }
    },
    // Where the controls lie, from what the board offers: the cards of the hand, held at the bottom left of the screen in the frame of the camera (so far above the table, y beyond 3, and told apart by their place across the screen); the cards of the set in
    // the middle, lying on the mat (|x| within 2.5, z about -0.55, low); the area over the mat that plays the cards picked, a large invisible plane at a card's height (y about 0.35, wider than 4); and the button below the mat (x within 0.5, z between 1.2 and 2.6)
    find({ label, pressables, state }) {
      const world = (pressable) => pressable.world
      const inHand = (pressable) => world(pressable) && world(pressable)[1] > 3
      const onMat = (pressable) => world(pressable) && world(pressable)[1] < 0.3 && Math.abs(world(pressable)[0]) < 2.5 && Math.abs(world(pressable)[2] + 0.55) < 1.2 && Math.max(pressable.size?.[0] ?? 0, pressable.size?.[2] ?? 0) < 2
      const area = (pressable) => world(pressable) && world(pressable)[1] > 0.25 && world(pressable)[1] < 0.45 && Math.max(pressable.size?.[0] ?? 0, pressable.size?.[2] ?? 0) > 4
      const button = (pressable) => world(pressable) && world(pressable)[1] < 0.1 && Math.abs(world(pressable)[0]) < 0.5 && world(pressable)[2] > 1.2 && world(pressable)[2] < 2.6
      if (label === "pass" || label === "deal") return pressables.find(button)
      if (label === "lead") return pressables.find(area)
      if (label === "take") {
        // a set of several cards: the card taken back is pressed, the first of the row; else the set is pressed whole, through the area over the mat
        const several = move && move.middle.length > 1 && move.cards.length < move.hand.length
        if (!several) return pressables.find(area)
        const cards = pressables.filter(onMat).sort((a, b) => world(a)[0] - world(b)[0])
        return cards.length === move.middle.length ? cards[0] : undefined
      }
      // a card of the hand: the controls are the cards that can be pressed (picked, or part of a play), in the order the board holds them, once every one of them is at rest
      const cards = pressables.filter(inHand).sort((a, b) => (a.center?.[0] ?? 0) - (b.center?.[0] ?? 0))
      if (!still(cards) || !move) return undefined
      const hand = boardOrder(state.view.me?.hand ?? [])
      const plays = playsOf(handOf(state), middleOf(state))
      const offered = hand.filter((card) => move.picked.includes(card.id) || plays.some((play) => play.some((one) => one.id === card.id)))
      if (cards.length !== offered.length) return undefined
      const index = offered.findIndex((card) => card.id === move.next)
      return index < 0 ? undefined : cards[index]
    },
  },

  // The cases of the Rig the table folder of the debug panel, and the moves that tell something, each recorded as frames, closer together than the tool's half a second, since a card flies in under one
  scenarios: {
    // the next seat plays on a set of two cards or more and takes a card back, the rest discarded: the cards fly from their hand to the middle, then the set they beat leaves it, a card to their hand and the rest to the discard
    async play({ table, record, settle }) {
      for (let tries = 0; tries < 40; tries++) {
        await table.advance({ until: (state, who) => who === 1 && state.view.phase.kind === "follow" && middleOf(state).length >= 2, max: 600, label: "seat 1 on a set of two cards or more" })
        const seat = await table.state(1)
        if (playsOf(handOf(seat), middleOf(seat)).length > 0) break
        await table.play(1)
      }
      await settle()
      return record(() => table.play(1), { seconds: 6, step: 0.2, lead: 0.2 })
    },
    // the round is over: everybody passes but the last one through the API, and the last pass, which leaves only the player who placed the set, sends the set in the middle to the discard
    async round({ table, record, settle }) {
      await table.advance({ until: (state) => state.view.phase.kind === "follow", max: 600, label: "a round going on" })
      for (let passes = 0; passes < 20; passes++) {
        const state = await table.state(0)
        if (state.view.phase.kind !== "follow" || state.view.players.filter((player) => !player.passed).length <= 2) break
        await table.act(table.waitedFor(state), { type: "pass" })
      }
      await settle()
      const state = await table.state(0)
      return record(() => table.act(table.waitedFor(state), { type: "pass" }), { seconds: 7, step: 0.25, lead: 0.2 })
    },
    // the viewer leads a hand all of one colour, at once: the hand ends and every other card left is a point
    async whole({ table, record, settle }) {
      await table.advance({ until: viewerLead, max: 600, label: "the viewer's lead" })
      await table.rig("wholeHand")
      await settle()
      const hand = (await table.state(0)).view.me.hand
      return record(() => table.act(0, { type: "play", cards: hand.map((card) => card.id) }), { seconds: 7, step: 0.25, lead: 0.2 })
    },
    // the player of the turn holds one card and plays it: the hand ends on a set, with its points
    async last({ table, record, settle }) {
      await table.advance({ until: (state) => state.view.phase.kind === "lead", max: 600, label: "a lead" })
      await table.rig("lastCard")
      await settle()
      const state = await table.state(0)
      return record(() => table.play(table.waitedFor(state)), { seconds: 7, step: 0.25, lead: 0.2 })
    },
  },
}

/** What the plan remembers of the move it is making, between its calls: the cards it means to play, the ones picked so far and the card to press next (the version of the table stays the same until the last press); `final` once it asked for the last press */
let move = null
/** The check the move belongs to (the set of the labels it pressed is its own): a new check forgets the move of the one before */
let running = null
/** Where the controls lay at the last look of `find`, as a line of text (see `still`) */
let looked = ""

/** Whether the controls have not moved since the last look, to the nearest twentieth of a unit of the table; the look is kept for the next one */
function still(list) {
  const look = list
    .filter((pressable) => pressable.world)
    .map((pressable) => pressable.world.map((value) => Math.round(value * 20)).join(","))
    .join(";")
  const quiet = look === looked
  looked = look
  return quiet
}

/** A pause before a card is picked, after a move was sent: the board does not take a card while the move is still being sent (it would be a press that does nothing), a moment a person never sees and a check that presses at once does */
const rest = () => new Promise((resolve) => setTimeout(resolve, 1000))

export default config
