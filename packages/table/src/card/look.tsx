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
  children: ReactNode
}

type Look = { states: StateSettings; gloss: () => number }

const TABLE_LOOK: Look = { states: CARD_STATE_SETTINGS, gloss: () => CARD_SETTINGS.gloss }

const CardLookContext = createContext<Look>(TABLE_LOOK)

/** The settings of the states as a card reads them on a frame: the game's where it gives them, else the table's, read live so that the debug panel still tunes the rest */
export function overStates(own: Partial<StateSettings>): StateSettings {
  return new Proxy(CARD_STATE_SETTINGS, { get: (target, key) => (key in own ? own[key as keyof StateSettings] : target[key as keyof StateSettings]) })
}

/** Gives the cards drawn inside it the game's own look (`CardLookProps`) */
export function CardLook({ states, gloss, children }: CardLookProps) {
  const look = useMemo<Look>(() => ({ states: states ? overStates(states) : CARD_STATE_SETTINGS, gloss: gloss === undefined ? TABLE_LOOK.gloss : () => gloss }), [states, gloss])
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
