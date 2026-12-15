"use client"

import {
  Burst,
  CARD_MOTION,
  CARD_SETTINGS,
  type CameraSettings,
  CardFocus,
  CardLook,
  type CardLookProps,
  cardMotionOf,
  cardStatesOf,
  effectiveState,
  flightOf,
  type FocusedCard,
  Hotspot,
  MOTION_CLOCK,
  MOTION_STYLES,
  type MotionStyleName,
  NO_TOUCH,
  onTable,
  PointsPop,
  type Pose,
  SCREEN_HAND_SETTINGS,
  ScreenHand,
  screenHandLayout,
  Shake,
  staggerOf,
  type SurfaceProps,
  type Touch,
  type Vignette,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { forceReducedMotion } from "@pbgo/core/lib/use-motion"
import type { ThreeEvent } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import { back, CARD_SIZE, face } from "./art"
import { Stage, TableLabel } from "./parts"

// The motion lab: one table where every motion of a card game is played, in Trio's motion as it plays today or in one of the styles of the kit's motion language (`MOTION_STYLES` of @pbgo/table), with or without less motion, at full
// speed or slowed down. The viewer's hand is held on the screen: the pointer over a card lifts it, a press picks it, the places it can go come on one after the other from the hand outward, the place under the pointer shows the slot the card
// will land in, and a press there throws it. A press on the felt puts the card back. A card that lies on the table opens in 3D. The page's buttons play the other moments: a deal to every player, the others' turns, a trick gathered and scored,
// cards revealed, a card drawn, a move refused.

export type LabStyle = "today" | MotionStyleName

/** The moments the page's buttons play */
export type LabMoment = "deal" | "play" | "gather" | "reveal" | "draw" | "refuse" | "reset"

/** What the page is given to play a moment, once the scene is there */
export type LabControl = (moment: LabMoment) => void

export type LabProps = { style: LabStyle; reduced: boolean; slow: number; onControl: (control: LabControl | null) => void }

/** Trio's own look of its cards before the kit took the Supple style (`TRIO_CARDS` of `games/trio`, gone since): the motion the owner found too far and too fast */
const TRIO_STATES: CardLookProps["states"] = {
  interactiveBloom: 0.16,
  hoverBloom: 0.26,
  pressedBloom: 0.32,
  selectedBloom: 0.3,
  bloomPulse: 0,
  bloomOpacity: 0.4,
  hoverLift: 0.2,
  hoverScale: 1,
  selectedLift: 0.42,
  selectedScale: 1,
  pressedScale: 0.97,
  liftSettle: 0.12,
  liftBounce: 0.28,
}

/** What the lab changes of the cards' shared settings, as the package ships them, so that leaving the page or the style puts them back */
const SHIPPED = { ...CARD_SETTINGS }

/** How the cards flew before the kit took the Supple style (2026-12-14): a nearly straight curve, a spin and a swell, a second and more */
const BEFORE: Partial<typeof CARD_SETTINGS> = { easing: "gentle", flightDuration: 0.85, flightBase: 0.95, flightPerUnit: 0.04, flightLeast: 1.05, flightMost: 1.6, flightTurn: 0.45, flightSwell: 0.14, flightHeight: 0.64, foldable: 0.04, reducedJump: 0 }

const CAMERA: CameraSettings = { tilt: 52, yaw: 0, distance: 19, fov: 34, targetX: 0, targetZ: -3.1 }

/** A deep teal felt with a faint fibre, fans of cards a tone lighter, and the marks of a table that has been played on */
const SURFACE: SurfaceProps = {
  color: "#0a3540",
  layers: [
    { kind: "felt", strength: 0.24, fibre: 18 },
    { kind: "fans", line: "#114a57", across: 9, opacity: 0.2 },
    { kind: "wear", strength: 0.5 },
  ],
  resolution: 2048,
  tile: 10,
}
const VIGNETTE: Vignette = { strength: 0.62, reach: 0.38 }

/** The hand on the screen: Trio's, a little bigger, so that the motion of a card is seen */
const HAND = { ...SCREEN_HAND_SETTINGS, size: 0.52, x: 0.02, y: 0.3, room: 0.46, packed: 0.4, fan: 0.03, curve: 0.012, raise: 0.03, lift: 0, liftRight: 0, rotation: { x: -0.08, y: 0.06, z: -0.03 } }

type Spot = { x: number; z: number }
type Area = Spot & { id: string; name: string; width: number; depth: number }
type Seat = { id: string; name: string; area: Area; hand: Spot & { yaw: number }; won: Spot }

const MIDDLE: Area = { id: "middle", name: "Middle", x: 0, z: -1.7, width: 4.8, depth: 2.7 }
const SEATS: readonly Seat[] = [
  { id: "marly", name: "Marly", area: { id: "marly", name: "Marly", x: -5, z: -2.9, width: 3.8, depth: 2.5 }, hand: { x: -8.3, z: -2.9, yaw: Math.PI / 2 }, won: { x: -7.4, z: -0.5 } },
  { id: "sam", name: "Sam", area: { id: "sam", name: "Sam", x: 5, z: -2.9, width: 3.8, depth: 2.5 }, hand: { x: 8.3, z: -2.9, yaw: -Math.PI / 2 }, won: { x: 7.4, z: -0.5 } },
  { id: "alex", name: "Alex", area: { id: "alex", name: "Alex", x: 0, z: -5.9, width: 3.8, depth: 2.5 }, hand: { x: 0, z: -8.6, yaw: 0 }, won: { x: 3.5, z: -8.2 } },
]
/** The places a picked card can go, in the order the eye goes from the hand: the middle, then the sides, then across */
const AREAS: readonly Area[] = [MIDDLE, ...SEATS.map((seat) => seat.area)]
const MY_WON: Spot = { x: -3.8, z: 0.9 }
const DECK: Spot = { x: 3.8, z: 0.9 }

type Played = { id: string; n: number; down?: boolean; from?: Pose }
type Table = Record<string, Played[]>

const HAND_SIZE = 5
let ids = 0
const fresh = (prefix: string) => `${prefix}-${++ids}`
const numberOf = (i: number) => ((i * 7 + 3) % 36) + 1

const startingTable = (): Table => ({
  middle: [{ id: "t-m1", n: 14 }],
  marly: [{ id: "t-a1", n: 3 }, { id: "t-a2", n: 27, down: true }],
  sam: [{ id: "t-s1", n: 31 }, { id: "t-s2", n: 18, down: true }],
  alex: [{ id: "t-x1", n: 9 }, { id: "t-x2", n: 22, down: true }],
})
const startingHand = () => Array.from({ length: HAND_SIZE + 2 }, (_, i) => ({ id: fresh("h"), n: numberOf(i + 2) }))
const startingHands = (): Record<string, Played[]> => Object.fromEntries(SEATS.map((seat, s) => [seat.id, Array.from({ length: HAND_SIZE }, (_, i) => ({ id: fresh(seat.id), n: numberOf(s * 5 + i) }))]))

/** The poses of the cards that lie in an area: a row, a little apart, each leaning a hair; a card face down lies face down */
function areaPoses(area: Area, cards: readonly { down?: boolean }[], extra = 0): Pose[] {
  const count = cards.length + extra
  const step = Math.min(1.45, (area.width - CARD_SIZE.width) / Math.max(1, count - 1))
  return Array.from({ length: count }, (_, i) => onTable(area.x + (i - (count - 1) / 2) * step, area.z, { y: 0.02 + i * 0.004, lean: `${area.id}-${i}`, leanAmplitude: 0.07, face: cards[i]?.down ? "down" : "up" }))
}

/** A player's hand, face down on the table in front of them, a little smaller than the cards they play */
function handPoses(seat: Seat, count: number): Pose[] {
  const step = 0.42
  return Array.from({ length: count }, (_, i) => {
    const t = (i - (count - 1) / 2) * step
    const x = seat.hand.x + Math.cos(seat.hand.yaw) * t
    const z = seat.hand.z - Math.sin(seat.hand.yaw) * t
    return onTable(x, z, { face: "down", yaw: seat.hand.yaw, y: 0.02 + i * 0.006, scale: 0.72 })
  })
}

/** A pile of cards won, face down, each a hair above the last */
const pilePoses = (at: Spot, count: number): Pose[] => Array.from({ length: count }, (_, i) => onTable(at.x, at.z, { face: "down", y: 0.02 + i * 0.012, lean: `won-${at.x}-${i}`, leanAmplitude: 0.1, scale: 0.85 }))

const DECK_SHOWN = 6
const DECK_POSES: Pose[] = Array.from({ length: DECK_SHOWN }, (_, i) => onTable(DECK.x, DECK.z, { face: "down", y: 0.02 + i * 0.012, lean: `deck-${i}`, leanAmplitude: 0.05 }))
const DECK_TOP: Pose = onTable(DECK.x, DECK.z, { face: "down", y: 0.12 })

export function MotionLabScene({ style, reduced, slow, onControl }: LabProps) {
  const cardBack = back()
  const kit = style === "today" ? null : MOTION_STYLES[style]

  // The style asked for: the shared settings of the cards, the clock and the visitor's motion. Put back as shipped when the lab is left
  useEffect(() => {
    Object.assign(CARD_SETTINGS, SHIPPED, kit ? flightOf(kit) : BEFORE)
  }, [kit])
  useEffect(() => {
    MOTION_CLOCK.scale = slow
  }, [slow])
  useEffect(() => {
    forceReducedMotion(reduced)
  }, [reduced])
  useEffect(
    () => () => {
      Object.assign(CARD_SETTINGS, SHIPPED)
      MOTION_CLOCK.scale = 1
      forceReducedMotion(null)
    },
    [],
  )

  const [hand, setHand] = useState<Played[]>(startingHand)
  const [hands, setHands] = useState(startingHands)
  const [table, setTable] = useState(startingTable)
  const [won, setWon] = useState<Record<string, Played[]>>({})
  const [hovered, setHovered] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const [flash, setFlash] = useState<Record<string, boolean>>({})
  const [focus, setFocus] = useState<FocusedCard | null>(null)
  const [score, setScore] = useState<{ play: number; at: Spot; text: string }>({ play: 0, at: MIDDLE, text: "+3" })
  const [shake, setShake] = useState(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])
  const later = (seconds: number, run: () => void) => timers.current.push(window.setTimeout(run, (seconds * 1000) / Math.max(0.05, MOTION_CLOCK.scale)))
  const travel = kit ? kit.travel.most : 1.3
  const dealStep = kit ? kit.stagger.deal : 0.12

  const lightUp = (area: string) => {
    setFlash((now) => ({ ...now, [area]: true }))
    later(0.45, () => setFlash((now) => ({ ...now, [area]: false })))
  }
  // a card that came from somewhere and has landed forgets where it came from, so that a card drawn again (a card laid back after it was read) does not fly from there again
  const forget = (id: string) => {
    const strip = (cards: Played[]) => (cards.some((card) => card.id === id && card.from) ? cards.map((card) => (card.id === id ? { id: card.id, n: card.n, ...(card.down ? { down: true } : {}) } : card)) : cards)
    const stripAll = (all: Record<string, Played[]>) => (Object.values(all).some((cards) => cards.some((card) => card.id === id && card.from)) ? Object.fromEntries(Object.entries(all).map(([key, cards]) => [key, strip(cards)])) : all)
    setHand(strip)
    setHands(stripAll)
    setTable(stripAll)
    setWon(stripAll)
  }
  const arrive = (id: string) => () => forget(id)
  const fromOf = (card: Played) => card.from ?? null

  function draw() {
    setHand((now) => (now.length >= 9 ? now : [...now, { id: fresh("h"), n: numberOf(now.length + ids), from: DECK_TOP }]))
  }

  // A moment the page's buttons ask for
  const moment = useRef(0)
  const control = (which: LabMoment) => {
    const count = ++moment.current
    if (which === "reset") {
      setTable(startingTable())
      setHand(startingHand())
      setHands(startingHands())
      setWon({})
      setPicked(null)
      setFocus(null)
    }
    if (which === "deal") {
      // a deal goes round the table one card at a time, the viewer last, from the deck
      setPicked(null)
      setFocus(null)
      const order = [...SEATS.map((seat) => seat.id), "me"]
      const mine: Played[] = []
      const theirs: Record<string, Played[]> = Object.fromEntries(SEATS.map((seat) => [seat.id, []]))
      for (let round = 0; round < HAND_SIZE; round++)
        order.forEach((who, k) => {
          const delay = (round * order.length + k) * dealStep
          const card = { id: fresh("d"), n: numberOf(round * 4 + k + count), from: { ...DECK_TOP, delay } }
          if (who === "me") mine.push(card)
          else theirs[who]!.push(card)
        })
      setHand(mine)
      setHands(theirs)
    }
    if (which === "play") {
      setPicked(null)
      SEATS.forEach((seat, i) =>
        later(i * (kit ? travel * 0.85 : 1), () => {
          setHands((now) => {
            const own = now[seat.id] ?? []
            const card = own[own.length - 1]
            if (!card) return now
            setTable((t) => ({ ...t, middle: [...(t.middle ?? []).slice(-3), { id: card.id, n: card.n }] }))
            return { ...now, [seat.id]: own.slice(0, -1) }
          })
          later(travel, () => lightUp("middle"))
        }),
      )
    }
    if (which === "gather") {
      // the trick goes to its winner, face down, then the points rise over their space
      const seat = SEATS[count % SEATS.length]!
      setTable((t) => {
        const trick = (t.middle ?? []).map((card) => ({ ...card, down: true }))
        setWon((w) => ({ ...w, [seat.id]: [...(w[seat.id] ?? []), ...trick] }))
        return { ...t, middle: [] }
      })
      later(travel + 0.1, () => setScore((now) => ({ play: now.play + 1, at: seat.area, text: `+${3 + (count % 4)}` })))
    }
    if (which === "reveal") {
      SEATS.forEach((seat, i) =>
        later(kit ? staggerOf(i, SEATS.length, kit.stagger) * 2 : 0, () => setTable((t) => ({ ...t, [seat.id]: (t[seat.id] ?? []).map((card) => (card.id.endsWith("2") ? { ...card, down: !card.down } : card)) }))),
      )
    }
    if (which === "draw") draw()
    if (which === "refuse") {
      if (!reduced) setShake((n) => n + 1)
      setPicked(null)
    }
  }
  // the page is given the latest `control` on every render, so that a moment reads the table as it is now
  const latest = useRef(control)
  useEffect(() => {
    latest.current = control
  })
  useEffect(() => {
    onControl((which) => latest.current(which))
    return () => onControl(null)
  }, [onControl])

  const play = (area: Area) => {
    const card = hand.find((one) => one.id === picked)
    if (!card) return
    setPicked(null)
    setTouches({})
    setHand((now) => now.filter((one) => one.id !== card.id))
    setTable((now) => ({ ...now, [area.id]: [...(now[area.id] ?? []).slice(area.id === "middle" ? -3 : -2), { id: card.id, n: card.n }] }))
    later(travel, () => lightUp(area.id))
  }

  const look: Omit<CardLookProps, "children"> = useMemo(() => (kit ? { states: cardStatesOf(kit), gloss: 0, motion: cardMotionOf(kit) } : { states: TRIO_STATES, gloss: 0, motion: CARD_MOTION }), [kit])

  const raised = hand.findIndex((one) => one.id === hovered)
  const choosing = picked !== null && !focus
  const handCard = (card: Played, local: (pose: Pose) => Pose): ZoneCard => {
    const from = fromOf(card)
    return {
      key: card.id,
      id: card.id,
      front: face(card.n),
      back: cardBack,
      state: picked === card.id ? "selected" : "interactive",
      ariaLabel: `Card ${card.n}`,
      onHover: (over) => setHovered((now) => (over ? card.id : now === card.id ? null : now)),
      onPress: () => {
        setFocus(null)
        setPicked((now) => (now === card.id ? null : card.id))
      },
      ...(from ? { from: local(from) } : {}),
      onArrive: arrive(card.id),
    }
  }
  const tableCard = (card: Played): ZoneCard =>
    focus?.id === card.id
      ? { key: `${card.id}-held`, front: face(card.n), back: cardBack, hidden: true }
      : {
          key: card.id,
          id: card.id,
          front: face(card.n),
          back: cardBack,
          from: fromOf(card),
          onArrive: arrive(card.id),
          // a card face up on the table is read in 3D; none while a card is picked, which goes to the place pressed
          onPress: !choosing && !card.down ? () => (setPicked(null), setFocus({ id: card.id, front: face(card.n), back: cardBack })) : undefined,
        }

  // a press on the felt, and nothing else, puts a picked card back in the hand
  const onFelt = (event: ThreeEvent<MouseEvent>) => {
    if (event.intersections[0]?.object !== event.eventObject) return
    if (picked) setPicked(null)
  }

  const deckCards: ZoneCard[] = DECK_POSES.map((_, i) => ({ key: `deck-${i}`, front: face(1), back: cardBack, ...(i === DECK_SHOWN - 1 && !choosing ? { state: "interactive" as const, ariaLabel: "Draw a card", onPress: draw } : {}) }))

  return (
    <CardLook {...look}>
      <Stage id="scene-motion-lab" camera={CAMERA} playIntro={false} surface={SURFACE} vignette={VIGNETTE}>
        <mesh position={[0, 0.005, -3]} rotation-x={-Math.PI / 2} onClick={onFelt}>
          <planeGeometry args={[60, 40]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <Zone layout={DECK_POSES} size={CARD_SIZE} cards={deckCards} />
        <TableLabel text="Draw" x={DECK.x} z={DECK.z + 1.5} height={0.42} />
        <Zone layout={pilePoses(MY_WON, (won.me ?? []).length)} size={CARD_SIZE} cards={(won.me ?? []).map(tableCard)} />
        {AREAS.map((area, order) => {
          const cards = table[area.id] ?? []
          const touch = touches[area.id] ?? NO_TOUCH
          const over = choosing && (touch.hovered || touch.focused)
          // where the picked card would land: the next slot of the row, which the row makes room for
          const poses = areaPoses(area, cards, over ? 1 : 0)
          const slot = over ? poses[poses.length - 1]! : null
          return (
            <group key={area.id}>
              <TableLabel text={area.name} x={area.x} z={area.z + area.depth / 2 + 0.4} height={0.46} />
              <ZoneGlow
                size={{ width: area.width, depth: area.depth }}
                frame={{ x: area.x, z: area.z, yaw: 0 }}
                state={choosing ? effectiveState("interactive", touch) : flash[area.id] ? "hover" : "base"}
                delay={kit && choosing ? staggerOf(order, AREAS.length, kit.stagger) : 0}
              />
              {slot && <ZoneGlow size={{ width: CARD_SIZE.width * 1.04, depth: CARD_SIZE.height * 1.04 }} frame={{ x: slot.position.x, z: slot.position.z, yaw: 0 }} state="selected" y={0.03} />}
              {choosing && <Hotspot at={{ x: area.x, z: area.z }} width={area.width} depth={area.depth} ariaLabel={`Play on ${area.name}`} onPress={() => play(area)} onTouch={(t) => setTouches((now) => ({ ...now, [area.id]: t }))} />}
              <Zone layout={poses} size={CARD_SIZE} cards={cards.map(tableCard)} />
            </group>
          )
        })}
        {SEATS.map((seat) => {
          const own = hands[seat.id] ?? []
          return (
            <group key={seat.id}>
              <Zone layout={handPoses(seat, own.length)} size={CARD_SIZE} cards={own.map((card) => ({ key: card.id, id: card.id, front: face(card.n), back: cardBack, from: fromOf(card), onArrive: arrive(card.id) }))} />
              <Zone layout={pilePoses(seat.won, (won[seat.id] ?? []).length)} size={CARD_SIZE} cards={(won[seat.id] ?? []).map(tableCard)} />
            </group>
          )
        })}
        <Burst play={reduced ? 0 : score.play} at={score.at} size={1.2} color="#f5c542" />
        <PointsPop play={score.play} text={score.text} at={score.at} y={0.6} height={0.9} />
        <ScreenHand settings={HAND}>
          {(screen) => (
            <Shake play={shake} amplitude={0.05} swings={3} duration={0.4}>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND, raised)} size={CARD_SIZE} cards={hand.map((card) => handCard(card, screen.local))} />
            </Shake>
          )}
        </ScreenHand>
        <CardFocus card={focus} size={CARD_SIZE} onClose={() => setFocus(null)} />
      </Stage>
    </CardLook>
  )
}
