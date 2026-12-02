// What only Hanabi knows about its board, for `pnpm check:board hanabi` (`docs/scripts.md`): the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig. The tool does the rest (seats, windows,
// frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler.

/** The state is the view the viewer reads; `who` is the seat the game waits for (-1: nobody) */
const viewerTurn = (state, who) => who === 0 && state.view.turn === state.view.me
const handOf = (state, id) => state.view.hands.find((hand) => hand.playerId === id)?.cards ?? []
const valueOf = (face) => Number(face.split("-")[1])
const colorOf = (face) => face.split("-")[0]
const heightOf = (state, color) => state.view.fireworks.find((firework) => firework.color === color)?.cards.length ?? 0

/** The viewer's own cards with their faces, as the next seat reads them: the viewer never sees their own */
async function ownFaces(table) {
  const other = await table.state(1)
  return handOf(other, table.ids[0])
}

const config = {
  // The fewest players, a middle table, and the most
  players: [2, 3, 5],
  // The platform logs `[missing: <key>]` for every word the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],

  // The situations the windows are photographed in, in this order on one table: the viewer's first turn, every hand holding a card that information pointed at (the notes to read), and a game well in, last since it brings the table near its end (fireworks laid with
  // their bursts, a discard pile, two mistakes made)
  scenes: {
    async turn(table) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
    },
    async clued(table) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      await table.rig("clued")
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
    },
    async later(table) {
      // the fireworks laid up to one play from 25 at once, before any 5 is discarded (their bursts above the four that are complete), then two mistakes, then a few more turns for the discard pile: the whole middle of the table at once
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      await table.rig("fiveToPlay")
      await table.rig("oneMistakeLeft")
      await table.advance({ until: (state, who) => viewerTurn(state, who) && state.view.discard.length >= 4, max: 200, label: "the viewer's turn, a game well in" })
    },
  },

  // What the viewer presses, in the order the game offers it. Objects are pressed: a teammate's hand to give them information (`teammate`, a `local` press: the table does not move), then what to tell them in the row that takes the foot of the screen (`tell`,
  // local, a `dom` control) and its button (`give`); a card of the viewer's hand (`card`, local), then the buttons of the foot of the screen that move it (`move`) and shift it (`shift`), which move the table and keep the card picked, then the fireworks to play it
  // (`play`) or the discard pile to discard it (`discard`, while the lid has room). Everything else the viewer does is played through the API.
  presses: {
    expect: ["teammate", "tell", "give", "card", "move", "shift", "play", "discard"],
    max: 60,
    budgetSeconds: 300,
    plan({ state, exercised }) {
      // a check begins with no move in mind: what the check before it left (a move that it stopped in the middle of) is forgotten
      if (running !== exercised) {
        running = exercised
        move = null
        clues = 0
      }
      if (move?.final) move = null
      const view = state.view
      if (view.turn !== view.me) {
        move = null
        return null
      }
      if (!move) {
        // information first, while a blue token is in the lid and it was not given yet, and again (three times at the most) whenever the lid is full and no card was discarded yet, so that the lid has room for one later; then a card of the hand, moved,
        // shifted, and played or discarded
        if (view.can.clue && (!exercised.has("give") || (!exercised.has("discard") && !view.can.discard && clues < 3))) {
          if (exercised.has("give")) clues++
          move = { kind: "clue", stage: "teammate" }
          return { label: "teammate", local: true, prepare: rest }
        }
        move = { kind: "card", stage: "picked" }
        return { label: "card", local: true, prepare: rest }
      }
      if (move.kind === "clue") {
        if (move.stage === "teammate") {
          move.stage = "told"
          // the value 1 (the sixth choice of the row, after the five colours) when a teammate holds a 1: told, it is a card they can prove playable, so they play it and the lid keeps the room a discard needs; else red, the second colour
          const holdsOne = view.hands.some((hand) => hand.playerId !== view.me && hand.cards.some((card) => card.face && valueOf(card.face) === 1))
          return { label: "tell", local: true, dom: { selector: "[data-clue-bar] button[data-clue]", index: holdsOne ? 5 : 1 } }
        }
        move.final = true
        return { label: "give", dom: { selector: "[data-clue-bar] button[data-clue-give]", index: 0 } }
      }
      // the card picked: moved once and shifted once in the whole check, then played, or discarded once while the lid has room
      if (move.stage === "picked" && !exercised.has("move")) {
        move.stage = "moved"
        return { label: "move", dom: { selector: "[data-hand-bar] button[data-hand-move]:not([disabled])", index: 0 } }
      }
      if ((move.stage === "picked" || move.stage === "moved") && !exercised.has("shift")) {
        move.stage = "shifted"
        return { label: "shift", dom: { selector: "[data-hand-bar] button[data-hand-shift]", index: 0 } }
      }
      move.final = true
      if (!exercised.has("discard") && view.can.discard) return { label: "discard" }
      return { label: "play" }
    },
    // Where the controls lie, from what the board offers: the cards of the hand, held at the bottom left of the screen in the frame of the camera (far above the table and near the camera, y beyond 2 and z beyond 2.5, and told apart by their place across the screen); the areas that take a press,
    // invisible planes at a card's height (y about 0.35): the fireworks on the mat in the middle, the discard pile on its right, and the hand of each other player beyond the middle
    find({ label, pressables, state }) {
      const world = (pressable) => pressable.world
      const inHand = (pressable) => world(pressable) && world(pressable)[1] > 2 && world(pressable)[2] > 2.5
      const isArea = (pressable) => world(pressable) && world(pressable)[1] > 0.3 && world(pressable)[1] < 0.4 && Math.max(pressable.size?.[0] ?? 0, pressable.size?.[2] ?? 0) > 1.2 && Math.max(pressable.size?.[0] ?? 0, pressable.size?.[2] ?? 0) < 12
      const areas = pressables.filter(isArea)
      const cards = pressables.filter(inHand).sort((a, b) => (a.center?.[0] ?? 0) - (b.center?.[0] ?? 0))
      if (label === "card") {
        if (!still(cards)) return undefined
        const hand = handOf(state, state.view.me)
        if (cards.length !== hand.length) return undefined
        return cards[1] ?? cards[0]
      }
      if (!still(areas)) return undefined
      // the fireworks lie across the middle of the table, the discard pile on its right; the hands of the others beyond them, the nearest first
      const middle = areas.filter((pressable) => Math.abs(world(pressable)[0]) < 4.5 && Math.abs(world(pressable)[2]) < 2)
      if (label === "play") return middle.find((pressable) => Math.abs(world(pressable)[0]) < 0.6)
      if (label === "discard") return middle.find((pressable) => world(pressable)[0] > 1.5)
      if (label === "teammate") return areas.filter((pressable) => !middle.includes(pressable)).find((pressable) => pressable.reachable)
      return undefined
    },
  },

  // The moves that tell something on the table, each recorded as frames: a piece of information and the cards it points at, a card played on its firework, a mistake that turns the Error tiles, and the last card drawn that begins the last round. One table
  // serves them all, and the tool plays it to its end after them (`over`): a case that ends the game (the fifth firework at 25, the third mistake) would leave the cases after it nothing to play, so those two are looked at in the sandbox
  // (`/hanabi/preview/play?scenario=perfect`, `?scenario=defeat`)
  scenarios: {
    async clue({ table, record, settle }) {
      const state = await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      if (!state.view.can.clue) await table.act(0, { type: "discard", card: handOf(state, state.view.me).at(-1).id })
      const ready = await table.advance({ until: (next, who) => viewerTurn(next, who) && next.view.can.clue, label: "the viewer's turn with a blue token" })
      const target = ready.view.hands.find((hand) => hand.playerId !== ready.view.me)
      await settle()
      return record(() => table.act(0, { type: "clue", target: target.playerId, value: valueOf(target.cards[0].face) }), { seconds: 5 })
    },
    async play({ table, record, settle }) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      // a card that fits a firework when the viewer holds one, else their first card
      const state = await table.state(0)
      const faces = await ownFaces(table)
      const fits = faces.find((card) => heightOf(state, colorOf(card.face)) === valueOf(card.face) - 1) ?? faces[0]
      await settle()
      return record(() => table.act(0, { type: "play", card: fits.id }), { seconds: 5 })
    },
    async mistake({ table, record, settle }) {
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      const state = await table.state(0)
      const faces = await ownFaces(table)
      const misfit = faces.find((card) => heightOf(state, colorOf(card.face)) !== valueOf(card.face) - 1)
      if (!misfit) throw new Error("the viewer holds no card that fits no firework")
      await settle()
      return record(() => table.act(0, { type: "play", card: misfit.id }), { seconds: 5 })
    },
    async lastRound({ table, record, settle }) {
      // the lid emptied by information given by the rules, so that the viewer's next turn has room in it; then the draw pile cut down to its last card: the viewer discards, draws it and begins the last round, with no mistake that could end the game first
      await table.advance({ until: viewerTurn, label: "the viewer's turn" })
      await table.rig("noClues")
      const ready = await table.advance({ until: (state, who) => viewerTurn(state, who) && state.view.can.discard, max: 40, label: "the viewer's turn with room in the lid" })
      await table.rig("lastCard")
      await settle()
      const mine = handOf(ready, ready.view.me)
      return record(() => table.act(0, { type: "discard", card: mine.at(-1).id }), { seconds: 6 })
    },
  },
}

/** What the plan remembers of the move it is making, between its calls: what it presses and how far it got (the version of the table stays the same until a press that sends, so the plan keeps its own count); `final` once it asked for the last press */
let move = null
/** The check the move belongs to (the set of the labels it pressed is its own): a new check forgets the move of the one before */
let running = null
/** The pieces of information given again to make room in the lid for a discard, in this check */
let clues = 0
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

/** A pause before a card or a teammate is picked, after a move was sent: the board does not take a press while the move is still being sent (it would be a press that does nothing), a moment a person never sees and a check that presses at once does */
const rest = () => new Promise((resolve) => setTimeout(resolve, 1000))

export default config
