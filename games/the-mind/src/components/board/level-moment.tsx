"use client"

import { type CardSize, type Pose, SCREEN_HAND_SETTINGS, ScreenHand, type ScreenHandView, screenMiddleLayout, Veil, Zone } from "@pbgo/table"
import { useEffect, useState } from "react"
import { Quaternion, type Texture, Vector3 } from "three"

/**
 * From one level to the next, in front of everybody (the owner, 2026-12-30): the card the level gave is held up and goes to the lives or the stars, then the card of the next level comes to the middle of the screen with its back up, turns over and
 * stays until the clock of the break deals. It goes to its place then, while the cards go out.
 */
export type LevelStep = "gain" | "keep" | "back" | "face" | "land"

/** When each step begins, in seconds from the end of the last move, with a card won and without, and how long the card of the level takes to its place once the next level begins */
export const LEVEL_MOMENT = { keep: 1.7, back: 2.5, bare: 0.7, turn: 0.55, land: 0.8 }

/** The step of the moment, null when there is none. `resting`: a level is cleared and its last move has played out; `gained`: it gave a card. `seen` is whether this board watched it: one that is opened during the break shows the card of the next level at once */
export function useLevelMoment(resting: boolean, gained: boolean, seen: boolean): LevelStep | null {
  const [step, setStep] = useState<LevelStep | null>(null)
  useEffect(() => {
    const steps: [LevelStep | null, number][] = []
    const back = gained ? LEVEL_MOMENT.back : LEVEL_MOMENT.bare
    if (!resting) steps.push([null, LEVEL_MOMENT.land])
    else if (!seen) steps.push(["face", 0])
    else steps.push(...(gained ? ([["gain", 0], ["keep", LEVEL_MOMENT.keep]] as [LevelStep, number][]) : []), ["back", back], ["face", back + LEVEL_MOMENT.turn])
    const timers = steps.map(([next, seconds]) => setTimeout(() => setStep(next), seconds * 1000))
    return () => timers.forEach((timer) => clearTimeout(timer))
  }, [resting, gained, seen])
  // The next level has begun: the card that was held up goes to its place
  return !resting && step !== null ? "land" : step
}

/** Nearer the camera than the hand, whose cards would come through it */
const HELD_IN = { ...SCREEN_HAND_SETTINGS, distance: SCREEN_HAND_SETTINGS.distance * 0.75 }
const TURNED = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)

/** A card held up in front of the players, that comes from a place of the table and goes to another */
type Held = { front: Texture; back: Texture; from: Pose; to: Pose }

export function LevelMoment({ step, size, level, gain }: { step: LevelStep | null; size: CardSize; level: Held; gain: Held | null }) {
  if (step === null) return <Veil active={false} />
  const giving = step === "gain" || step === "keep"
  const held = giving ? gain : level
  const pose = (view: ScreenHandView): Pose => {
    if (step === "keep" || step === "land") return view.local(held!.to)
    const [middle] = screenMiddleLayout(1, view, size)
    return step === "back" ? { ...middle!, quaternion: TURNED } : middle!
  }
  return (
    <>
      <Veil active={step !== "keep" && step !== "land"} opacity={0.6} />
      {held && (
        <ScreenHand settings={HELD_IN}>
          {(view) => <Zone layout={[pose(view)]} size={size} opening={false} remember={false} cards={[{ key: giving ? "gain" : "level", front: held.front, back: held.back, from: view.local(held.from), above: true, shadow: false }]} />}
        </ScreenHand>
      )}
    </>
  )
}
