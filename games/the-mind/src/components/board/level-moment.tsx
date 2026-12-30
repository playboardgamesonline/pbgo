"use client"

import { type CardSize, type Pose, SCREEN_HAND_SETTINGS, ScreenHand, type ScreenHandView, screenMiddleLayout, Veil, Zone } from "@pbgo/table"
import { useEffect, useState } from "react"
import { Quaternion, type Texture, Vector3 } from "three"

/**
 * From one level to the next, in front of everybody (the owner, 2026-12-30): the card the level gave is held up and goes to the lives or the stars, then the card of the next level comes up from the bottom of the screen to its middle with its back up, turns over,
 * is read and goes to its place. The cards are dealt once it lies there (`laid`), never before.
 */
export type LevelStep = "gain" | "keep" | "back" | "face" | "land" | "laid"

/**
 * When the card won goes (`keep`), and when the card of the next level comes, after a card won (`back`) and without one (`bare`), in seconds from the end of the last move; then how long that card shows its back (`turn`), is read (`read`) and
 * takes to its place (`land`). All of it is shorter than the break of the engine (`NEXT_LEVEL_SECONDS`), by what the last move takes to play out.
 */
export const LEVEL_MOMENT = { keep: 1.2, back: 1.8, bare: 0.4, turn: 0.45, read: 1.3, land: 0.8 }

/** The step of the moment, null when there is none. `resting`: a level is cleared and its last move has played out; `gained`: it gave a card. `seen` is whether this board watched it: one that is opened during the break shows the card of the next level in its place */
export function useLevelMoment(resting: boolean, gained: boolean, seen: boolean): LevelStep | null {
  const [step, setStep] = useState<LevelStep | null>(null)
  useEffect(() => {
    const steps: [LevelStep | null, number][] = []
    const back = gained ? LEVEL_MOMENT.back : LEVEL_MOMENT.bare
    const face = back + LEVEL_MOMENT.turn
    if (!resting) steps.push([null, step === "laid" ? 0 : LEVEL_MOMENT.land])
    else if (!seen) steps.push(["laid", 0])
    else steps.push(...(gained ? ([["gain", 0], ["keep", LEVEL_MOMENT.keep]] as [LevelStep, number][]) : []), ["back", back], ["face", face], ["land", face + LEVEL_MOMENT.read], ["laid", face + LEVEL_MOMENT.read + LEVEL_MOMENT.land])
    const timers = steps.map(([next, seconds]) => setTimeout(() => setStep(next), seconds * 1000))
    return () => timers.forEach((timer) => clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the steps are laid out once, when the break begins and when it ends, never again at each step
  }, [resting, gained, seen])
  // The next level has begun before its card lay in its place (a clock ahead of this board): the card goes there now, and the deal waits for it
  return !resting && step !== null && step !== "laid" ? "land" : step
}

/** Nearer the camera than the hand, whose cards would come through it */
const HELD_IN = { ...SCREEN_HAND_SETTINGS, distance: SCREEN_HAND_SETTINGS.distance * 0.75 }
const TURNED = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)

/** A card held up in front of the players, that goes to a place of the table and comes from another, or from under the bottom of the screen */
type Held = { front: Texture; back: Texture; from?: Pose; to: Pose }

export function LevelMoment({ step, size, level, gain }: { step: LevelStep | null; size: CardSize; level: Held; gain: Held | null }) {
  if (step === null || step === "laid") return <Veil active={false} />
  const giving = step === "gain" || step === "keep"
  const held = giving ? gain : level
  const pose = (view: ScreenHandView): Pose => {
    if (step === "keep" || step === "land") return view.local(held!.to)
    const [middle] = screenMiddleLayout(1, view, size)
    return step === "back" ? { ...middle!, quaternion: TURNED } : middle!
  }
  const start = (view: ScreenHandView): Pose => {
    if (held!.from) return view.local(held!.from)
    const [middle] = screenMiddleLayout(1, view, size)
    return { ...middle!, position: middle!.position.clone().setY(-view.halfHeight - size.height * middle!.scale), quaternion: TURNED }
  }
  return (
    <>
      <Veil active={step !== "keep" && step !== "land"} opacity={0.6} />
      {held && (
        <ScreenHand settings={HELD_IN}>
          {(view) => <Zone layout={[pose(view)]} size={size} opening={false} remember={false} cards={[{ key: giving ? "gain" : "level", front: held.front, back: held.back, from: start(view), above: true, shadow: false }]} />}
        </ScreenHand>
      )}
    </>
  )
}
