"use client"

import {
  CARD_MOTION,
  CARD_SETTINGS,
  type CameraSettings,
  CardFocus,
  CardLook,
  type CardLookProps,
  effectiveState,
  type FocusedCard,
  Hotspot,
  MOTION_CARD_MOTION,
  MOTION_CARD_STATES,
  MOTION_CLOCK,
  MOTION_FLIGHT,
  NO_TOUCH,
  onTable,
  type Pose,
  SCREEN_HAND_SETTINGS,
  ScreenHand,
  screenHandLayout,
  staggerOf,
  type Touch,
  Zone,
  ZoneGlow,
  type ZoneCard,
} from "@pbgo/table"
import { forceReducedMotion } from "@pbgo/core/lib/use-motion"
import { useEffect, useMemo, useRef, useState } from "react"
import { back, CARD_SIZE, face } from "./art"
import { Stage, TableLabel } from "./parts"

// The motion lab: one table where every motion of a card game is played, in a game's own motion (Trio's numbers, as it plays today) or in the motion language of the kit (`MOTION` of @pbgo/table), with or without less motion, at full speed
// or slowed down. The viewer's hand is held on the screen: the pointer over a card lifts it, a press picks it, the places it can go come on one after the other from the hand outward, and a press on one throws it there. A card that lies on
// the table opens in 3D. The buttons of the page deal a new hand and have the other players play.

export type LabStyle = "current" | "proposed"

/** What the page asks of the scene: the motion it plays, and the buttons it pressed (a count each, so that a press is seen once) */
export type LabProps = { style: LabStyle; reduced: boolean; slow: number; deals: number; plays: number; resets: number }

/** Trio's own look of its cards, as it is in its board today (`TRIO_CARDS` of `games/trio`): the motion the owner found too far and too fast */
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

const CAMERA: CameraSettings = { tilt: 50, yaw: 0, distance: 17.5, fov: 34, targetX: 0, targetZ: -2.6 }

/** The hand on the screen: Trio's, a little bigger, so that the motion of a card is seen */
const HAND = { ...SCREEN_HAND_SETTINGS, size: 0.56, x: 0.02, y: 0.3, room: 0.5, packed: 0.4, fan: 0.03, curve: 0.012, raise: 0.03, lift: 0, liftRight: 0, rotation: { x: -0.08, y: 0.06, z: -0.03 } }

type Area = { id: string; name: string; x: number; z: number; width: number; depth: number; from: { x: number; z: number } }

/** Where a card can be played: the middle, and the space of each other player, in the order the eye goes from the hand (the nearest first) */
const AREAS: readonly Area[] = [
  { id: "middle", name: "Middle", x: 0, z: -1.5, width: 5.2, depth: 2.8, from: { x: 0, z: -1.5 } },
  { id: "marly", name: "Marly", x: -5.6, z: -3, width: 4.2, depth: 2.6, from: { x: -10, z: -3 } },
  { id: "sam", name: "Sam", x: 5.6, z: -3, width: 4.2, depth: 2.6, from: { x: 10, z: -3 } },
  { id: "alex", name: "Alex", x: 0, z: -5.9, width: 4.2, depth: 2.6, from: { x: 0, z: -10 } },
]

const DECK: Pose = onTable(4.4, 0.6, { face: "down", y: 0.12, yaw: 0.06 })

type Played = { id: string; n: number; from?: Pose }

const HAND_SIZE = 7
const handOf = (round: number) => Array.from({ length: HAND_SIZE }, (_, i) => ({ id: `r${round}-${i}`, n: ((round * 11 + i * 7) % 36) + 1 }))
const startingTable = (): Record<string, Played[]> => ({ middle: [{ id: "t-m1", n: 14 }], marly: [{ id: "t-a1", n: 3 }, { id: "t-a2", n: 27 }], sam: [{ id: "t-s1", n: 31 }], alex: [{ id: "t-x1", n: 9 }, { id: "t-x2", n: 22 }] })

/** The poses of the cards that lie in an area: a row, a little apart, each leaning a hair */
function areaPoses(area: Area, count: number): Pose[] {
  const step = Math.min(1.5, (area.width - CARD_SIZE.width) / Math.max(1, count - 1))
  return Array.from({ length: count }, (_, i) => onTable(area.x + (i - (count - 1) / 2) * step, area.z, { y: 0.02 + i * 0.004, lean: `${area.id}-${i}`, leanAmplitude: 0.08 }))
}

export function MotionLabScene({ style, reduced, slow, deals, plays, resets }: LabProps) {
  const cardBack = back()
  const proposed = style === "proposed"

  // The style asked for: the shared settings of the cards, the clock and the visitor's motion. Put back as shipped when the lab is left
  useEffect(() => {
    Object.assign(CARD_SETTINGS, SHIPPED, proposed ? MOTION_FLIGHT : {})
  }, [proposed])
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

  const [round, setRound] = useState(0)
  const [hand, setHand] = useState(() => handOf(0))
  const [dealing, setDealing] = useState(false)
  const [table, setTable] = useState(startingTable)
  const [hovered, setHovered] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const [focus, setFocus] = useState<FocusedCard | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])
  const later = (seconds: number, run: () => void) => timers.current.push(window.setTimeout(run, (seconds * 1000) / Math.max(0.05, MOTION_CLOCK.scale)))

  // A new hand, dealt from the deck
  const dealt = useRef(deals)
  useEffect(() => {
    if (dealt.current === deals) return
    dealt.current = deals
    const next = round + 1
    setRound(next)
    setPicked(null)
    setHand(handOf(next))
    setDealing(true)
    later(2.4, () => setDealing(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a deal is the press of the page's button, read once
  }, [deals])

  // The other players play, one after the other, into the middle
  const played = useRef(plays)
  useEffect(() => {
    if (played.current === plays) return
    played.current = plays
    AREAS.slice(1).forEach((area, i) =>
      later(i * 1.1, () =>
        setTable((now) => ({ ...now, middle: [...now.middle.slice(-3), { id: `o-${plays}-${area.id}`, n: ((plays * 5 + i * 13) % 36) + 1, from: onTable(area.from.x, area.from.z, { y: 1.2, face: "down" }) }] })),
      ),
    )
  }, [plays])

  // The table as it began
  const reset = useRef(resets)
  useEffect(() => {
    if (reset.current === resets) return
    reset.current = resets
    setTable(startingTable())
    setHand(handOf(round + 1))
    setRound(round + 1)
    setPicked(null)
    setFocus(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the press of the page's button, read once
  }, [resets])

  const play = (area: Area) => {
    const card = hand.find((one) => one.id === picked)
    if (!card) return
    setPicked(null)
    setHand((now) => now.filter((one) => one.id !== card.id))
    setTable((now) => ({ ...now, [area.id]: [...(now[area.id] ?? []).slice(area.id === "middle" ? -3 : -2), { id: card.id, n: card.n }] }))
  }

  const look: Omit<CardLookProps, "children"> = useMemo(() => (proposed ? { states: MOTION_CARD_STATES, gloss: 0, motion: MOTION_CARD_MOTION } : { states: TRIO_STATES, gloss: 0, motion: CARD_MOTION }), [proposed])

  const raised = hand.findIndex((one) => one.id === hovered)
  const choosing = picked !== null
  const handCard = (card: { id: string; n: number }): ZoneCard => ({
    key: card.id,
    id: card.id,
    front: face(card.n),
    back: cardBack,
    state: picked === card.id ? "selected" : "interactive",
    ariaLabel: `Card ${card.n}`,
    onHover: (over) => setHovered((now) => (over ? card.id : now === card.id ? null : now)),
    onPress: () => setPicked((now) => (now === card.id ? null : card.id)),
  })

  return (
    <CardLook {...look}>
      <Stage id="scene-motion-lab" camera={CAMERA} playIntro={false}>
        {/* the deck the hands are dealt from */}
        <Zone layout={[DECK]} size={CARD_SIZE} cards={[{ key: "deck", front: face(1), back: cardBack }]} />
        {AREAS.map((area, order) => {
          const cards = table[area.id] ?? []
          const poses = areaPoses(area, cards.length)
          const touch = touches[area.id] ?? NO_TOUCH
          return (
            <group key={area.id}>
              <TableLabel text={area.name} x={area.x} z={area.z + area.depth / 2 + 0.45} height={0.5} />
              {/* the light of a place the picked card can go: they come on one after the other from the hand outward, in the proposed motion */}
              <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={{ x: area.x, z: area.z, yaw: 0 }} state={choosing ? effectiveState("interactive", touch) : "base"} delay={proposed && choosing ? staggerOf(order, AREAS.length) : 0} />
              {choosing && <Hotspot at={{ x: area.x, z: area.z }} width={area.width} depth={area.depth} ariaLabel={`Play on ${area.name}`} onPress={() => play(area)} onTouch={(t) => setTouches((now) => ({ ...now, [area.id]: t }))} />}
              <Zone
                layout={poses}
                size={CARD_SIZE}
                cards={cards.map((card) =>
                  focus?.id === card.id
                    ? { key: `${card.id}-held`, front: face(card.n), back: cardBack, hidden: true }
                    : { key: card.id, id: card.id, front: face(card.n), back: cardBack, from: card.from ?? null, onPress: choosing ? undefined : () => setFocus({ id: card.id, front: face(card.n), back: cardBack }) },
                )}
              />
            </group>
          )
        })}
        <ScreenHand settings={HAND}>
          {(screen) => (
            <Zone
              layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND, raised)}
              size={CARD_SIZE}
              cards={hand.map((card, i) => ({ ...handCard(card), ...(dealing ? { from: screen.local({ ...DECK, delay: i * 0.12 }) } : {}) }))}
            />
          )}
        </ScreenHand>
        <CardFocus card={focus} size={CARD_SIZE} onClose={() => setFocus(null)} />
      </Stage>
    </CardLook>
  )
}
