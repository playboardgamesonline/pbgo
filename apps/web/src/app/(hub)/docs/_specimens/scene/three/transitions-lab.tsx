"use client"

import {
  type CameraSettings,
  CardLook,
  type Celebration as CelebrationKind,
  Coins,
  Confetti,
  dropFrom,
  dropPlan,
  Emerge,
  Fireworks,
  MatUnroll,
  MOTION_CLOCK,
  MOTION_STYLES,
  cardMotionOf,
  cardStatesOf,
  onTable,
  openingIntro,
  openingTimes,
  PackShuffle,
  Piece,
  seeded,
  type PackCard,
  type PackPlan,
  Petals,
  pileSlot,
  Streamers,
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
import { back, face as labFace } from "./art"
import { type LabGame, useGameArt } from "./game-tables"
import { Stage, TableLabel } from "./parts"

// The transitions lab: one table where the transitions of the kit are played (`TRANSITIONS` of @pbgo/table), each from a button of the page: the opening (the draw pile drops in card by card, then the deal), the end of a
// round (the cards gather into one pack, it is shuffled by hand, it goes to the draw pile, the table breathes, then the deal), the end of a game (the camera goes to the winner's place, the table darkens around it, something falls and stays), and a
// moment of the game told at the top of the screen (drawn by the page, over the canvas).

export type TransitionMoment = "opening" | "roundEnd" | "endOne" | "endApart" | "reset"
export type TransitionControl = (moment: TransitionMoment) => void
export type TransitionLook = { game: LabGame; edge: string; confetti: readonly string[] }
export type TransitionLabProps = { look: TransitionLook; reduced: boolean; slow: number; onControl: (control: TransitionControl | null) => void; onPhase: (phase: string) => void }

const BASE: CameraSettings = { tilt: 50, yaw: 0, distance: 21, fov: 34, targetX: 0, targetZ: -2.6 }
const VIGNETTE: Vignette = { strength: 0.62, reach: 0.38 }

type Spot = { x: number; z: number }
const CELEBRATION: Record<CelebrationKind, typeof Confetti | null> = { confetti: Confetti, coins: Coins, petals: Petals, streamers: Streamers, fireworks: Fireworks, none: null }
type Seat = { id: string; name: string; area: Spot; hand: Spot & { yaw: number } }
const SEATS: readonly Seat[] = [
  { id: "marly", name: "Marly", area: { x: -5.2, z: -2.6 }, hand: { x: -8.4, z: -2.6, yaw: Math.PI / 2 } },
  { id: "alex", name: "Alex", area: { x: 0, z: -6 }, hand: { x: 0, z: -8.7, yaw: 0 } },
  { id: "sam", name: "Sam", area: { x: 5.2, z: -2.6 }, hand: { x: 8.4, z: -2.6, yaw: -Math.PI / 2 } },
  { id: "me", name: "You", area: { x: 0, z: 0.6 }, hand: { x: 0, z: 3.2, yaw: 0 } },
]
const PER_SEAT = 3
const HAND = 4

type Card = { id: string; n: number; down?: boolean; from?: Pose }
type Deal = { table: Record<string, Card[]>; hands: Record<string, Card[]> }

let ids = 0
const fresh = (prefix: string) => `${prefix}-${++ids}`
const numberOf = (i: number) => ((i * 7 + 3) % 36) + 1

const rowPoses = (at: Spot, count: number, across: number, down = false): Pose[] =>
  Array.from({ length: count }, (_, i) => onTable(at.x + (i - (count - 1) / 2) * across, at.z, { y: 0.02 + i * 0.004, lean: `${at.x}-${at.z}-${i}`, leanAmplitude: 0.07, face: down ? "down" : "up" }))
const handPoses = (seat: Seat, count: number): Pose[] =>
  Array.from({ length: count }, (_, i) => {
    const t = (i - (count - 1) / 2) * 0.42
    return onTable(seat.hand.x + Math.cos(seat.hand.yaw) * t, seat.hand.z - Math.sin(seat.hand.yaw) * t, { face: "down", yaw: seat.hand.yaw, y: 0.02 + i * 0.006, scale: 0.72 })
  })
const DECK_COUNT = 14
const deckPoses = (deck: Spot): Pose[] => Array.from({ length: DECK_COUNT }, (_, i) => pileSlot(deck, i, Math.sin(i * 12.9898) * 0.04))
const deckTop = (deck: Spot): Pose => onTable(deck.x, deck.z, { face: "down", y: 0.12 })

/** A table in the middle of a round: cards in front of every player, a few in the middle, every hand held */
function midRound(round: number, middleCards: number): Deal {
  const table: Record<string, Card[]> = { middle: Array.from({ length: middleCards }, (_, i) => i).map((i) => ({ id: fresh("m"), n: numberOf(round * 9 + i) })) }
  const hands: Record<string, Card[]> = {}
  SEATS.forEach((seat, s) => {
    table[seat.id] = Array.from({ length: PER_SEAT }, (_, i) => ({ id: fresh(seat.id), n: numberOf(round * 13 + s * 3 + i) }))
    hands[seat.id] = Array.from({ length: HAND }, (_, i) => ({ id: fresh(`${seat.id}-h`), n: numberOf(s * 5 + i) }))
  })
  return { table, hands }
}

/** A deal from the draw pile: every hand, one card at a time round the table, and one card face up in front of each player */
function dealt(round: number, step: number, deck: Spot): Deal {
  const DECK_TOP = deckTop(deck)
  const table: Record<string, Card[]> = { middle: [] }
  const hands: Record<string, Card[]> = {}
  SEATS.forEach((seat) => {
    hands[seat.id] = []
    table[seat.id] = []
  })
  // a hand deals at an even pace but not a machine's: each gap a little longer or shorter
  const random = seeded(round * 101 + 7)
  let k = 0
  let at = 0
  const next = () => {
    const delay = at
    at += step * (0.7 + random() * 0.6)
    return delay
  }
  for (let r = 0; r < HAND; r++) SEATS.forEach((seat) => hands[seat.id]!.push({ id: fresh(`${seat.id}-h`), n: numberOf(round + k++), from: { ...DECK_TOP, delay: next() } }))
  SEATS.forEach((seat, s) => table[seat.id]!.push({ id: fresh(seat.id), n: numberOf(round * 3 + s), from: { ...DECK_TOP, delay: next() } }))
  return { table, hands }
}

export function TransitionsLabScene({ look, reduced, slow, onControl, onPhase }: TransitionLabProps) {
  const art = useGameArt(look.game)
  const cardBack = art.back ?? back()
  const face = (n: number) => (art.faces.length > 0 ? art.faces[n % art.faces.length]! : labFace(n))
  const CARD_SIZE = art.size
  const across = Math.max(1, art.size.width + 0.25)
  const kit = MOTION_STYLES.supple
  const camera = useMemo(() => ({ ...BASE }), [])
  const cameraRef = useMemo(() => ({ current: camera }), [camera])
  const surface: SurfaceProps = art.surface
  const layout = art.layout
  const MIDDLE = layout.middle
  const DECK = layout.deck
  const DECK_POSES = useMemo(() => deckPoses(DECK), [DECK])
  const hasMat = !!(layout.mat && art.mat)
  const tokenCount = layout.tokens?.count ?? 0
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
  const [deal, setDeal] = useState<Deal>(() => midRound(1, layout.middleCards))
  // the opening: how many times it was played (each new count plays the names, the tokens and the mat again), and the camera's entrance
  const [opened, setOpened] = useState(0)
  const [introOn, setIntroOn] = useState(false)
  const [held, setHeld] = useState(false)
  const intro = openingIntro()

  const [deckIn, setDeckIn] = useState(true)
  const [pack, setPack] = useState<{ cards: PackCard[]; key: number; plan?: PackPlan; done: () => void } | null>(null)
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
    const step = TRANSITIONS.opening.dealStep
    setDeal(dealt(next, step, DECK))
    later((HAND + 1) * SEATS.length * step + 1.2, () => onPhase(""))
  }

  // Every card that lies on the table, where it lies, for the pack to gather
  const lying = (): PackCard[] => {
    const cards: PackCard[] = []
    const add = (list: Card[], poses: Pose[]) => list.forEach((card, i) => cards.push({ key: card.id, front: face(card.n), back: cardBack, from: poses[i]! }))
    add(deal.table.middle ?? [], rowPoses(MIDDLE, (deal.table.middle ?? []).length, across))
    SEATS.forEach((seat) => {
      add(deal.table[seat.id] ?? [], rowPoses(seat.area, (deal.table[seat.id] ?? []).length, across))
      add(deal.hands[seat.id] ?? [], handPoses(seat, (deal.hands[seat.id] ?? []).length))
    })
    return cards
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

  const control = (which: TransitionMoment) => {
    clear()
    setWinners(null)
    setDeckIn(true)
    if (which === "reset") {
      setPack(null)
      setDeal(midRound(round, layout.middleCards))
      setIntroOn(false)
      onPhase("")
    }
    if (which === "opening") {
      // the table is empty when the start screen goes; the camera comes in from far while the draw pile falls, the mat unrolls and the names and tokens come out of the cloth; once all is in place and the camera still, the deal
      const times = openingTimes({ names: SEATS.length, pile: DECK_COUNT, mat: hasMat, tokens: tokenCount })
      setPack(null)
      setDeal({ table: {}, hands: {} })
      setDeckIn(false)
      setOpened((n) => n + 1)
      setIntroOn(true)
      setHeld(true)
      onPhase("Start screen goes")
      later(times.camera, () => {
        setHeld(false)
        onPhase("Camera, pile, names")
      })
      later(times.pile, () => {
        const cards = DECK_POSES.map((_, i) => ({ key: `drop-${i}`, front: face(1), back: cardBack, from: dropFrom(DECK, i) }))
        setPack({
          cards,
          key: Date.now(),
          plan: dropPlan(cards.length, DECK),
          done: () => {
            setDeckIn(true)
            setPack(null)
          },
        })
      })
      later(times.ready, () => onPhase("All in place"))
      later(times.deal, () => dealNow(round))
    }
    if (which === "roundEnd") {
      const r = TRANSITIONS.roundEnd
      onPhase("Look at the end of the round")
      later(r.look, () => {
        const cards = lying()
        onPhase("Gather and shuffle")
        setDeal({ table: {}, hands: {} })
        setPack({ cards, key: Date.now(), done: onPacked })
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
  const Celebration = CELEBRATION[TRANSITIONS.end.celebration]
  const times = openingTimes({ names: SEATS.length, pile: DECK_COUNT, mat: hasMat, tokens: tokenCount })

  return (
    <CardLook states={cardStatesOf(kit)} gloss={0} motion={cardMotionOf(kit)}>
      <Stage id="scene-transitions-lab" camera={camera} intro={intro} playIntro={introOn} held={held} surface={surface} vignette={VIGNETTE}>
        {layout.mat && art.mat && <MatUnroll picture={art.mat} turned={layout.mat.turned} at={layout.mat.at} width={layout.mat.width} depth={layout.mat.depth} roll={layout.mat.roll} play={opened} delay={times.mat ?? 0} duration={TRANSITIONS.opening.unroll} />}
        {layout.tokens &&
          Array.from({ length: layout.tokens.count }, (_, i) => {
            const t = layout.tokens!
            const at = { x: t.at.x + (i - (t.count - 1) / 2) * (t.size + t.gap), z: t.at.z }
            return (
              <Emerge key={`token-${i}`} at={at} play={opened} delay={times.tokens[i] ?? 0} duration={TRANSITIONS.opening.nameRise}>
                <Piece model="disc" at={at} size={t.size} color="#1a5fb4" shadow={false} {...(art.token ? { faces: { top: art.token } } : {})} />
              </Emerge>
            )
          })}
        <WinnerCamera camera={cameraRef} base={BASE} to={focus} />
        <Zone layout={pack || !deckIn ? [] : DECK_POSES} size={CARD_SIZE} cards={pack || !deckIn ? [] : DECK_POSES.map((_, i) => ({ key: `deck-${i}`, front: face(1), back: cardBack }))} />
        <Zone layout={rowPoses(MIDDLE, (deal.table.middle ?? []).length, across)} size={CARD_SIZE} cards={(deal.table.middle ?? []).map(asZone)} />
        {SEATS.map((seat) => {
          const mine = deal.table[seat.id] ?? []
          const hand = deal.hands[seat.id] ?? []
          const won = winners?.some((w) => w.x === seat.area.x && w.z === seat.area.z)
          return (
            <group key={seat.id}>
              <Emerge at={{ x: seat.area.x, z: seat.area.z + 1.55 }} play={opened} delay={times.names[SEATS.indexOf(seat)] ?? 0} duration={TRANSITIONS.opening.nameRise}>
                <TableLabel text={seat.name} x={seat.area.x} z={seat.area.z + 1.55} height={0.5} />
              </Emerge>
              <ZoneGlow size={{ width: 4.6, depth: 2.6 }} frame={{ x: seat.area.x, z: seat.area.z, yaw: 0 }} state={won ? "selected" : "base"} />
              <Zone layout={rowPoses(seat.area, mine.length, across)} size={CARD_SIZE} cards={mine.map(asZone)} />
              <Zone layout={handPoses(seat, hand.length)} size={CARD_SIZE} cards={hand.map(asZone)} />
            </group>
          )
        })}
        {pack && <PackShuffle key={pack.key} cards={pack.cards} at={MIDDLE} settle={DECK} plan={pack.plan} size={CARD_SIZE} onDone={pack.done} />}
        <TableSpot at={winners} radius={2.8} />
        {winners && Celebration && <Celebration play={celebrate} at={celebrationAt} radius={focus ? 3 : 7} colors={look.confetti} />}
      </Stage>
    </CardLook>
  )
}
