"use client"

import { CARDS, type CharacterKey } from "@love-letter/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { Appear, PeekMarker, Picture, type Pose, ScreenHand, type ScreenHandView, screenMiddleLayout, type SequenceStep, Stamp, TableText, useLettering, useSequence, Veil, Zone, type ZoneCard } from "@pbgo/table"
import { useEffect, useMemo, useState } from "react"
import { CanvasTexture, SRGBColorSpace, Vector3 } from "three"
import { CARD } from "./layout"
import type { Medallions } from "./medallions"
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

/** What the table still draws as it was while the last move is read: the player whose plate keeps the turn crown, and the players knocked out who are drawn still in */
export type Holds = { crown: string | null; still: ReadonlySet<string>; played: number | null }
export const NO_HOLDS: Holds = { crown: null, still: new Set(), played: null }
type Holding = { v: number; holds: Holds }

/**
 * What the table holds back while the last move plays out (`timelineOf`): the crown stays on the player who played until the next player draws, and a player that the move knocks out keeps their hand and no word Out until they lay it down, so that a Guard's or a
 * Baron's answer is read before anybody leaves the round. A short film of the table kit, like a reveal, started again when the move changes.
 */
export function useHolds(
  v: number,
  playing: boolean,
  { mover, passAt, outAt, heldPlay = null }: { mover: string | null; passAt: number; outAt: ReadonlyMap<string, number>; heldPlay?: { id: number; until: number } | null },
): Holds {
  const times = [...new Set([passAt, ...outAt.values(), ...(heldPlay ? [heldPlay.until] : [])])].sort((a, b) => a - b)
  const at = (t: number): Holds => ({
    crown: mover !== null && t < passAt ? mover : null,
    still: new Set([...outAt].filter(([, out]) => t < out).map(([id]) => id)),
    played: heldPlay && t < heldPlay.until ? heldPlay.id : null,
  })
  const start: Holding = { v, holds: at(0) }
  const steps = times.map((t): SequenceStep<Holding> => [t * 1000, { v, holds: at(t) }])
  const active = playing && (mover !== null || outAt.size > 0 || heldPlay !== null)
  const { state } = useSequence<Holding>({ active, start, final: { v: 0, holds: NO_HOLDS }, steps, key: v })
  // the first frame of a move comes before the film's first step: it holds what the move starts with, so that the crown and the word Out never flash
  if (!active) return NO_HOLDS
  return state?.v === v ? state.holds : start.holds
}

export type RevealProps = {
  reveal: Reveal
  faces: Faces
  /** Where a card of a player's hand lies, for the faces that come out of a hand (the Priest's, the Baron's, the King's) */
  originOf: (playerId: string) => Pose
  /** Where a Guard's question is asked of a player: the card of their hand, and whether it stands (another player's, which the question stands over, in its plane, turned to the middle) or lies (the viewer's, at the foot of their line) */
  askedOf: (playerId: string) => { card: Pose; stands: boolean }
  /** The size of a card of the table, which a Guard's question is measured by */
  cardScale: number
  /** The value medallions of the faces, which a Guard's question shows */
  medallions: Medallions
  /** The viewer, if seated: a Guard's question asked of them fills the middle of their screen */
  meId: string | null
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

/** A Guard's question over the hand it is asked of: how big the medallion is beside a card of the table, the gap between the top of the hand's card and the question (in card heights), how high it floats over a card that lies (in card heights), and the mark at the medallion's right (the question mark, then the verdict that takes its place): how big it is beside the medallion and how far its centre is from the medallion's */
const QUESTION = { width: 0.9, gap: 0.12, rise: 1.2, mark: 0.72, apart: 0.9 }

/** The question mark, alone, in the gold of the game and its display font, outlined so that it reads on the table */
function paintMark(font: string, colors: { ink: string; outline: string }): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const g = canvas.getContext("2d")!
  g.font = `700 220px ${font}`
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.lineWidth = 14
  g.lineJoin = "round"
  g.strokeStyle = colors.outline
  g.strokeText("?", 128, 140)
  g.fillStyle = colors.ink
  g.fillText("?", 128, 140)
  return canvas
}

/**
 * A Guard's guess, asked over the hand of the player it is asked of, as a player would ask it across the table (the owner's call, 2026-12-05): the medallion of the value named, cut out of its face, and at its right a question mark, "do you have it?". Then the answer
 * takes the question mark's place, beside the medallion and never over it (2026-12-06), with no word, so that every player reads it at once: a ring with a check in the gold of the game is thumped there when the player held that character, a white cross when they did
 * not. The history of the ticker says it in words.
 */
function Question({ at, type, hit, cardScale, medallions }: { at: { card: Pose; stands: boolean }; type: CharacterKey; hit: boolean; cardScale: number; medallions: Medallions }) {
  const width = QUESTION.width * CARD.width * cardScale
  const picture = <QuestionPicture type={type} hit={hit} width={width} medallions={medallions} />
  const { card, stands } = at
  if (!stands) return <group position={[card.position.x, card.position.y + QUESTION.rise * CARD.height * cardScale, card.position.z]}>{picture}</group>
  // over another player's hand: in the plane of their card, just above its top edge, and turned over to be read from the middle of the table (the owner's call, 2026-12-06)
  const above = (CARD.height * card.scale) / 2 + QUESTION.gap * CARD.height * card.scale + width / 2
  return (
    <group position={card.position} quaternion={card.quaternion}>
      {/* a card of the table stands in its own x-y plane, its height up y and its face toward +z, its owner: the picture, which lies in x-z with its top toward -z, is stood up in that plane, then turned half round to face the middle */}
      <group position={[0, above, 0]} rotation-y={Math.PI}>
        <group rotation-x={Math.PI / 2}>{picture}</group>
      </group>
    </group>
  )
}

/** A Guard's question asked of the viewer, on their screen: the medallion and its mark as big as `ON_SCREEN.size` of the screen's half height, centred, over everything, and under it, small, who asks (the owner's call, 2026-12-13) */
const ON_SCREEN = { size: 0.42, y: 0.12, name: 0.09, nameGap: 0.62 }

function ScreenQuestion({ by, type, hit, medallions }: { by: string; type: CharacterKey; hit: boolean; medallions: Medallions }) {
  const { nickname } = useGame()
  const { theme } = useSiteSettings()
  const { display } = useLettering()
  return (
    <>
    <Veil active opacity={REVEAL_VEIL} />
    <ScreenHand>
      {(screen) => {
        const width = screen.halfHeight * ON_SCREEN.size
        return (
          <group position={[0, screen.halfHeight * ON_SCREEN.y, -screen.distance]} rotation-x={Math.PI / 2}>
            <QuestionPicture type={type} hit={hit} width={width} medallions={medallions} above />
            <Appear>
              <TableText text={nickname(by)} style={{ color: theme.foreground, shadow: "rgba(0,0,0,0.6)|12|4" }} height={screen.halfHeight * ON_SCREEN.name} position={[0, 0.02, width * ON_SCREEN.nameGap]} font={display} layer={30} />
            </Appear>
          </group>
        )
      }}
    </ScreenHand>
    </>
  )
}

/** How dark the table goes behind what is shown on the viewer's screen alone: a Guard's question asked of them, a card they are shown */
const REVEAL_VEIL = 0.5

/** The medallion of the value named and its mark, the question mark then the verdict, centred together round the origin, lying in x-z: `width` is the medallion's */
function QuestionPicture({ type, hit, width, medallions, above = false }: { type: CharacterKey; hit: boolean; width: number; medallions: Medallions; above?: boolean }) {
  const { theme } = useSiteSettings()
  const { display } = useLettering()
  const medallion = medallions[type]?.color
  const mark = useMemo(() => {
    const texture = new CanvasTexture(paintMark(display, { ink: theme.accent, outline: theme.surfaceDark }))
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [display, theme.accent, theme.surfaceDark])
  const verdict = useMemo(() => verdictTexture(hit), [hit])
  // the question mark goes the moment the verdict lands in its place
  const [answered, setAnswered] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setAnswered(true), VERDICT.delay * 1000)
    return () => clearTimeout(timer)
  }, [])
  const markWidth = width * QUESTION.mark
  // the medallion and its mark, centred together
  const span = width / 2 + width * QUESTION.apart + markWidth / 2
  const medallionX = -span / 2 + width / 2
  const markX = medallionX + width * QUESTION.apart
  return (
    <>
      <Appear>
        {medallion && <Picture texture={medallion} width={width} at={{ x: medallionX }} above={above} />}
        {!answered && <Picture texture={mark} width={markWidth} at={{ x: markX }} above={above} />}
      </Appear>
      <Stamp delay={VERDICT.delay} duration={VERDICT.duration} drop={VERDICT.drop}>
        <Picture texture={verdict} width={markWidth} at={{ x: markX }} lift={0.01} color={hit ? theme.accent : theme.foreground} above={above} />
      </Stamp>
    </>
  )
}

/** How big the avatar of a Priest's look is beside a card of the table, and how high it floats over the viewer's place (in card heights) */
const PEEK = { size: 0.8, rise: 0.9 }

/** A Priest's look the viewer is not told: the avatar of the player who looked, with an eye (`PeekMarker` of the kit), over the card looked at, in its plane as a Guard's question stands */
function Peek({ by, at, cardScale }: { by: string; at: { card: Pose; stands: boolean }; cardScale: number }) {
  const { theme } = useSiteSettings()
  const size = PEEK.size * CARD.width * cardScale
  const marker = (
    <Appear>
      <PeekMarker by={by} size={size} fill={theme.accent} ink={theme.surfaceDark} />
    </Appear>
  )
  const { card, stands } = at
  if (!stands) return <group position={[card.position.x, card.position.y + PEEK.rise * CARD.height * cardScale, card.position.z]}>{marker}</group>
  return (
    <group position={card.position} quaternion={card.quaternion}>
      <group position={[0, 0, -0.02]} rotation-y={Math.PI}>
        <group rotation-x={Math.PI / 2}>{marker}</group>
      </group>
    </group>
  )
}

/**
 * A reveal: the faces it is about (a back for a card the viewer was not told) side by side in the middle of the viewer's screen, big and square to it, over everything (the owner's call, 2026-12-13: what a player is shown is for their eyes, not laid on the table). A Priest's look and a Baron's comparison come out of the hands they are about. A Guard's guess is a question over the hand it
 * is asked of, and no face. What happened is not written here: the history of the ticker says it, as it says every move.
 */
export function RevealView({ reveal, faces, originOf, askedOf, cardScale, medallions, meId }: RevealProps) {
  const { cards, event } = reveal
  if (event.kind === "guess") {
    if (event.target === meId) return <ScreenQuestion by={event.by} type={event.guess} hit={event.hit} medallions={medallions} />
    return <Question at={askedOf(event.target)} type={event.guess} hit={event.hit} cardScale={cardScale} medallions={medallions} />
  }
  // a look, a comparison or a trade the viewer was not part of shows no back of a card: a Priest's look is the avatar of who looked, with an eye, on the card looked at; the others are told by the ticker
  if (cards.every((type) => type === null)) return event.kind === "look" ? <Peek by={event.by} at={askedOf(event.target)} cardScale={cardScale} /> : null
  return <ScreenReveal reveal={reveal} faces={faces} originOf={originOf} />
}

/**
 * When the faces of a reveal on the viewer's screen move, as shares of its time: a Baron's two cards come together and part (`clash`, `part`), the weaker one goes grey (`grey`) and then sinks away to the table (`leave`); a King's two cards change places (`swap`). How
 * far they come together, a share of a card's width, and where the card that leaves goes: below the bottom edge, smaller
 */
const DUEL = { clash: 0.22, part: 0.32, grey: 0.4, leave: 0.68, swap: 0.4, closer: 0.32, sink: 1.6, shrink: 0.45 }

/** The phase of a reveal on the screen, from when it began: one of the moments of `DUEL`, in order */
function usePhase(duration: number, moments: readonly number[]): number {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    const timers = moments.map((share, i) => setTimeout(() => setPhase(i + 1), share * duration * 1000))
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the moments of one reveal do not change while it is shown
  }, [duration])
  return phase
}

/**
 * The faces of a reveal in the middle of the viewer's screen, as real cards, square to them over a darkened table (the owner's call, 2026-12-13): a Priest's look, one card; a Baron's comparison, the two cards that meet, the weaker going grey and sinking away to the table
 * (a tie keeps both); a King's trade, the two cards changing places
 */
function ScreenReveal({ reveal, faces, originOf }: { reveal: Reveal; faces: Faces; originOf: (playerId: string) => Pose }) {
  const { cards, owners, kind, duration } = reveal
  const compare = kind === "compare" && cards[0] && cards[1]
  const loser = compare ? (CARDS[cards[0]!].value < CARDS[cards[1]!].value ? 0 : CARDS[cards[1]!].value < CARDS[cards[0]!].value ? 1 : -1) : -1
  const phase = usePhase(duration, kind === "swap" ? [DUEL.swap] : [DUEL.clash, DUEL.part, DUEL.grey, DUEL.leave])
  const layout = (screen: ScreenHandView): Pose[] => {
    const poses = screenMiddleLayout(cards.length, screen, CARD_SIZE)
    if (cards.length !== 2) return poses
    const width = CARD_SIZE.width * poses[0]!.scale
    if (kind === "swap" && phase >= 1) return [poses[1]!, poses[0]!]
    if (kind !== "compare") return poses
    return poses.map((pose, i) => {
      const toward = i === 0 ? 1 : -1
      const position = pose.position.clone()
      if (phase === 1) position.x += toward * width * DUEL.closer
      if (phase >= 4 && i === loser) return { ...pose, position: position.add(new Vector3(0, -screen.halfHeight * DUEL.sink, 0)), scale: pose.scale * DUEL.shrink }
      return { ...pose, position }
    })
  }
  return (
    <>
      <Veil active opacity={REVEAL_VEIL} />
      <ScreenHand>
        {(screen) => (
          <Zone
            layout={layout(screen)}
            size={CARD_SIZE}
            cards={cards.map(
              (type, i): ZoneCard => ({
                key: `reveal-${reveal.at}-${i}`,
                front: type ? faces.face(type) : faces.back,
                back: faces.back,
                above: true,
                ...(phase >= 3 && i === loser ? { state: "out" as const } : {}),
                from: owners[i] ? { ...screen.local(originOf(owners[i]!)), delay: 0 } : undefined,
              }),
            )}
          />
        )}
      </ScreenHand>
    </>
  )
}
