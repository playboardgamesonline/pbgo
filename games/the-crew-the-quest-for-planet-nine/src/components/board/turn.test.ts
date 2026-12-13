import { type Action, type Face, GAME, isRocket, MISSION, plainAction, type PlayerView, type State } from "@the-crew-the-quest-for-planet-nine/engine"
import { describe, expect, it } from "vitest"
import { type Vocabulary, WORD_FIELDS } from "../../lib/words"
import {
  type Button,
  buttonsOf,
  choiceSentence,
  handState,
  jarvisState,
  memberState,
  type Names,
  NOTHING,
  pressHand,
  pressJarvis,
  pressMember,
  pressRadioCard,
  pressTask,
  promptOf,
  radioCardState,
  receiverOf,
  stepOf,
  taskState,
  validPicked,
} from "./turn"

// What the viewer does with the mouse, read from views of real tables: the engine's setup, its plain moves and its debug commands bring a table to each situation.

const IDS = ["ann", "bob", "cid", "dee", "eve"]
const open = (players: number, mission = 1, seed = 7): State => GAME.setup({ players: IDS.slice(0, players).map((id) => ({ id, nickname: id.toUpperCase() })), options: { [MISSION]: mission }, seed })
const waiting = (state: State) => [...GAME.waitingFor!(state)]
const run = (state: State, command: string) => GAME.debug![command]!(state)
const apply = (state: State, action: Action) => GAME.apply(state, action)

/** The table once the plain moves of the players it waits for (the first of them each time) bring it to `done` */
function until(state: State, done: (state: State) => boolean, max = 600): State {
  let now = state
  for (let i = 0; i < max; i++) {
    if (done(now)) return now
    const who = waiting(now)[0]
    if (!who) break
    now = apply(now, plainAction(now, who))
  }
  throw new Error("the table never reached the situation")
}

const view = (state: State, playerId: string | null): PlayerView => GAME.view(state, playerId)
/** The view of the player of the commander of the attempt */
const commanderOf = (state: State) => {
  const any = view(state, null)
  return any.members[any.commander]!.playerId!
}
const phaseOf = (state: State) => view(state, null).phase

/** Words that say their own name, so a test reads which was chosen */
const WORDS = Object.fromEntries(WORD_FIELDS.map((field) => [field, `${field}:{player}{color}{task}{member}{first}{last}`])) as Vocabulary
/** A sentence with the placeholders its word does not fill taken out: the words of the test name them all */
const bare = (text: string | null) => text?.replace(/\{\w+\}/g, "") ?? null
/** The word a button says, with what it fills in: the name of its field, and its values after a colon */
const said = (button: Button) => bare(button.label)!.replace(/:$/, "")
const NAMES: Names = {
  member: (member) => `m${member}`,
  player: (playerId) => playerId.toUpperCase(),
  card: (face) => face.type,
  task: (card) => `task ${card}`,
  color: (color) => color.toUpperCase(),
}

describe("JARVIS's seat at two players", () => {
  it("is the commander's to choose, after themselves or after the other player, with two buttons; nobody else has anything to do", () => {
    const state = open(2)
    expect(phaseOf(state).kind).toBe("seat")
    const commander = commanderOf(state)
    const other = IDS.slice(0, 2).find((id) => id !== commander)!
    const step = stepOf(view(state, commander))
    expect(step).toEqual({ kind: "seat", other })
    expect(stepOf(view(state, other))).toEqual({ kind: "none" })
    expect(stepOf(view(state, null))).toEqual({ kind: "none" })
    const buttons = buttonsOf(step, NOTHING, WORDS, NAMES)
    expect(buttons.map((button) => [said(button), button.press])).toEqual([
      [`seatAfterPlayer:${other.toUpperCase()}`, { kind: "send", action: { type: "seatJarvis", after: "player" } }],
      ["seatAfterMe", { kind: "send", action: { type: "seatJarvis", after: "commander" } }],
    ])
    expect(bare(promptOf(step, NOTHING, view(state, commander), WORDS, NAMES))).toBe(`promptSeat:${other.toUpperCase()}`)
  })
})

describe("the task cards taken in turn (pp. 8–9)", () => {
  it("are offered to the member whose turn it is, the commander taking JARVIS's: a task of the middle is pressed to take it", () => {
    const state = until(open(2), (now) => phaseOf(now).kind === "take")
    const phase = phaseOf(state) as { kind: "take"; member: number }
    const commander = commanderOf(state)
    const taker = view(state, null).members[phase.member]!.playerId ?? commander
    const seen = view(state, taker)
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "take", jarvis: seen.members[phase.member]!.playerId === null })
    const first = seen.tasks.findIndex((task) => task.owner === null)
    expect(taskState(step, NOTHING, seen, first)).toBe("interactive")
    expect(taskState(step, NOTHING, seen, first, true)).toBe("base")
    expect(pressTask(step, NOTHING, seen, first)).toEqual({ kind: "send", action: { type: "take", task: first } })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(step.kind === "take" && step.jarvis ? /^promptTakeJarvis/ : /^promptTake:/)
  })

  it("for JARVIS are taken by the commander, who is told so", () => {
    const state = until(open(2, 2), (now) => {
      const phase = phaseOf(now)
      return phase.kind === "take" && view(now, null).members[phase.member]!.playerId === null
    })
    const step = stepOf(view(state, commanderOf(state)))
    expect(step).toEqual({ kind: "take", jarvis: true })
    expect(bare(promptOf(step, NOTHING, view(state, commanderOf(state)), WORDS, NAMES))).toMatch(/^promptTakeJarvis/)
  })
})

describe("the tokens of missions 23 and 40", () => {
  it("are swapped in mission 23: a task card with a token, then another with one; the first pressed again puts it back; the pass icon keeps them", () => {
    const state = phaseOf(open(3, 23)).kind === "tokens" ? open(3, 23) : until(open(3, 23), (now) => phaseOf(now).kind === "tokens")
    const commander = commanderOf(state)
    const seen = view(state, commander)
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "tokens", move: "swap" })
    const tokened = seen.tasks.flatMap((task, at) => (task.token ? [at] : []))
    const plain = seen.tasks.findIndex((task) => task.token === null)
    expect(taskState(step, NOTHING, seen, tokened[0]!)).toBe("interactive")
    expect(taskState(step, NOTHING, seen, plain)).toBe("base")
    const picked = { kind: "token" as const, from: tokened[0]! }
    expect(pressTask(step, NOTHING, seen, tokened[0]!)).toEqual({ kind: "choose", picked })
    expect(taskState(step, picked, seen, tokened[0]!)).toBe("selected")
    expect(taskState(step, picked, seen, tokened[1]!)).toBe("interactive")
    expect(taskState(step, picked, seen, plain)).toBe("base")
    expect(pressTask(step, picked, seen, tokened[1]!)).toEqual({ kind: "send", action: { type: "moveToken", from: tokened[0], to: tokened[1] } })
    expect(pressTask(step, picked, seen, tokened[0]!)).toEqual({ kind: "choose", picked: NOTHING })
    expect(pressTask(step, picked, seen, plain)).toBeNull()
    expect(buttonsOf(step, NOTHING, WORDS, NAMES).map((button) => [said(button), button.icon, button.press])).toEqual([["keepTokens", "pass", { kind: "send", action: { type: "skip" } }]])
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptTokensSwap/)
    expect(bare(promptOf(step, picked, seen, WORDS, NAMES))).toMatch(/^promptTokenTarget/)
    expect(validPicked(seen, picked)).toBe(picked)
    expect(stepOf(view(state, IDS.find((id) => id !== commander)!))).toEqual({ kind: "none" })
  })

  it("are shifted in mission 40: a task card with a token, then one with none", () => {
    const state = until(open(4, 40), (now) => phaseOf(now).kind === "tokens")
    const seen = view(state, commanderOf(state))
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "tokens", move: "shift" })
    const from = seen.tasks.findIndex((task) => task.token !== null)
    const to = seen.tasks.findIndex((task) => task.token === null)
    const picked = { kind: "token" as const, from }
    expect(taskState(step, picked, seen, to)).toBe("interactive")
    expect(pressTask(step, picked, seen, to)).toEqual({ kind: "send", action: { type: "moveToken", from, to } })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptTokensShift/)
  })
})

describe("the commander's questions and picks", () => {
  it("are answered yes or no beside the hand, and in mission 5 well or ill; the commander answers for JARVIS", () => {
    const state = until(open(3, 20), (now) => phaseOf(now).kind === "answer")
    const phase = phaseOf(state) as { kind: "answer"; member: number }
    const asked = view(state, null).members[phase.member]!.playerId!
    const step = stepOf(view(state, asked))
    expect(step).toEqual({ kind: "answer", jarvis: false, well: false })
    expect(buttonsOf(step, NOTHING, WORDS, NAMES).map((button) => [said(button), button.press])).toEqual([
      ["answerNo", { kind: "send", action: { type: "answer", yes: false } }],
      ["answerYes", { kind: "send", action: { type: "answer", yes: true } }],
    ])
    const ill = until(open(3, 5), (now) => phaseOf(now).kind === "answer")
    const sick = phaseOf(ill) as { kind: "answer"; member: number }
    const well = stepOf(view(ill, view(ill, null).members[sick.member]!.playerId!))
    expect(well).toEqual({ kind: "answer", jarvis: false, well: true })
    expect(buttonsOf(well, NOTHING, WORDS, NAMES).map(said)).toEqual(["answerIll", "answerWell"])
    const jarvis = until(open(2, 20), (now) => {
      const at = phaseOf(now)
      return at.kind === "answer" && view(now, null).members[at.member]!.playerId === null
    })
    expect(stepOf(view(jarvis, commanderOf(jarvis)))).toEqual({ kind: "answer", jarvis: true, well: false })
  })

  it("end with the commander's pick of a member, whose line is pressed; the others' lines are not lit", () => {
    const state = until(open(4, 20), (now) => phaseOf(now).kind === "pick")
    const phase = phaseOf(state) as { kind: "pick"; allowed: number[] }
    const seen = view(state, commanderOf(state))
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "pick", about: "decision", allowed: phase.allowed })
    const member = phase.allowed[0]!
    expect(memberState(step, NOTHING, seen, member)).toEqual({ state: "interactive", pressable: true })
    expect(memberState(step, NOTHING, seen, seen.commander)).toBeNull()
    expect(pressMember(step, NOTHING, seen, member)).toEqual({ kind: "send", action: { type: "pick", member } })
    expect(pressMember(step, NOTHING, seen, seen.commander)).toBeNull()
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptPickDecision/)
  })

  it("name mission 11's member with no radio", () => {
    const state = until(open(3, 11), (now) => {
      const at = phaseOf(now)
      return at.kind === "pick" && at.about === "silence"
    })
    const step = stepOf(view(state, commanderOf(state)))
    expect(step.kind === "pick" && step.about).toBe("silence")
    expect(bare(promptOf(step, NOTHING, view(state, commanderOf(state)), WORDS, NAMES))).toMatch(/^promptPickSilence/)
  })
})

describe("the distress signal (pp. 12–13)", () => {
  const atDecision = (players: number) => until(open(players, 1), (now) => phaseOf(now).kind === "decide")

  it("is proposed to the left or to the right, or passed with the pass icon; at two players one button sends it", () => {
    const state = atDecision(3)
    const seen = view(state, "ann")
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "propose", about: "distress", players: 3 })
    expect(buttonsOf(step, NOTHING, WORDS, NAMES).map((button) => [said(button), button.icon, button.press])).toEqual([
      ["noDistress", "pass", { kind: "send", action: { type: "skip" } }],
      ["distressRight", undefined, { kind: "send", action: { type: "propose", side: "right" } }],
      ["distressLeft", undefined, { kind: "send", action: { type: "propose", side: "left" } }],
    ])
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptDistress/)
    const two = atDecision(2)
    const pair = stepOf(view(two, "ann"))
    expect(buttonsOf(pair, NOTHING, WORDS, NAMES).map(said)).toEqual(["noDistress", "distressSend"])
  })

  it("once proposed, waits for every other player's yes or no, beside the hand; who proposed it and who accepted it have nothing to do", () => {
    const state = atDecision(3)
    const proposed = apply(state, { type: "propose", playerId: "ann", side: "left" })
    expect(stepOf(view(proposed, "ann"))).toEqual({ kind: "none" })
    const step = stepOf(view(proposed, "bob"))
    expect(step).toEqual({ kind: "consider", about: "distress", proposal: { by: "ann", choice: { side: "left" } } })
    expect(buttonsOf(step, NOTHING, WORDS, NAMES).map((button) => [said(button), button.press])).toEqual([
      ["refuse", { kind: "send", action: { type: "refuse" } }],
      ["accept", { kind: "send", action: { type: "accept" } }],
    ])
    expect(bare(promptOf(step, NOTHING, view(proposed, "bob"), WORDS, NAMES))).toBe("considerDistressLeft:ANN")
    const accepted = apply(proposed, { type: "accept", playerId: "bob" })
    expect(stepOf(view(accepted, "bob"))).toEqual({ kind: "none" })
    expect(stepOf(view(accepted, "cid")).kind).toBe("consider")
  })

  it("passed by a player leaves them nothing to do while the others answer", () => {
    const state = atDecision(3)
    expect(stepOf(view(apply(state, { type: "skip", playerId: "ann" }), "ann"))).toEqual({ kind: "none" })
  })

  it("agreed, asks every player for a card that is not a rocket, to the neighbor on its side; the card given stands lifted until all have given", () => {
    const state = run(open(3, 1), "distress")
    expect(phaseOf(state).kind).toBe("give")
    const seen = view(state, "ann")
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "give", gift: null })
    const rocket = seen.me!.hand.find((face) => isRocket(face.type))
    const card = seen.me!.hand.find((face) => !isRocket(face.type))!
    if (rocket) {
      expect(handState(step, NOTHING, rocket)).toBe("disabled")
      expect(pressHand(step, NOTHING, rocket)).toBeNull()
    }
    expect(handState(step, NOTHING, card)).toBe("interactive")
    expect(pressHand(step, NOTHING, card)).toEqual({ kind: "send", action: { type: "give", card: card.id } })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toBe(`promptGive:m${receiverOf(seen, seen.me!.member, seen.side!)}`)
    const given = apply(state, { type: "give", playerId: "ann", card: card.id })
    const after = stepOf(view(given, "ann"))
    expect(after).toEqual({ kind: "give", gift: card.id })
    expect(handState(after, NOTHING, card)).toBe("selected")
    expect(handState(after, NOTHING, seen.me!.hand.find((face) => face.id !== card.id)!)).toBe("base")
    expect(pressHand(after, NOTHING, card)).toBeNull()
    expect(bare(promptOf(after, NOTHING, view(given, "ann"), WORDS, NAMES))).toBeNull()
  })

  it("goes to the next member clockwise to the left and to the one before to the right; at two players to the other player", () => {
    const three = view(open(3), "ann")
    const at = three.order.indexOf(0)
    expect(receiverOf(three, 0, "left")).toBe(three.order[(at + 1) % 3])
    expect(receiverOf(three, 0, "right")).toBe(three.order[(at + 2) % 3])
    const two = view(open(2), "ann")
    expect(receiverOf(two, 0, "left")).toBe(1)
    expect(receiverOf(two, 0, "right")).toBe(1)
  })
})

describe("a task handed over at five players (pp. 18–19)", () => {
  it("is a task card a member holds, pressed, then the member who takes it; its owner is not lit; the task pressed again is put back", () => {
    const state = until(open(5, 25), (now) => {
      const at = phaseOf(now)
      return at.kind === "decide" && at.about === "handover"
    })
    const seen = view(state, "ann")
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "propose", about: "handover", players: 5 })
    const at = seen.tasks.findIndex((task) => task.owner !== null)
    const owner = seen.tasks[at]!.owner!
    expect(taskState(step, NOTHING, seen, at)).toBe("interactive")
    const picked = { kind: "task" as const, task: at }
    expect(pressTask(step, NOTHING, seen, at)).toEqual({ kind: "choose", picked })
    expect(memberState(step, NOTHING, seen, owner)).toBeNull()
    expect(memberState(step, picked, seen, owner)).toBeNull()
    const to = seen.order.find((member) => member !== owner)!
    expect(memberState(step, picked, seen, to)).toEqual({ state: "interactive", pressable: true })
    expect(pressMember(step, picked, seen, to)).toEqual({ kind: "send", action: { type: "propose", task: at, to } })
    expect(pressTask(step, picked, seen, at)).toEqual({ kind: "choose", picked: NOTHING })
    expect(buttonsOf(step, picked, WORDS, NAMES).map(said)).toEqual(["noHandover"])
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptHandover:/)
    expect(bare(promptOf(step, picked, seen, WORDS, NAMES))).toMatch(/^promptHandoverTo/)
    // proposed: the task and its receiver stand lit while the others answer
    const proposed = apply(state, { type: "propose", playerId: "ann", task: at, to })
    const other = view(proposed, "bob")
    const consider = stepOf(other)
    expect(consider.kind).toBe("consider")
    expect(taskState(consider, NOTHING, other, at)).toBe("selected")
    expect(memberState(consider, NOTHING, other, to)).toEqual({ state: "selected", pressable: false })
    expect(pressMember(consider, NOTHING, other, to)).toBeNull()
    expect(bare(promptOf(consider, NOTHING, other, WORDS, NAMES))).toBe(`considerHandover:ANNtask ${seen.tasks[at]!.card}m${to}`)
  })
})

describe("mission 50's roles", () => {
  it("are two members pressed in turn, the first four tricks then the last, with no pass; the first pressed again is put back", () => {
    const state = until(open(3, 50), (now) => {
      const at = phaseOf(now)
      return at.kind === "decide" && at.about === "roles"
    })
    const seen = view(state, "ann")
    const step = stepOf(seen)
    expect(step).toEqual({ kind: "propose", about: "roles", players: 3 })
    expect(buttonsOf(step, NOTHING, WORDS, NAMES)).toEqual([])
    const [first, last] = seen.order
    expect(pressMember(step, NOTHING, seen, first!)).toEqual({ kind: "choose", picked: { kind: "first", member: first } })
    const picked = { kind: "first" as const, member: first! }
    expect(memberState(step, picked, seen, first!)).toEqual({ state: "selected", pressable: true })
    expect(pressMember(step, picked, seen, last!)).toEqual({ kind: "send", action: { type: "propose", first, last } })
    expect(pressMember(step, picked, seen, first!)).toEqual({ kind: "choose", picked: NOTHING })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptRolesFirst/)
    expect(bare(promptOf(step, picked, seen, WORDS, NAMES))).toMatch(/^promptRolesLast/)
  })
})

describe("the radio communication before a trick (pp. 5–7)", () => {
  it("in the window, offers the cards the viewer may communicate and the pass icon for nothing more", () => {
    const state = run(open(3, 1), "opening")
    expect(phaseOf(state).kind).toBe("window")
    const pending = (phaseOf(state) as { pending: string[] }).pending[0]!
    const seen = view(state, pending)
    const step = stepOf(seen)
    const communicable = seen.me!.communicable.map((option) => option.card)
    expect(step).toEqual({ kind: "radio", pending: true, communicable })
    const card = seen.me!.hand.find((face) => communicable.includes(face.id))!
    const other = seen.me!.hand.find((face) => !communicable.includes(face.id))
    expect(handState(step, NOTHING, card)).toBe("interactive")
    if (other) expect(handState(step, NOTHING, other)).toBe("base")
    expect(pressHand(step, NOTHING, card)).toEqual({ kind: "send", action: { type: "communicate", card: card.id } })
    expect(buttonsOf(step, NOTHING, WORDS, NAMES).map((button) => [said(button), button.icon, button.press])).toEqual([["nothingMore", "pass", { kind: "send", action: { type: "skip" } }]])
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptWindow/)
  })

  it("for the leader who may still communicate, is a button that turns the hand to the cards to communicate, and back", () => {
    let state = run(open(3, 1), "opening")
    state = until(state, (now) => phaseOf(now).kind === "play")
    const phase = phaseOf(state) as { kind: "play"; member: number }
    const leader = view(state, null).members[phase.member]!.playerId!
    const seen = view(state, leader)
    const step = stepOf(seen)
    if (step.kind !== "play") throw new Error("the leader has no card to play")
    expect(step.communicable.length).toBeGreaterThan(0)
    expect(step.lead).toBe(true)
    const [toggle] = buttonsOf(step, NOTHING, WORDS, NAMES)
    expect([said(toggle!), toggle!.press]).toEqual(["communicate", { kind: "choose", picked: { kind: "radio" } }])
    const radio = { kind: "radio" as const }
    expect(validPicked(seen, radio)).toBe(radio)
    const [back] = buttonsOf(step, radio, WORDS, NAMES)
    expect([said(back!), back!.press]).toEqual(["playInstead", { kind: "choose", picked: NOTHING }])
    const card = seen.me!.hand.find((face) => step.communicable.includes(face.id))!
    expect(pressHand(step, radio, card)).toEqual({ kind: "send", action: { type: "communicate", card: card.id } })
    expect(pressHand(step, NOTHING, card)).toEqual({ kind: "send", action: { type: "play", card: card.id } })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptLeadOrCommunicate/)
    expect(bare(promptOf(step, radio, seen, WORDS, NAMES))).toMatch(/^promptCommunicate/)
  })

  it("lies on the table once laid, and is played from there on its owner's turn", () => {
    const state = until(run(open(3, 1), "communicate"), (now) => {
      const at = view(now, null)
      if (at.phase.kind !== "play") return false
      const player = at.members[at.phase.member]!
      return player.radio?.card !== null && player.radio?.card !== undefined && view(now, player.playerId).me!.playable.includes(player.radio.card.id)
    })
    const phase = phaseOf(state) as { kind: "play"; member: number }
    const seen = view(state, view(state, null).members[phase.member]!.playerId!)
    const card = seen.members[phase.member]!.radio!.card!.id
    const step = stepOf(seen)
    expect(radioCardState(step, NOTHING, card)).toBe("interactive")
    expect(pressRadioCard(step, NOTHING, card)).toEqual({ kind: "send", action: { type: "play", card } })
    expect(radioCardState(step, NOTHING, card, true)).toBe("base")
  })
})

describe("the tricks (pp. 3–4, 10)", () => {
  it("offer the cards the engine lets the viewer play; the others are dark, and the prompt names the suit led", () => {
    const state = until(run(open(4, 1), "opening"), (now) => {
      const at = phaseOf(now)
      return at.kind === "play" && at.led !== null && at.led !== "rocket"
    })
    const phase = phaseOf(state) as { kind: "play"; member: number; led: string }
    const seen = view(state, view(state, null).members[phase.member]!.playerId!)
    const step = stepOf(seen)
    expect(step).toMatchObject({ kind: "play", jarvis: false, lead: false, led: phase.led })
    for (const face of seen.me!.hand) {
      expect(handState(step, NOTHING, face)).toBe(seen.me!.playable.includes(face.id) ? "interactive" : "disabled")
      expect(pressHand(step, NOTHING, face)).toEqual(seen.me!.playable.includes(face.id) ? { kind: "send", action: { type: "play", card: face.id } } : null)
    }
    expect(handState(step, NOTHING, seen.me!.hand[0]!, true)).toBe("base")
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toBe(`promptFollow:${phase.led.toUpperCase()}`)
    // another player has nothing to press
    const other = IDS.slice(0, 4).find((id) => id !== seen.me!.playerId)!
    expect(stepOf(view(state, other)).kind).not.toBe("play")
  })

  it("on JARVIS's turn, are its face-up cards for the commander to play, the ones it may not play dark", () => {
    const state = until(run(open(2, 1), "opening"), (now) => {
      const at = view(now, null)
      return at.phase.kind === "play" && at.members[at.phase.member]!.playerId === null
    })
    const seen = view(state, commanderOf(state))
    const step = stepOf(seen)
    expect(step).toMatchObject({ kind: "play", jarvis: true })
    const up = seen.members.find((member) => member.rows)!.rows!.up.filter((face): face is Face => face !== null)
    for (const face of up) {
      expect(jarvisState(step, face.id)).toBe(seen.me!.playable.includes(face.id) ? "interactive" : "disabled")
      expect(pressJarvis(step, face.id)).toEqual(seen.me!.playable.includes(face.id) ? { kind: "send", action: { type: "play", card: face.id } } : null)
    }
    // the commander's own cards are not played on JARVIS's turn
    for (const face of seen.me!.hand) expect(pressHand(step, NOTHING, face)?.kind === "send" && pressHand(step, NOTHING, face)).not.toMatchObject({ action: { type: "play" } })
    expect(bare(promptOf(step, NOTHING, seen, WORDS, NAMES))).toMatch(/^promptJarvis/)
  })
})

describe("a lost attempt", () => {
  it("with no clock, is dealt again by its commander's board alone", () => {
    const state = run(open(3, 1), "lost")
    const phase = phaseOf(state)
    expect(phase).toMatchObject({ kind: "lost", clock: false })
    const dealer = (phase as { dealer: string }).dealer
    expect(stepOf(view(state, dealer))).toEqual({ kind: "deal" })
    for (const id of IDS.slice(0, 3).filter((each) => each !== dealer)) expect(stepOf(view(state, id))).toEqual({ kind: "none" })
  })
})

describe("a pick", () => {
  it("that no longer fits the step is dropped", () => {
    const state = run(open(3, 1), "opening")
    const seen = view(state, "ann")
    expect(validPicked(seen, { kind: "token", from: 0 })).toBe(NOTHING)
    expect(validPicked(seen, { kind: "task", task: 0 })).toBe(NOTHING)
    expect(validPicked(seen, { kind: "first", member: 0 })).toBe(NOTHING)
    expect(validPicked(seen, NOTHING)).toBe(NOTHING)
  })
})

describe("a proposal, said", () => {
  it("names who proposed it and what: the side of the distress signal (none at two players), the task and its receiver, the two roles", () => {
    expect(bare(choiceSentence("ANN", { side: "right" }, 3, WORDS, NAMES, String))).toBe("considerDistressRight:ANN")
    expect(bare(choiceSentence("ANN", { side: "right" }, 2, WORDS, NAMES, String))).toBe("considerDistress:ANN")
    expect(bare(choiceSentence("ANN", { task: 2, to: 4 }, 5, WORDS, NAMES, (at) => `t${at}`))).toBe("considerHandover:ANNt2m4")
    expect(bare(choiceSentence("ANN", { first: 1, last: 2 }, 3, WORDS, NAMES, String))).toBe("considerRoles:ANNm1m2")
  })
})
