"use client"

import { CARDS, type CharacterKey } from "@love-letter/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { Appear, Picture, type Pose, type SequenceStep, Stamp, useLettering, useSequence, Zone, type ZoneCard } from "@pbgo/table"
import { useMemo } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { CARD, revealPoses } from "./layout"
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
  /** The size of a card of the table, which a Guard's question is measured by */
  cardScale: number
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

/** A Guard's question over the hand it is asked of: how big the disc is beside a card of the table, how far above the hand's card it floats, and how big the verdict's ring is beside the disc, which it rings */
const QUESTION = { width: 1.4, rise: 1.2, ring: 1.3 }

/** The disc of a Guard's question, painted in the game's colours and its display font: the value named and a question mark, "3?", on a dark disc in a gold ring */
function paintQuestion(value: number, font: string, colors: { fill: string; ring: string; ink: string }): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const g = canvas.getContext("2d")!
  g.shadowColor = "rgba(0, 0, 0, 0.5)"
  g.shadowBlur = 16
  g.fillStyle = colors.fill
  g.beginPath()
  g.arc(128, 128, 108, 0, Math.PI * 2)
  g.fill()
  g.shadowBlur = 0
  g.strokeStyle = colors.ring
  g.lineWidth = 12
  g.stroke()
  g.fillStyle = colors.ink
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.font = `700 118px ${font}`
  g.fillText(`${value}?`, 128, 136)
  return canvas
}

/**
 * A Guard's guess, asked over the hand of the player it is asked of, as a player would ask it across the table (the owner's call, 2026-12-05): a disc with the value named and a question mark, "do you have it?". Then the answer lands on it with no word, so that
 * every player reads it at once: a ring with a check in the gold of the game is thumped around it when the player held that character, a white cross when they did not. The history of the ticker says it in words.
 */
function Question({ at, type, hit, cardScale }: { at: Pose; type: CharacterKey; hit: boolean; cardScale: number }) {
  const { theme } = useSiteSettings()
  const { display } = useLettering()
  const question = useMemo(() => {
    const texture = new CanvasTexture(paintQuestion(CARDS[type].value, display, { fill: theme.surfaceDark, ring: theme.accent, ink: theme.foreground }))
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [type, display, theme.surfaceDark, theme.accent, theme.foreground])
  const verdict = useMemo(() => verdictTexture(hit), [hit])
  const width = QUESTION.width * CARD.width * cardScale
  return (
    <group position={[at.position.x, at.position.y + QUESTION.rise * CARD.height * cardScale, at.position.z]}>
      <Appear>
        <Picture texture={question} width={width} />
      </Appear>
      <Stamp delay={VERDICT.delay} duration={VERDICT.duration} drop={VERDICT.drop}>
        <Picture texture={verdict} width={width * QUESTION.ring} lift={0.01} color={hit ? theme.accent : theme.foreground} />
      </Stamp>
    </group>
  )
}

/**
 * A reveal on the table: the faces it is about (a back for a card the viewer was not told) side by side in the middle, over everything. A Priest's look and a Baron's comparison come out of the hands they are about. A Guard's guess is a question over the hand it
 * is asked of, and no face. What happened is not written here: the history of the ticker says it, as it says every move.
 */
export function RevealView({ reveal, faces, originOf, onZoom, cardScale }: RevealProps) {
  const { cards, owners, event } = reveal
  if (event.kind === "guess") return <Question at={originOf(event.target)} type={event.guess} hit={event.hit} cardScale={cardScale} />
  return (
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
          ...(type ? { onPress: () => onZoom(-100 - i, type) } : {}),
        }),
      )}
    />
  )
}
