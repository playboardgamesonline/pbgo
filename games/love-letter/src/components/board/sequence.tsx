"use client"

import type { CharacterKey } from "@love-letter/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { Picture, type Pose, type SequenceStep, Stamp, useSequence, Zone, type ZoneCard } from "@pbgo/table"
import { useMemo } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { MIDDLE, revealPoses } from "./layout"
import type { Reveal } from "./pacing"
import { CARD_SIZE, type Faces } from "./textures"

/** What is on the table to be read: the reveal of the move `v` that is shown now, if one is */
type Showing = { v: number; reveal: Reveal | null }
const NOTHING: Showing = { v: 0, reveal: null }

/**
 * The reveal of the last move that is on the table now, if one is: the log says what was shown and to whom, and `timelineOf` when, so the board shows each in its turn for the time it takes to read, and then it is gone. A reveal is for the eyes of the viewer, so it
 * is no part of the table (the view): nothing in the state remembers it. It is a short film of the table kit (`useSequence`), started again when the move changes (`v`), and a reveal of an older move is never shown.
 */
export function useReveal(v: number, reveals: readonly Reveal[]): Reveal | null {
  // shown at its moment, gone when it has been read: two reveals of one move follow each other, the one that ends before the next begins
  const steps = reveals.flatMap((reveal): SequenceStep<Showing>[] => [
    [reveal.at * 1000, { v, reveal }],
    [(reveal.at + reveal.duration) * 1000, { v, reveal: null }],
  ])
  const { state } = useSequence<Showing>({ active: reveals.length > 0, start: NOTHING, final: NOTHING, steps, key: v })
  return state?.v === v ? state.reveal : null
}

export type RevealProps = {
  reveal: Reveal
  faces: Faces
  /** Where a card of a player's hand lies, for the faces that come out of a hand (the Priest's, the Baron's, the King's) */
  originOf: (playerId: string) => Pose
  /** A face clicked is zoomed to be read (`Lens` of the screen); a back has nothing to read */
  onZoom: (id: number, type: CharacterKey) => void
}

/** How a Guard's verdict lands on the face it named: when after the face (seconds), how long the thump takes, and how big it is over the face */
const VERDICT = { delay: 0.9, duration: 0.45, drop: 0.8, width: 0.85, lift: 0.08 }

/** The mark of a Guard's verdict, white, to be tinted: a ring with a check in it when the guess hits, a cross when it misses */
function paintVerdict(hit: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const g = canvas.getContext("2d")!
  g.strokeStyle = "#ffffff"
  g.lineCap = "round"
  g.lineJoin = "round"
  g.shadowColor = "rgba(0, 0, 0, 0.55)"
  g.shadowBlur = 14
  g.lineWidth = 16
  g.beginPath()
  g.arc(128, 128, 104, 0, Math.PI * 2)
  g.stroke()
  g.lineWidth = 26
  g.beginPath()
  if (hit) {
    g.moveTo(78, 132)
    g.lineTo(114, 168)
    g.lineTo(180, 92)
  } else {
    g.moveTo(88, 88)
    g.lineTo(168, 168)
    g.moveTo(168, 88)
    g.lineTo(88, 168)
  }
  g.stroke()
  return canvas
}

/** The two marks, painted once for the page */
const verdicts = new Map<boolean, CanvasTexture>()
function verdictTexture(hit: boolean): CanvasTexture {
  let texture = verdicts.get(hit)
  if (!texture) {
    texture = new CanvasTexture(paintVerdict(hit))
    texture.colorSpace = SRGBColorSpace
    verdicts.set(hit, texture)
  }
  return texture
}

/**
 * Whether a Guard's guess hit, said with no word, so that every player reads it at once (the owner asked for it, 2026-11-29): the face it named lights up and a check in the gold of the game is thumped onto it when the player held that character, and it goes dim
 * under a cross when they did not. The history of the ticker says it in words.
 */
function Verdict({ hit }: { hit: boolean }) {
  const { theme } = useSiteSettings()
  const texture = useMemo(() => verdictTexture(hit), [hit])
  const [pose] = revealPoses(1)
  return (
    <group position={[pose!.position.x, MIDDLE.reveal.y + VERDICT.lift, pose!.position.z]}>
      <Stamp delay={VERDICT.delay} duration={VERDICT.duration} drop={VERDICT.drop}>
        <Picture texture={texture} width={VERDICT.width * MIDDLE.reveal.scale} color={hit ? theme.accent : theme.foreground} />
      </Stamp>
    </group>
  )
}

/**
 * A reveal on the table: the faces it is about (a back for a card the viewer was not told) side by side in the middle, over everything. A Priest's look and a Baron's comparison come out of the hands they are about. What happened is not written here: the history of the
 * ticker says it, as it says every move.
 */
export function RevealView({ reveal, faces, originOf, onZoom }: RevealProps) {
  const { cards, owners, event } = reveal
  // a Guard's guess says whether it hit: the face it named lights up, or goes dim, and its mark lands on it
  const verdict = event.kind === "guess" ? event.hit : null
  return (
    <>
      <Zone
        layout={revealPoses(cards.length)}
        size={CARD_SIZE}
        cards={cards.map(
          (type, i): ZoneCard => ({
            key: `reveal-${reveal.at}-${i}`,
            front: type ? faces.face(type) : faces.back,
            back: faces.back,
            above: true,
            from: owners[i] ? { ...originOf(owners[i]!), delay: 0 } : undefined,
            ...(verdict === null ? (type ? { onPress: () => onZoom(-100 - i, type) } : {}) : { state: verdict ? "selected" : "disabled" }),
          }),
        )}
      />
      {verdict !== null && <Verdict hit={verdict} />}
    </>
  )
}
