"use client"

import { usePlayHeld } from "@pbgo/core/lib/round-moment"
import { type CardState, stateLook } from "../card/states"
import { useCardBlooms } from "../card/theme"
import type { Spot } from "../layout"
import { Aura } from "./aura"
import { mix } from "./lift"
import { CLEAN_ZONE, choiceGlow } from "./zone-light"

export type ZoneGlowProps = {
  /** The rectangle the light goes round, in world units: its width along x and its depth along z */
  size: { width: number; depth: number }
  /** Where it lies and which way it faces (default: the middle of the frame it is drawn in, unturned) */
  frame?: Spot
  /** The state of the zone, the states of `Card`: `interactive` while it can be chosen, `hover` under the pointer or the keyboard focus, `pressed` while it is down, `selected` once picked. Any other state has no light */
  state: CardState
  /** How high above the table it lies (`AURA.height` by default): under the cards that lie in it */
  y?: number
  /** Seconds it waits before it comes on (`delay` of `Aura`): the zones a picked card can go to come on one after the other, from the card outward (`staggerOf`) */
  delay?: number
}

/**
 * The light of a zone that can be chosen: the clean light of a zone of a card game round it (`CLEAN_ZONE`: a crisp line, a faint flat fill, a tight glow), as strong as its state says (`choiceGlow`), in the colour the game gives a card in that state
 * (`UI_THEME.card`). What shows a player that can be chosen, round their cards and their plate, in the state that what the visitor does to their `Hotspot` gives (`effectiveState("interactive", touch)`), or a row of cards that can be taken one by
 * one. A light of the table, the same in every game whatever its cards look like: a game whose cards are barely lit (`CardLook`) still shows what can be chosen. It takes no pointer: the `Hotspot`, or the cards, take it, and the board says the state.
 * It is dark while nobody may play (`usePlayHeld`: the table opens, puts a round away or deals the next one), like everything a player acts with.
 */
export function ZoneGlow({ size, frame, state, y, delay }: ZoneGlowProps) {
  const blooms = useCardBlooms()
  const waiting = usePlayHeld()
  const bloom = blooms[stateLook(state).theme ?? "interactive"]
  return <Aura size={size} frame={frame} y={y} strength={waiting ? 0 : choiceGlow(state) * bloom.strength} color={bloom.color} bright={mix(bloom.color, "#ffffff", 0.25)} look={CLEAN_ZONE} delay={delay} />
}
