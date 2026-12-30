"use client"

import { gatherWait, pileTop, roundWait, type TablePile, useTableMoments } from "../transitions/moments"
import { LAYER } from "../transitions/pack"
import { playSound } from "@pbgo/core/lib/sound"
import { holdPlay, playHeld, usePlayHeld } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useCursor } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { easing } from "maath"
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AdditiveBlending, type Color, type Group, type Mesh, type MeshBasicMaterial, Quaternion, type Texture, Vector3 } from "three"
import { type CardReading, inspector } from "../debug/inspector"
import { DEBUG_VIEW } from "../debug/view"
import { useStandIn } from "../floor/stand-in"
import { dragGoal } from "../drag/reach"
import { DRAG_SETTINGS, followSeconds } from "../drag/settings"
import type { ZoneId } from "../drag/store"
import { type Drop, useDrag } from "../drag/use-drag"
import type { Pose } from "../pose"
import type { CardId } from "../table/memory"
import { usePoseMemory } from "../table/memory-context"
import { CARD_NAME } from "./name"
import { type Flight, startFlight, stepFlight } from "./flight"
import { applyFold, foldable } from "./fold"
import { type CardSize, cardGeometry, cornerRadius, wallGeometry } from "./geometry"
import { springStep, useCardLook } from "./look"
import { CARD_SETTINGS } from "./settings"
import { keepsPointer, restingPlace } from "./press"
import { flightCues, soundOfTransition } from "./sounds"
import { sinceMissedPress } from "./missed-press"
import { AT_REST, atRest, CARD_STATE_SETTINGS, type BloomKey, type CardState, effectiveState, haloSide, isPressable, landFlare, leanOf, type Lived, missFlare, stateLook } from "./states"
import { MOTION_CLOCK, motionDt } from "../motion/motion"
import { glossTexture, haloTexture, shadowTexture } from "./textures"
import { useCardBlooms } from "./theme"

/** Where a dragged card was let go: the zone it was let go on, or null for none, and where it lay on the table (`useDrag`) */
export type CardDrop = Drop

export type CardProps = {
  /** Names the card: the game's own id for it. When a card with this id leaves the table and one with the same id appears within a second, in another zone, the new one starts from where the old one was. A given `from` wins. Needs a `Table` around it */
  id?: CardId
  /** Where the card lies and how. When it changes the card glides there; when it jumps far, the card flies */
  target: Pose
  /** Where the card comes from: it flies from there to `target` when it appears. Without it, it appears at `target` */
  from?: Pose | null
  /** The picture on the front */
  front: Texture
  /** The picture on the back */
  back: Texture
  /** Width, height and corner radius, in world units. The same for every card of a game: cards of one size share their geometry */
  size: CardSize
  /** The shine that follows the pointer over the front: `true` for the usual strength, a number (0 to 1) for a given one */
  gloss?: boolean | number
  /** Casts a drop shadow (default true) */
  shadow?: boolean
  /** Drawn over everything else, the blooms of other cards included */
  above?: boolean
  /**
   * How the card stands for the player: `base`, `ready` (can be picked before the turn comes, with no light), `interactive` (can be chosen now), `selected` (picked), `disabled`, `out`, or `hover` and `pressed` to force them. The table draws the state itself: a bloom of light in the game's colours (`UI_THEME.card`), the lift and the growth of
   * a card under the pointer or picked, the dip of a pressed one, the dark of a disabled one. It raises an `interactive` or a `ready` card to `hover` and `pressed` from the pointer and the keyboard, so a game wires none of it. Without a state the card has none: it only reports the pointer
   * and the game lifts and lights it with `gloss`. A card that can be pressed (`ready`, `interactive`, `selected`) takes `onPress`, and only such a card does: one in any other state lets the pointer by
   */
  state?: CardState
  /** The card was pressed: a click, a tap, or Enter or Space on its keyboard stand-in. A card in a state takes it only while it can be pressed; one with no state takes a click or a tap alone, with no light and no key */
  onPress?: () => void
  /** The card keeps its slot but is not drawn and takes no pointer: a card lifted out of its zone (`CardFocus`) while the zone keeps its place, so that nothing beside it moves */
  hidden?: boolean
  /** The card is not drawn while it waits to set out from `from` (its `delay`): a card dealt at the opening of the table, which waits for everything to be in place, is not seen lying where it comes from */
  unseenWhileWaiting?: boolean
  /** What a screen reader says of the card and what the keyboard focus lands on: the game's word and the card's name ("Take the discard", "Guard"). A card that can be pressed must give it, or no key reaches it: it has no stand-in */
  ariaLabel?: string
  /** Seconds the card takes to settle on a new `target`, about: the smaller, the snappier (default 0.11: a card goes where it is sent at once, as a card dealt by a hand does) */
  speed?: number
  onHover?: (hovered: boolean) => void
  /** Called when a flight ends */
  onArrive?: () => void
  /** The player can pick the card up with the pointer and let it go on the table (default false). A press that stays within a few pixels is still a click. While it is held the card follows the pointer, lifted, and goes back to its `target` when it is let go */
  draggable?: boolean
  /** The zones the card may be let go on, by the `id` of each `DropZone` (or the number of a cell of a `Board` that has `drops`). Those zones show themselves while the card is held. Default: any zone */
  dropOn?: readonly ZoneId[]
  /**
   * Where the card is drawn while it is held at the point (`x`, `z`) of the table, in the card's own frame, written into `out`: for a card whose frame is not the table's, a card of a hand held on the screen (`ScreenHand`), which lies down on the table under the pointer as it is
   * dragged (`screen.local` turns a pose of the table into that frame). The pointer then holds the card by its middle. Default: the card's own `target`, lifted, under the pointer (`dragGoal`)
   */
  heldPose?: (x: number, z: number, out: Pose, home: Pose, near?: { x: number; y: number; z: number } | null) => Pose
  /** Where the card is carried while another card is dragged and takes it along (a group of picked cards that follows the one held): a point of the table, or null while it is not carried. Read on every frame; the card is drawn there with `heldPose` */
  carried?: () => { x: number; z: number; near?: { x: number; y: number; z: number } } | null
  /** The card is picked up */
  onDragStart?: () => void
  /** The card was let go, on a zone or on none: which, and where it lay. The card goes back to its `target`; the game changes the target in the same step when the drop does something */
  onDrop?: (drop: CardDrop) => void
  /** The drag was given up (Escape, the pointer left the page) and nothing was dropped */
  onDragCancel?: () => void
  /**
   * What the game draws on the front (value, suit, name...), as three.js elements.
   * Their origin is the middle of the face, x to the right and y up, in the card's own units.
   * They move, flip and hover with the card, and ride above the face while it arches in flight.
   */
  children?: ReactNode
}

const targetTmp = new Vector3()
const scaleTmp = new Vector3()
const normalTmp = new Vector3()
const pointTmp = new Vector3()
const toCamera = new Vector3()
const quatTmp = new Quaternion()
const riseTmp = new Vector3()
const eyeTmp = new Vector3()

// A target that moves farther than this in one go sends the card flying instead of gliding
const JUMP = 4

// How far each coplanar layer sits outside the card's surface (`thickness / 2` from its middle), on the side its name says.
// At least 0.001 apart: the depth buffer is only about 0.0004 precise at the usual camera distance, so closer layers would flicker into one another
const FRONT = { face: 0.001, overlay: 0.002, gloss: 0.003 }
const BACK = { face: 0.001, halo: 0.006, shadow: 0.012 }

/** Has a flight of the card `body` leave from the top card of the draw pile */
function leaveDeck(flight: Flight, body: Group, deck: TablePile) {
  flight.p0.set(deck.at.x, pileTop(deck, Math.max(1, deck.shown)) + LAYER, deck.at.z)
  body.parent?.worldToLocal(flight.p0)
  body.position.copy(flight.p0)
}

// The landing of a card that bounces: how hard the spring is kicked at full strength, how long it takes to settle and how much it overshoots
const LAND_KICK = 2.2
const LAND_SETTLE = 0.32
const LAND_BOUNCE = 0.35
// A card whose face is more than this angle from where it must be, in radians, is being turned over, not straightened
const TURNING = 1.2
// It is turned over once it is this near, and keeps one pace until then
const TURNED = 0.02

// What the pressing of a card without a name cannot do: the keyboard has no way to it. Said once, in development
let warnedNoName = false

// The bloom's colours are read every frame so they can be tuned live; a colour is parsed only when it differs from the last one set
const tints = new WeakMap<Color, string>()
function tint(color: Color, value: string) {
  if (tints.get(color) === value) return
  tints.set(color, value)
  color.set(value)
}

// What bends a material along its height: the card's fold, half its height and the way it arches (the front and the rim towards the viewer, the back away)
const arch = (fold: { value: number }, height: number, dir: 1 | -1, grey: number) => ({ uFold: fold, uHalfH: { value: height / 2 }, uDir: { value: dir }, uGrey: { value: grey } })

/**
 * A playing card: a plane with a front and a back, a thickness, and the same behaviour in every game.
 * It glides to its `target`, flies there along a curve when it comes `from` somewhere or jumps far, flips, hovers, is lit by its `state` and casts a shadow.
 * What differs from game to game is passed in: the pictures, the `size` and what is drawn on the face (`children`).
 */
export function Card({
  id,
  target,
  from,
  front,
  back,
  size,
  gloss,
  shadow = true,
  above = false,
  state: asked,
  onPress: press,
  hidden = false,
  unseenWhileWaiting = false,
  ariaLabel,
  speed = 0.11,
  onHover,
  onArrive,
  draggable = false,
  dropOn,
  heldPose,
  carried,
  onDragStart,
  onDrop,
  onDragCancel,
  children,
}: CardProps) {
  const { width, height } = size
  const radius = cornerRadius(size)
  const ref = useRef<Group>(null)
  const reduced = usePrefersReducedMotion()
  const blooms = useCardBlooms()
  // While the table opens, puts a round away or deals, no card says whether it can be played: they all lie as any other, and light up or darken when the play opens
  const waiting = usePlayHeld()
  const state = waiting && asked !== undefined && asked !== "out" ? "base" : asked
  const stated = state !== undefined
  const onPress = hidden ? undefined : press
  const out = state === "out"
  const cardLook = useCardLook()
  const thickness = width * (cardLook.body.thickness ?? CARD_SETTINGS.thickness)
  const stride = Math.min(width, height) / 5
  const geo = useMemo(() => foldable(cardGeometry(width, height, radius), stride), [width, height, radius, stride])
  const edgeColor = cardLook.body.edge
  const edge = useMemo(() => (edgeColor ? foldable(wallGeometry(width, height, thickness, radius), stride) : null), [edgeColor, width, height, thickness, radius, stride])
  const fold = useRef({ value: 0 })

  const bloomMargin = Math.min(width, height) * CARD_STATE_SETTINGS.bloomSpread
  const bloomTex = stated ? haloTexture(width, height, bloomMargin, radius) : null

  const [hovered, setHovered] = useState(false)
  const [touched, setTouched] = useState(false)
  // Whether a press of this card does anything: the game's own say for a card in a state, a handler for one without
  const pressable = stated ? isPressable(state) && !!onPress : !!onPress
  // The keyboard stand-in of a card that can be pressed: one real button in the page, over the card
  const focused = useStandIn({ pressable: stated && isPressable(state) && !!onPress && !!ariaLabel, name: ariaLabel, onPress, anchor: ref })
  const drawn: CardState = stated ? effectiveState(state, { hovered, focused, pressed: touched }) : "base"
  const drawnRef = useRef<CardState>(drawn)
  const bloomsRef = useRef(blooms)
  const bloomMat = useRef<MeshBasicMaterial>(null)
  const bloomSide = useRef<Group>(null)
  const rise = useRef<Group>(null)
  const frontMat = useRef<MeshBasicMaterial | null>(null)
  const backMat = useRef<MeshBasicMaterial | null>(null)
  // What the state has put on the card so far: how lit its bloom is, how high it stands, how much it has grown, how dark it is. Each settles on what the state asks, at once for a visitor who asks for less motion
  const lived = useRef<Lived & { key: BloomKey }>({ ...AT_REST, key: "interactive" })
  // Where the card lies, which takes the pointer as well as the card drawn, for a card in a state: it neither rises nor grows with the state, so the card keeps the pointer as it rises from under it, and a press where it lies counts (`restingPlace`)
  const resting = useMemo(() => restingPlace(geo), [geo])
  const [glossTex] = useState(glossTexture)
  const [shadowTex] = useState(shadowTexture)
  const shadowRef = useRef<Mesh>(null)
  const glossRef = useRef<Mesh>(null)
  const overlayRef = useRef<Group>(null)
  const flight = useRef<Flight | null>(null)
  // The bounce of a landing (a spring about 0, added to the card's size) and the hop of a turn (a height), for a game whose cards move so (`CardMotion`)
  const pop = useRef({ value: 0, velocity: 0 })
  const hop = useRef(0)
  // When a card put down at once for a visitor who asks for less motion landed, on the clock of the frame, for its light (`landFlare`)
  const landedAt = useRef<number | null>(null)
  const turnsOver = useRef(false)
  const moved = useRef(false)
  const lastOne = useRef(new Vector3())
  useCursor(hovered && (pressable || draggable), draggable ? "grab" : "pointer")
  const memory = usePoseMemory()
  // Where the card is drawn while it is held, so a frame allocates nothing
  const [goal] = useState<Pose>(() => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 }))
  const drag = useDrag({
    enabled: draggable,
    // A card held in another frame lies down on the table, and is held by its middle
    level: heldPose ? 0 : target.position.y,
    grab: heldPose ? "centre" : "keep",
    position: () => ref.current?.position ?? null,
    // a card held in another frame is carried at the depth it was taken at first, under the pointer
    ...(heldPose ? { world: () => (ref.current ? ref.current.getWorldPosition(new Vector3()) : null) } : {}),
    dropOn,
    onClick: pressable
      ? (e) => {
          // A card that can be pressed takes the click: it goes no farther, to the table behind it or to a zone over it
          e.stopPropagation()
          onPress?.()
        }
      : undefined,
    onDragStart: () => {
      // A card that was still flying is picked out of the air
      flight.current = null
      onDragStart?.()
    },
    onDrop,
    onDragCancel,
  })

  // The debug panel's inspector reads the card under the pointer: what it reads is the card as it is then, not as it was when the pointer came
  const [inspectKey] = useState(() => Symbol("card"))
  const latest = useRef({ id, target })
  useEffect(() => {
    latest.current = { id, target }
    drawnRef.current = drawn
    bloomsRef.current = blooms
  })
  // A press that ends off the card (the pointer slid away, a touch was cancelled) still ends
  useEffect(() => {
    if (!touched) return
    const release = () => setTouched(false)
    window.addEventListener("pointerup", release)
    window.addEventListener("pointercancel", release)
    return () => {
      window.removeEventListener("pointerup", release)
      window.removeEventListener("pointercancel", release)
    }
  }, [touched])
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && !warnedNoName && stated && isPressable(state) && onPress && !ariaLabel) {
      warnedNoName = true
      console.warn("A Card that can be pressed has no `ariaLabel`, so no key reaches it: give it the game's word and the card's name")
    }
  })
  // What the visitor does to the card makes a sound, for a game that declares it: under the pointer, pressed, picked. Not the first time the card is drawn, which is no change
  const lastDrawn = useRef<CardState>(drawn)
  useEffect(() => {
    const name = soundOfTransition(lastDrawn.current, drawn)
    lastDrawn.current = drawn
    if (name) playSound(name, { optional: true })
  }, [drawn])
  useEffect(() => () => inspector.leave(inspectKey), [inspectKey])
  const reading = (): CardReading => {
    const { id: named, target: to } = latest.current
    const g = ref.current
    const f = flight.current
    return {
      id: named === undefined ? "(no id)" : String(named),
      position: g ? [g.position.x, g.position.y, g.position.z] : [0, 0, 0],
      target: [to.position.x, to.position.y, to.position.z],
      scale: g ? g.scale.x : 1,
      targetScale: to.scale,
      flight: f ? { time: f.t, duration: f.duration } : null,
    }
  }

  const start = (g: Group, delay = 0) => {
    flight.current = startFlight(g, target, delay, CARD_SETTINGS)
    // A card that flies makes a sound as it leaves and another as it lands, on the audio clock so that they keep time with the flight, for a game that declares them (`SHARED_EFFECTS`)
    for (const cue of flightCues(delay, flight.current.duration)) playSound(cue.name, { delay: cue.delay, optional: true })
  }

  // What the card looks like now, read as it leaves the table
  const unseen = useRef(false)
  // Where the pointer is on the card, from its middle to its edges (-1 to 1), for its lean
  const under = useRef<{ u: number; v: number } | null>(null)
  // A card dealt in the frame a round ends waits, unseen, for the end of the round to play out (`Sweep`): checked on its first frame, once the table has seen the round end
  const fresh = useRef(true)
  const fromDeck = useRef(false)
  const moments = useTableMoments()
  // A card that came from another place of the table (the memory had it), and how long it still waits unseen at its new place while the cards of a round that ends gather (`Sweep`)
  const recalled = useRef(false)
  const waitsHere = useRef(0)
  const looks = useRef({ front, back, size, hidden })
  useLayoutEffect(() => {
    looks.current = { front, back, size, hidden }
  })

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    // The card that left the table under this id a moment ago. It is taken out of the memory even when `from` wins, so no old sighting is left to mislead a later card
    // React runs this again on the same card when a Suspense boundary above it hides and shows the table once more (a texture of the next round loading): the card starts over from a clean slate, shown, and looks again on its
    // next frame whether a round that ends makes it wait, or it would stay unseen for good
    fresh.current = true
    unseen.current = false
    waitsHere.current = 0
    g.visible = !looks.current.hidden
    const left = memory && id !== undefined ? memory.recall(id, g, target) : null
    const p = from ?? left ?? target
    recalled.current = !from && !!left
    g.position.copy(p.position)
    g.quaternion.copy(p.quaternion)
    g.scale.setScalar(p.scale)
    lastOne.current.copy(target.position)
    if (from) {
      start(g, from.delay ?? 0)
      unseen.current = unseenWhileWaiting && (from.delay ?? 0) > 0
      if (unseen.current) g.visible = false
    }
    // From a pose that is not given, the card flies when it is far from its target and glides when it is near, like a target that moves
    else if (left && g.position.distanceTo(target.position) > CARD_SETTINGS.recallJump) start(g)
    // On its way out the card writes down where it was, for the card with the same id that appears next, and what it looked like, for the sweep of a table that gathers the cards that leave it for good (`sweepTo` of `Table`)
    return () => {
      if (memory && id !== undefined) memory.remember(id, g, looks.current.hidden ? undefined : { front: looks.current.front, back: looks.current.back, size: looks.current.size }, !fresh.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame(({ pointer, clock, camera }, frame) => {
    // the clock of the table's motion: the motion lab slows it down
    const dt = motionDt(frame)
    const S = CARD_SETTINGS
    const t = clock.elapsedTime
    if (shadowRef.current) (shadowRef.current.material as MeshBasicMaterial).opacity = S.shadow
    // A card the table draws in a state has the shine under the pointer unless the game gives its own
    const touching = drawnRef.current === "hover" || drawnRef.current === "pressed"
    const shine = gloss !== undefined ? (gloss === true ? cardLook.gloss() : gloss || 0) : touching ? cardLook.gloss() : 0
    if (glossRef.current) {
      const m = glossRef.current.material as MeshBasicMaterial
      easing.damp(m, "opacity", shine, 0.3, dt)
      glossRef.current.visible = m.opacity > 0.01
      if (shine > 0) {
        easing.damp(glossTex.offset, "x", -pointer.x * S.glossMotion, 0.15, dt)
        easing.damp(glossTex.offset, "y", -pointer.y * S.glossMotion, 0.15, dt)
      }
    }
    const g = ref.current
    if (!g) return
    // While the card is held it goes where the pointer has it, lifted; the rest of the time it goes to the place the game gives it
    const held = drag.held.current ?? carried?.() ?? null
    const aim = held ? (heldPose ? heldPose(held.x, held.z, goal, target, held.near) : dragGoal(goal, target, held.x, held.z, DRAG_SETTINGS.lift, DRAG_SETTINGS.grow)) : target
    if (!held && !flight.current && target.position.distanceTo(lastOne.current) > JUMP && g.position.distanceTo(target.position) > JUMP) start(g)
    lastOne.current.copy(aim.position)

    if (fresh.current) {
      fresh.current = false
      const wait = roundWait(moments)
      // It went to another place as the round ended (the pack takes its old place's look), or it is put down with no flight: it is simply there once the pack is gone
      if (wait > 0 && (recalled.current || !flight.current)) {
        flight.current = null
        g.position.copy(target.position)
        g.quaternion.copy(target.quaternion)
        g.scale.setScalar(target.scale)
        waitsHere.current = gatherWait(moments)
        g.visible = false
      } else if (wait > 0 && flight.current && flight.current.t <= 0) {
        flight.current.t -= wait
        unseen.current = true
        fromDeck.current = true
        g.visible = false
      }
      // A card that sets out while nobody may play is of the deal: the play opens once it has landed
      if (flight.current && playHeld()) holdPlay((flight.current.duration - flight.current.t) / Math.max(0.05, MOTION_CLOCK.scale))
    }
    if (waitsHere.current > 0) {
      waitsHere.current -= dt
      g.visible = waitsHere.current <= 0 && !hidden
    }
    // a card that waits unseen shows itself when it sets out
    if (unseen.current) {
      const out = !flight.current || flight.current.t >= 0
      // a card of the next deal leaves from the top of the draw pile, which the cards of the last round were just poured on
      if (out && fromDeck.current && moments?.deck && flight.current) leaveDeck(flight.current, g, moments.deck)
      g.visible = out && !hidden
      if (out) unseen.current = fromDeck.current = false
    }
    if (flight.current) {
      // A visitor who asks for less motion, on a table that says so (`reducedJump`): the card is where it lands as soon as it sets out, and lights up there for a moment instead of flying
      const jump = reduced && S.reducedJump > 0
      if (jump && flight.current.t + dt >= 0) {
        g.position.copy(target.position)
        g.quaternion.copy(target.quaternion)
        g.scale.setScalar(target.scale)
        fold.current.value = 0
        flight.current = null
        landedAt.current = t
        onArrive?.()
      } else if (jump) flight.current.t += dt
      else if (stepFlight(flight.current, dt, g, target, S, fold.current)) {
        flight.current = null
        if (!reduced) pop.current.velocity = -LAND_KICK * (cardLook.motion.land ?? 0)
        onArrive?.()
      }
      hop.current = 0
    } else {
      fold.current.value *= Math.max(0, 1 - dt * 8)
      const smooth = held ? followSeconds(drag.reduced) : speed
      targetTmp.copy(aim.position)
      easing.damp3(g.position, targetTmp, smooth, dt)
      // A card that is turned over where it lies rises as it turns, highest when it stands on its side, and takes the time the game gives a turn
      const angle = held || reduced ? 0 : g.quaternion.angleTo(aim.quaternion)
      if (angle > TURNING) turnsOver.current = true
      else if (angle < TURNED) turnsOver.current = false
      hop.current = (cardLook.motion.hop ?? 0) * height * Math.sin(Math.min(angle, Math.PI)) ** 2
      easing.dampQ(g.quaternion, aim.quaternion, turnsOver.current ? (cardLook.motion.turn ?? smooth) : smooth, dt)
      easing.damp3(g.scale, scaleTmp.setScalar(aim.scale), smooth, dt)
    }
    // A card in a state takes on its look; a card that has lost its state while it stood raised, grown or dark settles back as a card at rest, and is then left alone
    const landing = landedAt.current === null ? 0 : landFlare(t - landedAt.current)
    if (landing === 0) landedAt.current = null
    if (stated || !atRest(lived.current) || landing > 0) {
      const SS = cardLook.states
      const look = stateLook(stated ? drawnRef.current : "base", SS)
      const now = lived.current
      if (look.theme) now.key = look.theme
      const settle = (name: "bloom" | "lift" | "scale" | "dim", to: number) => {
        if (reduced) now[name] = to
        else easing.damp(now, name, to, to < now[name] && SS.bloomSettleOut > 0 ? SS.bloomSettleOut : SS.bloomSettle, dt)
      }
      // The lift and the growth move as the game asks: a glide, or a spring that snaps the card up (`liftSettle`, `liftBounce`), and its own for a card that goes back down (`liftSettleOut`, `liftBounceOut`)
      const move = (name: "lift" | "scale", speed: "liftSpeed" | "scaleSpeed", to: number) => {
        const down = SS.liftSettleOut > 0 && Math.abs(to - (name === "scale" ? 1 : 0)) < Math.abs(now[name] - (name === "scale" ? 1 : 0))
        const period = down ? SS.liftSettleOut : SS.liftSettle
        const bounce = down ? SS.liftBounceOut : SS.liftBounce
        if (reduced) {
          now[name] = to
          now[speed] = 0
        } else if (bounce > 0 || (down && SS.liftBounce > 0)) {
          const next = springStep(now[name], now[speed], to, period, bounce, dt)
          now[name] = next.value
          now[speed] = next.velocity
        } else easing.damp(now, name, to, period, dt)
      }
      settle("bloom", look.bloom)
      move("lift", "liftSpeed", reduced && drawnRef.current === "hover" ? look.lift * SS.reducedHoverLift : look.lift)
      move("scale", "scaleSpeed", look.scale)
      settle("dim", look.dim)
      if (!stated && atRest(now)) Object.assign(now, AT_REST)
      // The bloom lies behind the card, away from the camera, so it reaches out round the card whichever way it faces: a card face up, standing up, or a pile face down
      const light = bloomsRef.current[now.key]
      if (bloomMat.current && bloomSide.current) {
        const pulse = drawnRef.current === "interactive" && !reduced ? Math.sin(t * SS.bloomSpeed) * SS.bloomPulse : 0
        // a press beside what can be chosen makes it swell once, even for a visitor who asks for less motion: it is light, not movement
        const flare = drawnRef.current === "interactive" ? missFlare(sinceMissedPress(), SS) : 0
        const lit = Math.min(1, now.bloom * SS.bloomOpacity * light.strength * (1 + pulse + flare))
        // a card put down at once for a visitor who asks for less motion is lit where it lands, in the light of a card under the pointer
        const landLight = landing * SS.bloomOpacity * bloomsRef.current.hover.strength
        bloomMat.current.opacity = Math.max(lit, landLight)
        tint(bloomMat.current.color, landLight > lit ? bloomsRef.current.hover.color : light.color)
        bloomSide.current.visible = bloomMat.current.opacity > 0.01
        g.getWorldQuaternion(quatTmp)
        normalTmp.set(0, 0, 1).applyQuaternion(quatTmp)
        toCamera.copy(camera.position).sub(g.getWorldPosition(scaleTmp))
        const behind = haloSide(normalTmp, toCamera) === "back"
        bloomSide.current.position.z = behind ? -thickness / 2 - BACK.halo : thickness / 2 + BACK.halo
        bloomSide.current.rotation.y = behind ? 0 : Math.PI
      }
      // A card that cannot be chosen is darker, picture and back alike
      frontMat.current?.color.setScalar(1 - now.dim)
      backMat.current?.color.setScalar(1 - now.dim)
    }
    // The bounce of a landing: a spring that was kicked when the card landed, at rest the rest of the time
    const bounce = pop.current
    if (bounce.value !== 0 || bounce.velocity !== 0) {
      const next = springStep(bounce.value, bounce.velocity, 0, LAND_SETTLE, LAND_BOUNCE, dt)
      const still = Math.abs(next.value) < 0.0005 && Math.abs(next.velocity) < 0.005
      bounce.value = still ? 0 : next.value
      bounce.velocity = still ? 0 : next.velocity
    }
    // A card under the pointer leans the way the pointer lies on it, and comes back flat when it leaves; a card that is held or asked for less motion does not lean
    const tilted = rise.current
    if (tilted && (under.current || tilted.rotation.x !== 0 || tilted.rotation.y !== 0)) {
      const leans = under.current && !reduced && !held && drawnRef.current === "hover"
      g.getWorldQuaternion(quatTmp)
      normalTmp.set(0, 0, 1).applyQuaternion(quatTmp)
      toCamera.copy(camera.position).sub(g.getWorldPosition(scaleTmp))
      const lean = leanOf(leans ? under.current : null, normalTmp.dot(toCamera) >= 0, cardLook.states.hoverLean)
      easing.damp(tilted.rotation, "x", lean.x, cardLook.states.leanSettle, dt)
      easing.damp(tilted.rotation, "y", lean.y, cardLook.states.leanSettle, dt)
      if (!leans && Math.abs(tilted.rotation.x) + Math.abs(tilted.rotation.y) < 1e-4) tilted.rotation.set(0, 0, 0)
    }
    // The rise of the card over its place: the state's lift and the hop of a turn, with the state's growth and the bounce of a landing about its middle, whichever way it faces. Its place on the table, and the memory of it, stay as they were
    const up = lived.current.lift * height + hop.current
    const grown = lived.current.scale * (1 + bounce.value)
    if (rise.current && (stated || moved.current || up !== 0 || grown !== 1)) {
      g.getWorldQuaternion(quatTmp)
      // a card held by the pointer rises toward the camera, along the line from the eye through it, so that it stays under the pointer; one at its place rises straight up
      if (held) g.getWorldPosition(riseTmp).negate().add(camera.getWorldPosition(eyeTmp)).normalize().multiplyScalar(up)
      else riseTmp.set(0, up, 0)
      rise.current.position.copy(riseTmp).applyQuaternion(quatTmp.invert())
      rise.current.scale.setScalar(grown)
      moved.current = up !== 0 || grown !== 1
    }
    // The face arches by up to `fold * height / 2` towards the viewer: lift what is drawn on it by as much, or the arch would hide it
    if (overlayRef.current) overlayRef.current.position.z = thickness / 2 + FRONT.overlay + Math.max(0, fold.current.value) * (height / 2)
    if (shadowRef.current) {
      const top = normalTmp.set(0, 0, 1).applyQuaternion(g.quaternion).y >= 0
      shadowRef.current.position.z = top ? -thickness / 2 - BACK.shadow : thickness / 2 + BACK.shadow
    }
  })

  return (
    <group
      name={CARD_NAME}
      ref={ref}
      visible={!hidden}
      renderOrder={above ? 20 : 0}
      // A handler only on a card that can be pressed or dragged: one with none is no control, to the pointer or to a check of the board
      onPointerDown={
        pressable || drag.bind.onPointerDown
          ? (e) => {
              if (pressable) setTouched(true)
              drag.bind.onPointerDown?.(e)
            }
          : undefined
      }
      onPointerUp={pressable ? () => setTouched(false) : undefined}
      onClick={drag.bind.onClick}
      onPointerOver={(e) => {
        // a card that is no control lets the pointer by to what lies behind it, as it lets a click by (`keepsPointer`)
        if (keepsPointer({ pressable, draggable, hears: !!onHover })) e.stopPropagation()
        setHovered(true)
        onHover?.(true)
        if (DEBUG_VIEW.inspector) inspector.enter(inspectKey, reading)
      }}
      // Where the pointer is on the card, read against its place and not against the card that leans
      onPointerMove={
        pressable
          ? (e) => {
              if (!ref.current || e.pointerType === "touch") return
              const at = ref.current.worldToLocal(pointTmp.copy(e.point))
              under.current = { u: (2 * at.x) / width, v: (2 * at.y) / height }
            }
          : undefined
      }
      onPointerOut={() => {
        under.current = null
        setHovered(false)
        setTouched(false)
        onHover?.(false)
        inspector.leave(inspectKey)
      }}
    >
      <mesh ref={shadowRef} position={[0.04, -0.07, -0.03]} raycast={() => null} visible={shadow}>
        <planeGeometry args={[width * 1.18, height * 1.1]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
      {stated && <primitive object={resting} />}
      <group ref={rise} renderOrder={above ? 20 : 0}>
        <mesh geometry={geo} position-z={thickness / 2 + FRONT.face}>
          <meshBasicMaterial
            ref={(m) => {
              frontMat.current = m
              applyFold(m, arch(fold.current, height, 1, out ? 1 : 0))
            }}
            map={front}
            transparent={above}
            toneMapped={false}
          />
        </mesh>
        {children && (
          <group ref={overlayRef} position-z={thickness / 2 + FRONT.overlay}>
            {children}
          </group>
        )}
        {edge && (
          <mesh geometry={edge} position-z={-thickness / 2} raycast={() => null}>
            <meshBasicMaterial ref={(m) => applyFold(m, arch(fold.current, height, 1, out ? 1 : 0))} color={edgeColor} transparent={above} toneMapped={false} />
          </mesh>
        )}
        <mesh ref={glossRef} geometry={geo} position-z={thickness / 2 + FRONT.gloss} raycast={() => null} visible={false}>
          <meshBasicMaterial map={glossTex} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh geometry={geo} rotation-y={Math.PI} position-z={-thickness / 2 - BACK.face}>
          <meshBasicMaterial
            ref={(m) => {
              backMat.current = m
              applyFold(m, arch(fold.current, height, -1, out ? 1 : 0))
            }}
            map={back}
            transparent={above}
            toneMapped={false}
          />
        </mesh>
        {stated && (
          <group ref={bloomSide} visible={false}>
            <mesh raycast={() => null}>
              <planeGeometry args={[width + 2 * bloomMargin, height + 2 * bloomMargin]} />
              <meshBasicMaterial ref={bloomMat} map={bloomTex} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  )
}
