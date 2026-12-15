"use client"

import {
  type CameraSettings,
  CardLook,
  Confetti,
  Curtain,
  Fireworks,
  MOTION_CLOCK,
  MOTION_STYLES,
  cardMotionOf,
  cardStatesOf,
  onTable,
  PackShuffle,
  type PackCard,
  type Pose,
  type SurfaceProps,
  TableSpot,
  TRANSITIONS,
  type Vignette,
  WinnerCamera,
  winnersFocus,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { forceReducedMotion } from "@pbgo/core/lib/use-motion"
import { useEffect, useMemo, useRef, useState } from "react"
import { back, CARD_SIZE, face } from "./art"
import { Stage, TableLabel } from "./parts"

// The transitions lab: one table where the transitions of the kit are played (`TRANSITIONS` of @pbgo/table), each from a button of the page: the opening (a curtain in the game's colours drawn aside onto the table, then the deal), the end of a
// round (the cards gather into one pack, it is riffled, it goes to the draw pile, the table breathes, then the deal), the end of a game (the camera goes to the winner's place, the table darkens around it, it rains confetti or fireworks), and a
// moment of the game told at the top of the screen (drawn by the page, over the canvas).

export type TransitionMoment = "opening" | "roundEnd" | "endOne" | "endApart" | "reset"
export type TransitionControl = (moment: TransitionMoment) => void
export type TransitionLook = { felt: string; curtain: string; trim: string; confetti: readonly string[] }
export type TransitionLabProps = { look: TransitionLook; reduced: boolean; slow: number; onControl: (control: TransitionControl | null) => void; onPhase: (phase: string) => void }

const BASE: CameraSettings = { tilt: 50, yaw: 0, distance: 21, fov: 34, targetX: 0, targetZ: -2.6 }
const VIGNETTE: Vignette = { strength: 0.62, reach: 0.38 }

type Spot = { x: number; z: number }
type Seat = { id: string; name: string; area: Spot; hand: Spot & { yaw: number } }
const SEATS: readonly Seat[] = [
  { id: "marly", name: "Marly", area: { x: -5.2, z: -2.6 }, hand: { x: -8.4, z: -2.6, yaw: Math.PI / 2 } },
  { id: "alex", name: "Alex", area: { x: 0, z: -6 }, hand: { x: 0, z: -8.7, yaw: 0 } },
  { id: "sam", name: "Sam", area: { x: 5.2, z: -2.6 }, hand: { x: 8.4, z: -2.6, yaw: -Math.PI / 2 } },
  { id: "me", name: "You", area: { x: 0, z: 0.6 }, hand: { x: 0, z: 3.2, yaw: 0 } },
]
const MIDDLE: Spot = { x: 0, z: -2.6 }
const DECK: Spot = { x: 3.4, z: 0.9 }
const PER_SEAT = 3
const HAND = 4

type Card = { id: string; n: number; down?: boolean; from?: Pose }
type Deal = { table: Record<string, Card[]>; hands: Record<string, Card[]> }

let ids = 0
const fresh = (prefix: string) => `${prefix}-${++ids}`
const numberOf = (i: number) => ((i * 7 + 3) % 36) + 1

const rowPoses = (at: Spot, count: number, down = false): Pose[] =>
  Array.from({ length: count }, (_, i) => onTable(at.x + (i - (count - 1) / 2) * 1.4, at.z, { y: 0.02 + i * 0.004, lean: `${at.x}-${at.z}-${i}`, leanAmplitude: 0.07, face: down ? "down" : "up" }))
const handPoses = (seat: Seat, count: number): Pose[] =>
  Array.from({ length: count }, (_, i) => {
    const t = (i - (count - 1) / 2) * 0.42
    return onTable(seat.hand.x + Math.cos(seat.hand.yaw) * t, seat.hand.z - Math.sin(seat.hand.yaw) * t, { face: "down", yaw: seat.hand.yaw, y: 0.02 + i * 0.006, scale: 0.72 })
  })
const DECK_POSES: Pose[] = Array.from({ length: 6 }, (_, i) => onTable(DECK.x, DECK.z, { face: "down", y: 0.02 + i * 0.012, lean: `deck-${i}`, leanAmplitude: 0.05 }))
const DECK_TOP: Pose = onTable(DECK.x, DECK.z, { face: "down", y: 0.12 })

/** A table in the middle of a round: cards in front of every player, a few in the middle, every hand held */
function midRound(round: number): Deal {
  const table: Record<string, Card[]> = { middle: [0, 1].map((i) => ({ id: fresh("m"), n: numberOf(round * 9 + i) })) }
  const hands: Record<string, Card[]> = {}
  SEATS.forEach((seat, s) => {
    table[seat.id] = Array.from({ length: PER_SEAT }, (_, i) => ({ id: fresh(seat.id), n: numberOf(round * 13 + s * 3 + i) }))
    hands[seat.id] = Array.from({ length: HAND }, (_, i) => ({ id: fresh(`${seat.id}-h`), n: numberOf(s * 5 + i) }))
  })
  return { table, hands }
}

/** A deal from the draw pile: every hand, one card at a time round the table, and one card face up in front of each player */
function dealt(round: number, step: number): Deal {
  const table: Record<string, Card[]> = { middle: [] }
  const hands: Record<string, Card[]> = {}
  SEATS.forEach((seat) => {
    hands[seat.id] = []
    table[seat.id] = []
  })
  let k = 0
  for (let r = 0; r < HAND; r++) SEATS.forEach((seat) => hands[seat.id]!.push({ id: fresh(`${seat.id}-h`), n: numberOf(round + k), from: { ...DECK_TOP, delay: k++ * step } }))
  SEATS.forEach((seat, s) => table[seat.id]!.push({ id: fresh(seat.id), n: numberOf(round * 3 + s), from: { ...DECK_TOP, delay: k++ * step } }))
  return { table, hands }
}

export function TransitionsLabScene({ look, reduced, slow, onControl, onPhase }: TransitionLabProps) {
  const cardBack = back()
  const kit = MOTION_STYLES.supple
  const camera = useMemo(() => ({ ...BASE }), [])
  const cameraRef = useMemo(() => ({ current: camera }), [camera])
  const surface: SurfaceProps = useMemo(
    () => ({ color: look.felt, layers: [{ kind: "felt", strength: 0.22, fibre: 18 }, { kind: "wear", strength: 0.6 }], resolution: 2048, tile: 10 }),
    [look.felt],
  )
  useEffect(() => {
    MOTION_CLOCK.scale = slow
  }, [slow])
  useEffect(() => {
    forceReducedMotion(reduced)
  }, [reduced])
  useEffect(
    () => () => {
      MOTION_CLOCK.scale = 1
      forceReducedMotion(null)
    },
    [],
  )

  const [round, setRound] = useState(1)
  const [deal, setDeal] = useState<Deal>(() => midRound(1))
  const [curtain, setCurtain] = useState(0)
  const [held, setHeld] = useState(false)
  const [pack, setPack] = useState<{ cards: PackCard[]; key: number } | null>(null)
  const [winners, setWinners] = useState<Spot[] | null>(null)
  const [celebrate, setCelebrate] = useState(0)
  const timers = useRef<number[]>([])
  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  useEffect(() => clear, [])
  const later = (seconds: number, run: () => void) => timers.current.push(window.setTimeout(run, (seconds * 1000) / Math.max(0.05, MOTION_CLOCK.scale)))

  const dealNow = (next: number) => {
    onPhase("Deal")
    setDeal(dealt(next, kit.stagger.deal))
    later(HAND * SEATS.length * kit.stagger.deal + 1, () => onPhase(""))
  }

  // Every card that lies on the table, where it lies, for the pack to gather
  const lying = (): PackCard[] => {
    const cards: PackCard[] = []
    const add = (list: Card[], poses: Pose[]) => list.forEach((card, i) => cards.push({ key: card.id, front: face(card.n), back: cardBack, from: poses[i]! }))
    add(deal.table.middle ?? [], rowPoses(MIDDLE, (deal.table.middle ?? []).length))
    SEATS.forEach((seat) => {
      add(deal.table[seat.id] ?? [], rowPoses(seat.area, (deal.table[seat.id] ?? []).length))
      add(deal.hands[seat.id] ?? [], handPoses(seat, (deal.hands[seat.id] ?? []).length))
    })
    return cards
  }

  const control = (which: TransitionMoment) => {
    clear()
    setWinners(null)
    if (which === "reset") {
      setPack(null)
      setDeal(midRound(round))
      onPhase("")
    }
    if (which === "opening") {
      // the curtain closes at once over an empty table, the screen goes, the curtain is drawn aside and the deal begins under it
      setPack(null)
      setDeal({ table: {}, hands: {} })
      setHeld(true)
      setCurtain((n) => n + 1)
      onPhase("Start screen")
      later(0.8, () => {
        setHeld(false)
        onPhase("Curtain")
        later(TRANSITIONS.opening.hold + TRANSITIONS.opening.duration * 0.45, () => dealNow(round))
      })
    }
    if (which === "roundEnd") {
      const r = TRANSITIONS.roundEnd
      onPhase("Look at the end of the round")
      later(r.look, () => {
        const cards = lying()
        onPhase("Gather and shuffle")
        setDeal({ table: {}, hands: {} })
        setPack({ cards, key: Date.now() })
      })
    }
    if (which === "endOne" || which === "endApart") {
      const places = which === "endOne" ? [SEATS[1]!.area] : [SEATS[0]!.area, SEATS[2]!.area]
      onPhase("End of the game")
      setWinners(places)
      setCelebrate((n) => n + 1)
      later(TRANSITIONS.end.hold, () => onPhase("The end screen comes here"))
    }
  }
  const onPacked = () => {
    onPhase("Breathe")
    later(TRANSITIONS.roundEnd.pause, () => {
      setPack(null)
      const next = round + 1
      setRound(next)
      dealNow(next)
    })
  }

  const latest = useRef(control)
  useEffect(() => {
    latest.current = control
  })
  useEffect(() => {
    onControl((which) => latest.current(which))
    return () => onControl(null)
  }, [onControl])

  const arrive = (id: string) => () =>
    setDeal((now) => {
      const strip = (all: Record<string, Card[]>) => Object.fromEntries(Object.entries(all).map(([key, list]) => [key, list.map((card) => (card.id === id && card.from ? { id: card.id, n: card.n } : card))]))
      return { table: strip(now.table), hands: strip(now.hands) }
    })
  const asZone = (card: Card): ZoneCard => ({ key: card.id, id: card.id, front: face(card.n), back: cardBack, from: card.from ?? null, onArrive: arrive(card.id) })
  const focus = winners ? winnersFocus(winners) : null
  const celebrationAt = focus ?? MIDDLE
  const Celebration = TRANSITIONS.end.celebration === "fireworks" ? Fireworks : TRANSITIONS.end.celebration === "confetti" ? Confetti : null

  return (
    <CardLook states={cardStatesOf(kit)} gloss={0} motion={cardMotionOf(kit)}>
      <Stage id="scene-transitions-lab" camera={camera} playIntro={false} surface={surface} vignette={VIGNETTE}>
        <WinnerCamera camera={cameraRef} base={BASE} to={focus} />
        <Zone layout={pack ? [] : DECK_POSES} size={CARD_SIZE} cards={pack ? [] : DECK_POSES.map((_, i) => ({ key: `deck-${i}`, front: face(1), back: cardBack }))} />
        <Zone layout={rowPoses(MIDDLE, (deal.table.middle ?? []).length)} size={CARD_SIZE} cards={(deal.table.middle ?? []).map(asZone)} />
        {SEATS.map((seat) => {
          const mine = deal.table[seat.id] ?? []
          const hand = deal.hands[seat.id] ?? []
          const won = winners?.some((w) => w.x === seat.area.x && w.z === seat.area.z)
          return (
            <group key={seat.id}>
              <TableLabel text={seat.name} x={seat.area.x} z={seat.area.z + 1.55} height={0.5} />
              <ZoneGlow size={{ width: 4.6, depth: 2.6 }} frame={{ x: seat.area.x, z: seat.area.z, yaw: 0 }} state={won ? "selected" : "base"} />
              <Zone layout={rowPoses(seat.area, mine.length)} size={CARD_SIZE} cards={mine.map(asZone)} />
              <Zone layout={handPoses(seat, hand.length)} size={CARD_SIZE} cards={hand.map(asZone)} />
            </group>
          )
        })}
        {pack && <PackShuffle key={pack.key} cards={pack.cards} at={{ x: MIDDLE.x, z: MIDDLE.z }} settle={{ x: DECK.x, z: DECK.z }} size={CARD_SIZE} onDone={onPacked} />}
        <TableSpot at={winners} radius={2.8} />
        {Celebration && <Celebration play={celebrate} at={celebrationAt} radius={focus ? 3 : 7} colors={look.confetti} />}
        <Curtain color={look.curtain} trim={look.trim} held={held} play={curtain} />
      </Stage>
    </CardLook>
  )
}
