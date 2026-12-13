// What only The Crew knows about its board, for `pnpm check:board the-crew-the-quest-for-planet-nine` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's
// debug commands rig. The tool does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler. The seats play through the API
// (`bot`), as the engine plays for an absent player, so that every move is written in the log of the table and the board plays it: a debug command writes nothing to the log.

/** The order the board holds a hand in (`sortedHand` of `scene.tsx`): color by color in the rulebook's order, each by its value, then the rockets */
const SUITS = ["pink", "blue", "green", "yellow", "rocket"]
const suitOf = (face) => face.type.slice(0, face.type.indexOf("-"))
const valueOf = (face) => Number(face.type.slice(face.type.indexOf("-") + 1))
const isRocket = (face) => suitOf(face) === "rocket"
const boardOrder = (hand) => [...hand].sort((a, b) => SUITS.indexOf(suitOf(a)) * 100 + valueOf(a) - (SUITS.indexOf(suitOf(b)) * 100 + valueOf(b)) || a.id - b.id)

/** JARVIS, the member with no player (two players) */
const isJarvis = (view, member) => view.members[member]?.playerId === null

/** The cards of the viewer's hand as the board holds them: the card they communicated lies on the table and is no longer in it */
function heldCards(view) {
  const radio = view.members[view.me.member]?.radio?.card?.id
  return boardOrder(view.me.hand.filter((face) => face.id !== radio))
}

/**
 * The cards of the hand that the board lets the mouse press now (`handState` of `turn.ts`): in the distress pass the cards that are not rockets until one is given, then the others (the card given stands lifted); on the viewer's own turn in a trick the
 * cards they may play (the others are dark); else every card, since a card that does nothing is zoomed by a click
 */
function pressableCards(view) {
  const { phase, me } = view
  const held = heldCards(view)
  if (phase.kind === "give") return me.gift === null ? held.filter((face) => !isRocket(face)) : held.filter((face) => face.id !== me.gift)
  if (phase.kind === "play" && me.playable.length > 0 && !isJarvis(view, phase.member)) return held.filter((face) => me.playable.includes(face.id))
  return held
}

/** Whether the viewer acts for `member`: their own move, or JARVIS's for the commander (p. 20) */
const actsFor = (view, member) => member === view.me.member || (view.me.member === view.commander && isJarvis(view, member))

/**
 * The viewer takes a task in an attempt where they are the commander or the next to take, which is luck, and the mission may be completed first: the attempt going on is lost at once (`lost`) and the next ones are dealt and opened through the API, until one
 * where the viewer takes a task (`prepare` of the press)
 */
async function untilTheViewerTakes(table) {
  for (let tries = 0; tries < 12; tries++) {
    const now = (await table.state(0)).view
    if (now.phase.kind === "take" && actsFor(now, now.phase.member)) return
    await table.rig("lost")
    await table.advance({
      until: (s) => s.view.attempt > now.attempt && (s.view.phase.kind === "take" ? actsFor(s.view, s.view.phase.member) : !["lost", "seat"].includes(s.view.phase.kind)),
      max: 200,
      label: "the next attempt, until the viewer takes a task",
    })
  }
  throw new Error("the viewer took no task in twelve attempts")
}

/** How many buttons stand beside the hand (`buttonsOf` of `turn.ts`, the lowest first): what each says is the game's words, so only their count and their order are known here */
function buttonCount(view) {
  const { phase, me } = view
  const commander = me.member === view.commander
  switch (phase.kind) {
    case "seat":
      return commander ? 2 : 0
    case "tokens":
      return commander ? 1 : 0
    case "answer":
      return actsFor(view, phase.member) ? 2 : 0
    case "decide":
      if (phase.proposal) return phase.proposal.by === me.playerId || phase.accepted.includes(me.playerId) ? 0 : 2
      if (phase.passed.includes(me.playerId)) return 0
      if (phase.about === "distress") return view.members.filter((member) => member.playerId !== null).length === 2 ? 2 : 3
      return phase.about === "handover" ? 1 : 0
    case "window":
      return phase.pending.includes(me.playerId) ? 1 : 0
    case "play":
      // the leader who may still communicate: "Communicate", which picks the card to communicate instead
      return me.playable.length > 0 && view.trick.length === 0 && !isJarvis(view, phase.member) && me.communicable.length > 0 ? 1 : 0
    default:
      return 0
  }
}

/**
 * How a seat plays, through the API, with the engine's plain moves (`autoPlayFor`, no strategy: no seat is played by an AI): JARVIS after the commander, the tokens kept, the first task left, the answer no, the first member the pick allows, no proposal (the
 * first two members of the crew for mission 50's roles), a proposal accepted, the first card that is not a rocket given, nothing to communicate, the first card it may play, and the deal of an attempt lost with no clock
 */
function bot({ state, me }) {
  const { view } = state
  const { phase } = view
  switch (phase.kind) {
    case "seat":
      return { type: "seatJarvis", after: "commander" }
    case "tokens":
      return { type: "skip" }
    case "take":
      return { type: "take", task: view.tasks.findIndex((task) => task.owner === null) }
    case "answer":
      return { type: "answer", yes: false }
    case "pick":
      return { type: "pick", member: phase.allowed[0] }
    case "decide":
      if (phase.proposal) return phase.proposal.by === me || phase.accepted.includes(me) ? null : { type: "accept" }
      return phase.about === "roles" ? { type: "propose", first: view.order[0], last: view.order[1] } : { type: "skip" }
    case "give":
      return view.me.gift === null ? { type: "give", card: view.me.hand.find((face) => !isRocket(face)).id } : null
    case "window":
      return { type: "skip" }
    case "play":
      return view.me.playable.length > 0 ? { type: "play", card: view.me.playable[0] } : null
    case "lost":
      return phase.clock ? null : { type: "deal" }
    default:
      return null
  }
}

/** The mission of the tables of the check: two task cards with the tokens 1 and 2 (the tokens are drawn), taken in turn, which the plain moves complete, so that `over` reaches the end screen */
const MISSION = 3

/** What the viewer presses, each once at least */
const EXPECT = ["take", "distress", "give", "nothing", "communicate", "card"]

/** A control's pixel, or the middle of it when the pointer cannot reach it: to put the controls in the order they show */
const pixelOf = (pressable) => pressable.pixel ?? pressable.center ?? [0, 0]

/** The middle of the table, where the task cards not given out lie (`MIDDLE.z` of `layout.ts`), and how far from it the farthest of two rows of five lies */
const MIDDLE_Z = -0.4
const MIDDLE_REACH = 3

const config = {
  // the counts of seats: the fewest (two players and JARVIS), three, and the most
  players: [2, 3, 5],
  options: { mission: MISSION },
  // The platform logs `[missing: <key>]` for every word and picture the game's Sanity does not hold yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],
  bot,
  // the opening and the first cards of a trick, at five players too
  warm: 16,

  // The situations the windows are photographed in: the distress signal the crew decides on (the buttons beside the hand), the window before a trick (the pass icon, the cards that may be communicated) and the viewer's turn on a trick that has begun
  // (the cards that do not follow the suit led are dark)
  scenes: {
    async decide(table) {
      const state = await table.advance({
        until: (s) => s.view.phase.kind === "decide" && s.view.phase.about === "distress" && !s.view.phase.proposal && !s.view.phase.passed.includes(s.view.me?.playerId),
        max: 200,
        label: "the distress signal, the viewer to answer",
      })
      if (state.view.mission !== MISSION) throw new Error(`the table plays mission ${state.view.mission}, not mission ${MISSION}: the option did not reach the engine`)
    },
    async window(table) {
      await table.advance({ until: (s) => s.view.phase.kind === "window" && s.view.phase.pending.includes(s.view.me?.playerId), max: 400, label: "the window before a trick, the viewer may communicate" })
    },
    async play(table) {
      await table.advance({ until: (s) => s.view.phase.kind === "play" && s.view.phase.member === s.view.me?.member && s.view.trick.length >= 1, max: 400, label: "the viewer's turn on a trick" })
    },
  },

  // What the viewer presses, each once at least, in the order the game offers it: JARVIS's seat (two players, when the viewer is the commander), a task card of the middle (each time the viewer takes one, JARVIS's included), the distress signal sent
  // once and passed once after that, a card given in the pass, the pass icon of the window before a trick, a card communicated in a later window, and a card of the hand on the viewer's turn. The rest is played through the API; a task taken by the
  // viewer is luck, which `untilTheViewerTakes` rigs once every other press is made
  presses: {
    expect: EXPECT,
    max: 40,
    budgetSeconds: 600,
    plan({ state, me, exercised }) {
      const { view } = state
      const { phase } = view
      if (!view.me) return null
      const once = (label) => (exercised.has(label) ? null : { label })
      if (phase.kind !== "take" && !exercised.has("take") && EXPECT.every((label) => label === "take" || exercised.has(label))) return { label: "take", prepare: untilTheViewerTakes }
      switch (phase.kind) {
        case "seat":
          return once("seat")
        case "take":
          return { label: "take" }
        case "answer":
          return once("answer")
        case "decide":
          if (phase.proposal) return phase.proposal.by === me || phase.accepted.includes(me) ? null : once("accept")
          if (phase.about !== "distress" || phase.passed.includes(me)) return null
          return exercised.has("distress") ? once("noDistress") : { label: "distress" }
        case "give":
          return view.me.gift === null ? { label: "give" } : null
        case "window":
          // first "nothing more", then a card communicated before a later trick of the same attempt: once communicated, the viewer is no longer asked
          if (phase.pending.includes(me) && !exercised.has("nothing")) return { label: "nothing" }
          if (!exercised.has("communicate") && view.me.communicable.some(({ card }) => heldCards(view).some((face) => face.id === card))) return { label: "communicate" }
          return null
        case "play":
          // JARVIS's turn, which the commander plays from its face-up cards, and a turn whose only card the rules allow is the one communicated, which lies on the table: played through the API
          if (phase.member !== view.me.member || pressableCards(view).length === 0) return null
          return once("card")
        default:
          return null
      }
    },
    // Where the controls lie, from what the board offers: the cards of the hand and the buttons beside it are held at the bottom left of the screen in the frame of the camera (y beyond 3), the cards from the left in the order the board holds them, then
    // the buttons, the lowest first; the task cards not given out lie in the middle of the table, under the pointer nearest to it. A hand that offers more or fewer controls than the view allows is not pressed: the press then fails, and says so
    find({ label, pressables, state }) {
      const { view } = state
      const world = (pressable) => pressable.world
      if (label === "take") {
        const middle = pressables.filter((pressable) => world(pressable) && world(pressable)[1] < 1 && pressable.size && pressable.size[0] < 3 && pressable.size[2] < 3)
        const distance = (pressable) => Math.hypot(world(pressable)[0], world(pressable)[2] - MIDDLE_Z)
        const nearest = middle.sort((a, b) => distance(a) - distance(b))[0]
        // a task card still on its way to the middle (the opening of an attempt) is waited for
        return nearest && distance(nearest) < MIDDLE_REACH ? nearest : undefined
      }
      const held = pressables.filter((pressable) => world(pressable) && world(pressable)[1] > 3).sort((a, b) => pixelOf(a)[0] - pixelOf(b)[0])
      const cards = pressableCards(view)
      if (held.length !== cards.length + buttonCount(view)) return undefined
      const buttons = held.slice(cards.length).sort((a, b) => pixelOf(b)[1] - pixelOf(a)[1])
      switch (label) {
        case "seat":
        case "distress":
        case "accept":
          // the topmost button: After me, the distress signal sent (to the left beyond two players), Accept
          return buttons.at(-1)
        case "answer":
        case "noDistress":
        case "nothing":
          // the lowest button: No, the pass icon
          return buttons[0]
        case "give":
        case "card":
          return held[0]
        case "communicate": {
          const index = cards.findIndex((face) => view.me.communicable.some(({ card }) => card === face.id))
          return index < 0 ? undefined : held[index]
        }
        default:
          return undefined
      }
    },
  },

  // The cases of the board, each recorded as frames closer together than the tool's half a second, since a card flies in under one
  scenarios: {
    // the crew sends the distress signal (`distress`: the left side proposed and accepted), every player gives a card, the last one recorded: the cards change hands at once (p. 13)
    async distress({ table, record, settle }) {
      await table.rig("distress")
      const state = await table.state(0)
      if (state.view.phase.kind !== "give") throw new Error(`the distress signal was not sent: the attempt waits at "${state.view.phase.kind}"`)
      for (let seat = 0; seat < table.seats - 1; seat++) await table.play(seat)
      await settle()
      return record(() => table.play(table.seats - 1), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // another player communicates before a trick: their card is laid face up in their space, the radio token on it at its place (pp. 5–7)
    async communicate({ table, record, settle }) {
      const viewer = table.ids[0]
      const state = await table.advance({
        until: (s) => s.view.phase.kind === "window" && s.view.phase.pending.some((id) => id !== viewer),
        max: 400,
        label: "a window before a trick where another player may communicate",
      })
      for (const id of state.view.phase.pending) {
        if (id === viewer) continue
        const seat = table.ids.indexOf(id)
        const own = (await table.state(seat)).view.me
        if (own.communicable.length === 0) continue
        await settle()
        return record(() => table.act(seat, { type: "communicate", card: own.communicable[0].card }), { seconds: 5, step: 0.25, lead: 0.2 })
      }
      throw new Error("no other player had a card to communicate")
    },
    // the last card of a trick, another player's: it flies from their hand, the trick is won and lies there, its winning card lifted (p. 10)
    async trick({ table, record, settle }) {
      const state = await table.advance({
        until: (s, who) => who > 0 && s.view.phase.kind === "play" && s.view.trick.length === s.view.order.length - 1,
        max: 400,
        label: "the last card of a trick, another player's",
      })
      await settle()
      return record(() => table.play(table.waitedFor(state)), { seconds: 6, step: 0.25, lead: 0.2 })
    },
    // the attempt is lost (`lost`: played until it is): the trick that lost it stays on the table, then the board of its commander deals the next attempt after a moment (a move of a debug command carries no time, so no clock deals it)
    async lost({ table, record, settle }) {
      await settle()
      return record(() => table.rig("lost"), { seconds: 9, step: 0.5, lead: 0.2 })
    },
    // the opening of the next attempt (`opening`): JARVIS seated at two players, the task cards taken from the middle to their owners, no distress signal
    async opening({ table, record, settle }) {
      await table.advance({
        until: (s) => s.view.attempt >= 2 && s.view.tasks.every((task) => task.owner === null) && ["seat", "take"].includes(s.view.phase.kind),
        max: 400,
        label: "the opening of the next attempt",
      })
      await settle()
      return record(() => table.rig("opening"), { seconds: 6, step: 0.4, lead: 0.2 })
    },
  },
}

export default config
