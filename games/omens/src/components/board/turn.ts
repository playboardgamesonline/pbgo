import type { CardKey, PlayerView, SecretWay, Side } from "@omens/engine"
import { fill, type WordField, type Words } from "../../lib/words"

/**
 * What the viewer can do now and what they have picked for it. A card of the hand is picked (it rises a little), then the place it goes to is pressed: in front of a player, the player who sees it or gets it, the
 * discard. Only then is the move sent. Pure: the scene draws it and the ticker says it.
 */
export type Choice = { card: CardKey | null; player: string | null }
export const NO_CHOICE: Choice = { card: null, player: null }

export type ClientAction =
  | { type: "play"; card: number; front?: string }
  | { type: "law"; side: Side }
  | { type: "take"; target: string }
  | { type: "secret"; target: string; way: SecretWay }
  | { type: "absolute"; target: string }
  | { type: "choose"; card: number }
  | { type: "deal" }

/** Where a card picked goes: the place in front of a player (`front`), a player (`player`), or the discard */
export type Goal = { kind: "front" | "player"; id: string } | { kind: "discard" }

export type Step =
  | { kind: "none" }
  /** A card of the hand to pick, then one of `goals` to press */
  | { kind: "card"; playable: CardKey[]; card: CardKey | null; goals: Goal[] }
  /** The Law: lower or higher */
  | { kind: "law" }
  /** The card in front of one of these players to press */
  | { kind: "take"; players: string[] }
  /** One of these players to press: an exchange is asked at once, the Secret then asks who shows */
  | { kind: "player"; players: string[]; picked: string | null; ways: boolean }
  | { kind: "deal" }

/** What the viewer can do now, with what they have picked */
export function stepOf(view: PlayerView, choice: Choice): Step {
  const { me, phase } = view
  if (!me) return { kind: "none" }
  if (phase.kind === "between") return phase.dealer === me.id && !phase.clock ? { kind: "deal" } : { kind: "none" }
  if (phase.kind === "over") return { kind: "none" }
  if (phase.kind === "exchange" ? !phase.players.includes(me.id) || me.giving !== null : phase.player !== me.id) return { kind: "none" }
  const playable = me.hand.filter(({ id }) => me.playable.includes(id)).map(({ type }) => type)
  const card = choice.card && playable.includes(choice.card) ? choice.card : null
  const toCard = (goals: Goal[]): Step => ({ kind: "card", playable, card, goals: card ? goals : [] })
  switch (phase.kind) {
    case "play":
      return toCard([{ kind: "front", id: phase.front }, ...(card === "dream" ? me.targets.filter((id) => id !== phase.front).map((id): Goal => ({ kind: "front", id })) : [])])
    case "betrayal-give":
      return toCard([{ kind: "front", id: phase.target }])
    case "secret-show":
      return toCard([{ kind: "player", id: phase.to }])
    case "exchange":
      return toCard([{ kind: "player", id: phase.players.find((id) => id !== me.id)! }])
    case "luck":
      return toCard([{ kind: "discard" }])
    case "law":
      return { kind: "law" }
    case "jealousy":
    case "wrath":
    case "betrayal":
      return { kind: "take", players: me.targets }
    case "secret":
    case "absolute":
      return { kind: "player", players: me.targets, picked: phase.kind === "secret" && choice.player && me.targets.includes(choice.player) ? choice.player : null, ways: phase.kind === "secret" }
  }
}

/** The move that a card laid on a goal makes */
export function layCard(view: PlayerView, card: CardKey, goal: Goal): ClientAction | null {
  const held = view.me?.hand.find(({ type }) => type === card)
  if (!held) return null
  if (view.phase.kind !== "play") return { type: "choose", card: held.id }
  // A front is sent for the Dream alone: any other card has one place to go to
  return goal.kind === "front" && goal.id !== view.phase.front ? { type: "play", card: held.id, front: goal.id } : { type: "play", card: held.id }
}

const PROMPTS = {
  law: "promptLaw",
  jealousy: "promptJealousy",
  wrath: "promptWrath",
  betrayal: "promptBetrayal",
  "betrayal-give": "promptBetrayalGive",
  secret: "promptSecret",
  "secret-show": "promptSecretShow",
  absolute: "promptAbsolute",
  exchange: "promptExchange",
  luck: "promptLuck",
} as const satisfies Record<string, WordField>

/** What the viewer has to do now, for a visitor who does not see the screen: the ticker reads it out and never draws it */
export function promptOf(view: PlayerView, step: Step, words: Words, nickname: (id: string) => string): string | null {
  if (step.kind === "none" || step.kind === "deal") return null
  const { phase, me } = view
  if (phase.kind === "between" || phase.kind === "over") return null
  if (phase.kind === "play") return phase.front === me?.id ? words.promptPlay : fill(words.promptDreamAnswer, { name: nickname(phase.front) })
  return words[PROMPTS[phase.kind]]
}
