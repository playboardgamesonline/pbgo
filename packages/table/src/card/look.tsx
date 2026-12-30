"use client"

import { createContext, type ReactNode, useContext, useMemo } from "react"
import { CARD_SETTINGS } from "./settings"
import { CARD_STATE_SETTINGS } from "./states"

type StateSettings = typeof CARD_STATE_SETTINGS

/**
 * How the cards of a game stand for the player, where it is not the table's: the states (the blooms, the lifts, the growth, how fast and how springy) and the shine under the pointer. A game wraps its board in `CardLook` to give its own; what it does not
 * give is the table's, which the debug panel still tunes live.
 */
export type CardLookProps = {
  /** The knobs of the states the game sets, over `CARD_STATE_SETTINGS` */
  states?: Partial<StateSettings>
  /** The opacity of the shine that follows the pointer over a hovered card, over `CARD_SETTINGS.gloss` (0: none) */
  gloss?: number
  /** The body of the cards: how thick they are (`CardBody`). Without it a card is a sheet of paper, as thin as `CARD_SETTINGS.thickness` */
  body?: CardBody
  /** How the cards move where it is not the table's way: the bounce of a card that lands and the hop of one that is turned over (`CardMotion`) */
  motion?: CardMotion
  children: ReactNode
}

/** The motion of a card, for a table whose cards move as toys do: they bounce where they land and hop as they turn over. Nothing of it plays for a visitor who asks for less motion */
export type CardMotion = {
  /** How much a card that lands is squashed before it springs back, 0 to 1 (default 0: it lands flat) */
  land?: number
  /** How high a card rises as it turns over where it lies, as a share of its height (default 0: it turns in place) */
  hop?: number
  /** Seconds a card takes to turn over where it lies, about (default: as fast as it glides) */
  turn?: number
}

/** The body of a card, for a table whose cards are thick and stand out of it, as the pieces of a toy do. A card that lies on the table lays no shadow on it: a shadow under a card says that it floats */
export type CardBody = {
  /** The thickness of a card, as a share of its width, over `CARD_SETTINGS.thickness` */
  thickness?: number
  /** The colour of its edge, drawn round the card. Without one no edge is drawn, and the cards of a pile are told apart by their faces alone: a light one is for the cards that are dark to their borders */
  edge?: string
}

/** The body of the cards of the platform's tables: thick enough for their edge to be seen */
export const CARD_BODY: CardBody = { thickness: 0.035 }

/** How the cards of the platform's tables move: a small give where they land and a hop as they are turned over (the "Supple" style of `MOTION`) */
export const CARD_MOTION: CardMotion = { land: 0.15, hop: 0.22, turn: 0.14 }

type Look = { states: StateSettings; gloss: () => number; body: CardBody; motion: CardMotion }

const NO_BODY: CardBody = {}
const NO_MOTION: CardMotion = {}

const TABLE_LOOK: Look = { states: CARD_STATE_SETTINGS, gloss: () => CARD_SETTINGS.gloss, body: NO_BODY, motion: NO_MOTION }

const CardLookContext = createContext<Look>(TABLE_LOOK)

/** The settings of the states as a card reads them on a frame: the game's where it gives them, else the table's, read live so that the debug panel still tunes the rest */
export function overStates(own: Partial<StateSettings>): StateSettings {
  return new Proxy(CARD_STATE_SETTINGS, { get: (target, key) => (key in own ? own[key as keyof StateSettings] : target[key as keyof StateSettings]) })
}

/** Gives the cards drawn inside it the game's own look (`CardLookProps`) */
export function CardLook({ states, gloss, body, motion, children }: CardLookProps) {
  const look = useMemo<Look>(() => ({ states: states ? overStates(states) : CARD_STATE_SETTINGS, gloss: gloss === undefined ? TABLE_LOOK.gloss : () => gloss, body: body ?? NO_BODY, motion: motion ?? NO_MOTION }), [states, gloss, body, motion])
  return <CardLookContext.Provider value={look}>{children}</CardLookContext.Provider>
}

/** The look of the cards where a card is drawn: the game's (`CardLook`), else the table's */
export const useCardLook = (): Look => useContext(CardLookContext)

/**
 * One step of a damped spring that takes `value` to `to` in about `settle` seconds, overshooting by about `bounce` (0: none, which is a critically damped glide). `velocity` is kept by the caller between frames. Pure, so the test reads it frame by frame.
 */
export function springStep(value: number, velocity: number, to: number, settle: number, bounce: number, dt: number): { value: number; velocity: number } {
  const omega = (2 * Math.PI) / Math.max(0.01, settle)
  const zeta = Math.max(0.05, 1 - bounce)
  // Small steps keep the spring steady at any frame rate: a slow frame is played as several short ones, and a frame longer than a tenth of a second as a tenth
  const span = Math.min(Math.max(0, dt), 0.1)
  const steps = Math.max(1, Math.ceil(span / (1 / 240)))
  const step = span / steps
  let x = value
  let v = velocity
  for (let i = 0; i < steps; i++) {
    v += (omega * omega * (to - x) - 2 * zeta * omega * v) * step
    x += v * step
  }
  return { value: x, velocity: v }
}
