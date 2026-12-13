import { type Choice, type Color, type Decision, type Face, isRocket, missionOf, type PlayerView, type ProposalView, type Side, type Suit, type TaskKey } from "@the-crew-the-quest-for-planet-nine/engine"
import type { CardState } from "@pbgo/table"
import { fill, type Vocabulary } from "../../lib/words"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: the view says which cards may be played now (`me.playable`, so that following suit lives in the engine only),
 * which may be communicated (`me.communicable`), what the step waits for and from whom, and the board never sends a move the engine would refuse. A choice between objects is made by pressing the objects: a task card to take it, a member's line to pick them, a
 * card of the hand to play it, give it or communicate it. A choice that has no object is a button beside the hand (`buttonsOf`): JARVIS's seat, an answer, the side of the distress signal, a proposal accepted or refused, and the pass icon that says "nothing
 * more" in one press. Nobody presses the deal of the next attempt: the board of the commander of the attempt lost sends it by itself, and only when the attempt has no clock (`game.tsx`).
 */

/**
 * What the viewer has picked before the press that sends it: the task card whose token moves (missions 23 and 40), the task card to hand over (five players), the member of the first four tricks (mission 50), or the radio, when the leader communicates
 * rather than plays. Nothing otherwise
 */
export type Picked = { kind: "none" } | { kind: "token"; from: number } | { kind: "task"; task: number } | { kind: "first"; member: number } | { kind: "radio" }

export const NOTHING: Picked = { kind: "none" }

/**
 * What the board offers the viewer now.
 * - `none`: nothing to do (another member's move, a spectator, the mission completed).
 * - `seat`: the commander seats JARVIS, after themselves or after `other`, the other player (two players).
 * - `tokens`: the commander may swap two tokens (`swap`, mission 23) or shift one onto a task card with none (`shift`, mission 40), or keep them.
 * - `take`: the viewer takes a task card of the middle, for JARVIS when `jarvis`.
 * - `answer`: the viewer answers the commander, for JARVIS when `jarvis`; `well` in mission 5, whose answers are well and ill.
 * - `pick`: the commander picks one of `allowed` (`about` says what for).
 * - `propose`: the crew decides together and nothing is proposed: the viewer proposes, or passes (but the roles of mission 50); `players` the players at the table.
 * - `consider`: a proposal of another player waits for the viewer's yes or no.
 * - `give`: the distress pass: a card of the hand that is not a rocket, until given (`gift`).
 * - `radio`: before a trick, the viewer may communicate one of `communicable`; `pending` when the window waits for them, who may then say "nothing more".
 * - `play`: the viewer's turn in a trick, or JARVIS's for the commander (`jarvis`): one of `playable`; `lead` before the trick's first card, when the leader may still communicate one of `communicable` instead.
 * - `deal`: the attempt is lost with no clock and the viewer was its commander: their board deals the next one.
 */
export type Step =
  | { kind: "none" }
  | { kind: "seat"; other: string }
  | { kind: "tokens"; move: "swap" | "shift" }
  | { kind: "take"; jarvis: boolean }
  | { kind: "answer"; jarvis: boolean; well: boolean }
  | { kind: "pick"; about: "decision" | "distribution" | "question" | "silence"; allowed: readonly number[] }
  | { kind: "propose"; about: Decision; players: number }
  | { kind: "consider"; about: Decision; proposal: ProposalView }
  | { kind: "give"; gift: number | null }
  | { kind: "radio"; pending: boolean; communicable: readonly number[] }
  | { kind: "play"; playable: readonly number[]; jarvis: boolean; led: Suit | null; lead: boolean; communicable: readonly number[] }
  | { kind: "deal" }

const NONE: Step = { kind: "none" }

/** The member that is JARVIS's, at two players: a member with no player */
const isJarvis = (view: PlayerView, member: number) => view.members[member]?.playerId === null

/** What the board offers the viewer, in the view as it is */
export function stepOf(view: PlayerView): Step {
  const { me, phase } = view
  if (!me) return NONE
  const commander = me.member === view.commander
  /** The viewer acts for `member`: their own move, or JARVIS's for the commander (p. 20) */
  const actsFor = (member: number) => member === me.member || (commander && isJarvis(view, member))
  const communicable = me.communicable.map((option) => option.card)
  const players = view.members.filter((member) => member.playerId !== null)
  switch (phase.kind) {
    case "seat": {
      const other = players.find((member) => member.playerId !== me.playerId)?.playerId
      return commander && other ? { kind: "seat", other } : NONE
    }
    case "tokens":
      return commander ? { kind: "tokens", move: phase.move } : NONE
    case "take":
      return actsFor(phase.member) ? { kind: "take", jarvis: isJarvis(view, phase.member) } : NONE
    case "answer":
      return actsFor(phase.member) ? { kind: "answer", jarvis: isJarvis(view, phase.member), well: missionOf(view.mission).named === "no-trick" } : NONE
    case "pick":
      return commander ? { kind: "pick", about: phase.about, allowed: phase.allowed } : NONE
    case "decide":
      if (phase.proposal) return phase.proposal.by === me.playerId || phase.accepted.includes(me.playerId) ? NONE : { kind: "consider", about: phase.about, proposal: phase.proposal }
      return phase.passed.includes(me.playerId) ? NONE : { kind: "propose", about: phase.about, players: players.length }
    case "give":
      return { kind: "give", gift: me.gift }
    case "window": {
      const pending = phase.pending.includes(me.playerId)
      return pending || communicable.length > 0 ? { kind: "radio", pending, communicable } : NONE
    }
    case "play":
      if (me.playable.length > 0) return { kind: "play", playable: me.playable, jarvis: isJarvis(view, phase.member), led: phase.led, lead: view.trick.length === 0, communicable }
      // before the lead, a player who may still communicate does so while the leader thinks: the window opens again for the others (reading 4)
      return communicable.length > 0 ? { kind: "radio", pending: false, communicable } : NONE
    case "lost":
      return !phase.clock && phase.dealer === me.playerId ? { kind: "deal" } : NONE
    case "won":
      return NONE
  }
}

/** Whether the token of task `from` may go onto task `to`: another task card, which has a token to swap with (mission 23) or none to be shifted onto (mission 40) */
function tokenTarget(view: PlayerView, move: "swap" | "shift", from: number, to: number): boolean {
  const target = view.tasks[to]
  if (!target || to === from) return false
  return move === "swap" ? target.token !== null : target.token === null
}

/** The pick that the view allows: a pick that no longer fits the step (the step went on, the task left) is dropped. The same object while it fits */
export function validPicked(view: PlayerView, picked: Picked): Picked {
  const step = stepOf(view)
  switch (picked.kind) {
    case "none":
      return picked
    case "token":
      return step.kind === "tokens" && (view.tasks[picked.from]?.token ?? null) !== null ? picked : NOTHING
    case "task":
      return step.kind === "propose" && step.about === "handover" && (view.tasks[picked.task]?.owner ?? null) !== null ? picked : NOTHING
    case "first":
      return step.kind === "propose" && step.about === "roles" ? picked : NOTHING
    case "radio":
      return step.kind === "play" && step.lead && !step.jarvis && step.communicable.length > 0 ? picked : NOTHING
  }
}

/** What the viewer sends, by the engine's actions, the id of the player left out (the platform puts the player in) */
export type ClientAction =
  | { type: "seatJarvis"; after: "commander" | "player" }
  | { type: "moveToken"; from: number; to: number }
  | { type: "take"; task: number }
  | { type: "answer"; yes: boolean }
  | { type: "pick"; member: number }
  | { type: "propose"; side: Side }
  | { type: "propose"; task: number; to: number }
  | { type: "propose"; first: number; last: number }
  | { type: "accept" }
  | { type: "refuse" }
  | { type: "skip" }
  | { type: "give"; card: number }
  | { type: "communicate"; card: number }
  | { type: "play"; card: number }
  | { type: "deal" }

/** What pressing something does: it changes what is picked (`choose`), or it sends a move (`send`) */
export type Press = { kind: "choose"; picked: Picked } | { kind: "send"; action: ClientAction }

const send = (action: ClientAction): Press => ({ kind: "send", action })
const choose = (picked: Picked): Press => ({ kind: "choose", picked })

/**
 * How a card of the viewer's hand stands: one they may press now can be pressed; in a trick, one they may not play is dark (it does not follow the suit led), and so is a rocket in the distress pass (p. 13); the card given in the pass stands lifted until every
 * player has given. Nothing to do with it otherwise
 */
export function handState(step: Step, picked: Picked, face: Face, busy = false): CardState {
  if (step.kind === "give" && step.gift === face.id) return "selected"
  if (busy) return "base"
  switch (step.kind) {
    case "give":
      if (step.gift !== null) return "base"
      return isRocket(face.type) ? "disabled" : "interactive"
    case "radio":
      return step.communicable.includes(face.id) ? "interactive" : "base"
    case "play":
      if (picked.kind === "radio") return step.communicable.includes(face.id) ? "interactive" : "disabled"
      // JARVIS's turn: the commander plays one of its cards, and may communicate one of their own meanwhile
      if (step.jarvis) return step.communicable.includes(face.id) ? "interactive" : "base"
      return step.playable.includes(face.id) ? "interactive" : "disabled"
    default:
      return "base"
  }
}

/** What pressing a card of the hand does: it is given in the distress pass, communicated before a trick, played on the viewer's turn; nothing for a card that cannot be */
export function pressHand(step: Step, picked: Picked, face: Face): Press | null {
  switch (step.kind) {
    case "give":
      return step.gift === null && !isRocket(face.type) ? send({ type: "give", card: face.id }) : null
    case "radio":
      return step.communicable.includes(face.id) ? send({ type: "communicate", card: face.id }) : null
    case "play":
      if (picked.kind === "radio" || step.jarvis) return step.communicable.includes(face.id) ? send({ type: "communicate", card: face.id }) : null
      return step.playable.includes(face.id) ? send({ type: "play", card: face.id }) : null
    default:
      return null
  }
}

/** The card the viewer communicated lies on the table and is still theirs: on their turn it is played from there, dark when it does not follow the suit led */
export function radioCardState(step: Step, picked: Picked, card: number, busy = false): CardState {
  if (busy || step.kind !== "play" || step.jarvis || picked.kind === "radio") return "base"
  return step.playable.includes(card) ? "interactive" : "disabled"
}

export function pressRadioCard(step: Step, picked: Picked, card: number): Press | null {
  if (step.kind !== "play" || step.jarvis || picked.kind === "radio" || !step.playable.includes(card)) return null
  return send({ type: "play", card })
}

/** JARVIS's face-up cards on its turn, for the commander: the ones it may play can be pressed, the others are dark (it follows suit with its face-up cards, p. 20) */
export function jarvisState(step: Step, card: number, busy = false): CardState {
  if (busy || step.kind !== "play" || !step.jarvis) return "base"
  return step.playable.includes(card) ? "interactive" : "disabled"
}

export function pressJarvis(step: Step, card: number): Press | null {
  return step.kind === "play" && step.jarvis && step.playable.includes(card) ? send({ type: "play", card }) : null
}

/**
 * How a task card stands: in the middle, one left to take; in missions 23 and 40 one whose token may move, then the cards it may go onto, the one picked lifted; in a handover one a member holds, then the one picked lifted; the task of a handover proposed
 * stands lifted while the crew answers
 */
export function taskState(step: Step, picked: Picked, view: PlayerView, at: number, busy = false): CardState {
  const task = view.tasks[at]
  if (!task) return "base"
  switch (step.kind) {
    case "take":
      return !busy && task.owner === null ? "interactive" : "base"
    case "tokens":
      if (picked.kind === "token") return at === picked.from ? "selected" : !busy && tokenTarget(view, step.move, picked.from, at) ? "interactive" : "base"
      return !busy && task.token !== null ? "interactive" : "base"
    case "propose":
      if (step.about !== "handover") return "base"
      if (picked.kind === "task") return at === picked.task ? "selected" : "base"
      return !busy && task.owner !== null && !task.done ? "interactive" : "base"
    case "consider": {
      const choice = step.proposal.choice
      return "task" in choice && choice.task === at ? "selected" : "base"
    }
    default:
      return "base"
  }
}

/** What pressing a task card does: it is taken, its token picked or moved onto it, or it is picked to be handed over; the card picked is put back by a second press */
export function pressTask(step: Step, picked: Picked, view: PlayerView, at: number): Press | null {
  const task = view.tasks[at]
  if (!task) return null
  switch (step.kind) {
    case "take":
      return task.owner === null ? send({ type: "take", task: at }) : null
    case "tokens":
      if (picked.kind === "token") {
        if (at === picked.from) return choose(NOTHING)
        if (tokenTarget(view, step.move, picked.from, at)) return send({ type: "moveToken", from: picked.from, to: at })
      }
      return task.token !== null ? choose({ kind: "token", from: at }) : null
    case "propose":
      if (step.about !== "handover") return null
      if (picked.kind === "task") return at === picked.task ? choose(NOTHING) : null
      return task.owner !== null && !task.done ? choose({ kind: "task", task: at }) : null
    default:
      return null
  }
}

/** The light of a member's line, and whether it can be pressed: a member who can be picked, who may take the task picked, or who may get a role; the members a proposal names stand lit while the crew answers. `null`: no light, no press */
export function memberState(step: Step, picked: Picked, view: PlayerView, member: number): { state: CardState; pressable: boolean } | null {
  const can = { state: "interactive" as const, pressable: true }
  switch (step.kind) {
    case "pick":
      return step.allowed.includes(member) ? can : null
    case "propose":
      if (step.about === "handover") return picked.kind === "task" && member !== view.tasks[picked.task]?.owner ? can : null
      if (step.about === "roles") return picked.kind === "first" && picked.member === member ? { state: "selected", pressable: true } : can
      return null
    case "consider": {
      const choice = step.proposal.choice
      if ("to" in choice) return member === choice.to ? { state: "selected", pressable: false } : null
      if ("first" in choice) return member === choice.first || member === choice.last ? { state: "selected", pressable: false } : null
      return null
    }
    default:
      return null
  }
}

/** What pressing a member's line does: the commander picks them; the task picked is proposed for them; the first role is picked for them, then the last role is proposed for them */
export function pressMember(step: Step, picked: Picked, view: PlayerView, member: number): Press | null {
  const light = memberState(step, picked, view, member)
  if (!light?.pressable) return null
  switch (step.kind) {
    case "pick":
      return send({ type: "pick", member })
    case "propose":
      if (step.about === "handover" && picked.kind === "task") return send({ type: "propose", task: picked.task, to: member })
      if (step.about === "roles") {
        if (picked.kind !== "first") return choose({ kind: "first", member })
        return picked.member === member ? choose(NOTHING) : send({ type: "propose", first: picked.member, last: member })
      }
      return null
    default:
      return null
  }
}

/** A button beside the hand: its label, its tone, the pass icon in place of the label (the label is then what a screen reader says), and what it does */
export type Button = { label: string; tone: "primary" | "neutral"; icon?: "pass"; press: Press }

/**
 * The buttons beside the hand, the lowest first: the choices that have no object. JARVIS's seat after the commander or after the other player; the commander's answer, yes or no (well or ill in mission 5); the distress signal to the left or to the right (one
 * button at two players, where the side changes nothing), and the pass icon for no signal; the pass icon for no task handed over; the yes and no to a proposal; the pass icon for "nothing more" in the window; and, for the leader who may communicate, the
 * button that turns the hand to the card to communicate, and back
 */
export function buttonsOf(step: Step, picked: Picked, words: Vocabulary, names: Pick<Names, "player">): Button[] {
  switch (step.kind) {
    case "seat":
      return [
        { label: fill(words.seatAfterPlayer, { player: names.player(step.other) }), tone: "neutral", press: send({ type: "seatJarvis", after: "player" }) },
        { label: words.seatAfterMe, tone: "primary", press: send({ type: "seatJarvis", after: "commander" }) },
      ]
    case "tokens":
      return [{ label: words.keepTokens, tone: "neutral", icon: "pass", press: send({ type: "skip" }) }]
    case "answer":
      return [
        { label: step.well ? words.answerIll : words.answerNo, tone: "neutral", press: send({ type: "answer", yes: false }) },
        { label: step.well ? words.answerWell : words.answerYes, tone: "primary", press: send({ type: "answer", yes: true }) },
      ]
    case "propose":
      if (step.about === "distress") {
        const pass: Button = { label: words.noDistress, tone: "neutral", icon: "pass", press: send({ type: "skip" }) }
        if (step.players === 2) return [pass, { label: words.distressSend, tone: "primary", press: send({ type: "propose", side: "left" }) }]
        return [pass, { label: words.distressRight, tone: "primary", press: send({ type: "propose", side: "right" }) }, { label: words.distressLeft, tone: "primary", press: send({ type: "propose", side: "left" }) }]
      }
      if (step.about === "handover") return [{ label: words.noHandover, tone: "neutral", icon: "pass", press: send({ type: "skip" }) }]
      return []
    case "consider":
      return [
        { label: words.refuse, tone: "neutral", press: send({ type: "refuse" }) },
        { label: words.accept, tone: "primary", press: send({ type: "accept" }) },
      ]
    case "radio":
      return step.pending ? [{ label: words.nothingMore, tone: "neutral", icon: "pass", press: send({ type: "skip" }) }] : []
    case "play":
      if (!step.lead || step.jarvis || step.communicable.length === 0) return []
      return [picked.kind === "radio" ? { label: words.playInstead, tone: "neutral", press: choose(NOTHING) } : { label: words.communicate, tone: "neutral", press: choose({ kind: "radio" }) }]
    default:
      return []
  }
}

/** The member who gets the viewer's card in the distress pass: the other player at two players, else the next member clockwise to the left and the one before to the right (the crew's order) */
export function receiverOf(view: PlayerView, member: number, side: Side): number {
  const players = view.members.filter((each) => each.playerId !== null)
  if (players.length === 2) return players.find((each) => each.member !== member)!.member
  const at = view.order.indexOf(member)
  const n = view.order.length
  return view.order[(at + (side === "left" ? 1 : n - 1)) % n]!
}

/** The names the prompt and the history speak: a member (a player's nickname, or JARVIS), a card, a task card */
export type Names = { member: (member: number) => string; player: (playerId: string) => string; card: (face: Pick<Face, "type">) => string; task: (card: TaskKey) => string; color: (color: Color) => string }

/** What the viewer is told to do, in the game's words, for the ticker: nothing when there is nothing to do */
export function promptOf(step: Step, picked: Picked, view: PlayerView, words: Vocabulary, names: Names): string | null {
  switch (step.kind) {
    case "seat":
      return fill(words.promptSeat, { player: names.player(step.other) })
    case "tokens":
      if (picked.kind === "token") return words.promptTokenTarget
      return step.move === "swap" ? words.promptTokensSwap : words.promptTokensShift
    case "take":
      return step.jarvis ? words.promptTakeJarvis : words.promptTake
    case "answer":
      return step.jarvis ? words.promptAnswerJarvis : words.promptAnswer
    case "pick":
      return pickPrompt(step.about, words)
    case "propose":
      if (step.about === "distress") return words.promptDistress
      if (step.about === "handover") return picked.kind === "task" ? words.promptHandoverTo : words.promptHandover
      return picked.kind === "first" ? words.promptRolesLast : words.promptRolesFirst
    case "consider":
      return proposalSentence(step.proposal, view, words, names)
    case "give":
      return step.gift === null && view.me ? fill(words.promptGive, { player: names.member(receiverOf(view, view.me.member, view.side ?? "left")) }) : null
    case "radio":
      return step.pending ? words.promptWindow : null
    case "play":
      if (picked.kind === "radio") return words.promptCommunicate
      if (step.jarvis) return words.promptJarvis
      if (step.lead) return step.communicable.length > 0 ? words.promptLeadOrCommunicate : words.promptLead
      if (step.led === null) return words.promptLead
      return step.led === "rocket" ? words.promptFollowRocket : fill(words.promptFollow, { color: names.color(step.led) })
    default:
      return null
  }
}

/** What the commander's pick is for, said by what the step is about */
function pickPrompt(about: Extract<Step, { kind: "pick" }>["about"], words: Vocabulary): string {
  switch (about) {
    case "decision":
      return words.promptPickDecision
    case "distribution":
      return words.promptPickDistribution
    case "question":
      return words.promptPickQuestion
    case "silence":
      return words.promptPickSilence
  }
}

/**
 * A choice proposed to the crew, said with the name of who proposed it: the distress signal and its side (no side at two players, where it changes nothing), the task handed over and to whom, mission 50's two roles. `taskAt` names the task card at a place of
 * the row. The prompt says the proposal on the table with it, and the history each proposal of the log
 */
export function choiceSentence(by: string, choice: Choice, players: number, words: Vocabulary, names: Names, taskAt: (at: number) => string): string {
  if ("side" in choice) {
    if (players === 2) return fill(words.considerDistress, { player: by })
    return fill(choice.side === "left" ? words.considerDistressLeft : words.considerDistressRight, { player: by })
  }
  if ("task" in choice) return fill(words.considerHandover, { player: by, task: taskAt(choice.task), member: names.member(choice.to) })
  return fill(words.considerRoles, { player: by, first: names.member(choice.first), last: names.member(choice.last) })
}

/** The proposal on the table, said */
function proposalSentence(proposal: ProposalView, view: PlayerView, words: Vocabulary, names: Names): string {
  const players = view.members.filter((member) => member.playerId !== null).length
  return choiceSentence(names.player(proposal.by), proposal.choice, players, words, names, (at) => {
    const card = view.tasks[at]?.card
    return card ? names.task(card) : ""
  })
}
