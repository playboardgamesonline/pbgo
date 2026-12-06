"use client"

import type { End, Face, PlayerView, ShownCard } from "@trio/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  FELT_MAT,
  ActionLabel,
  CARD_STATE_SETTINGS,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardLookProps,
  effectiveState,
  frameBoxOfPoses,
  HandShadow,
  HELD_FAN_FIELDS,
  Hotspot,
  hotspotOf,
  inFrame,
  joinBoxes,
  NO_TOUCH,
  onTable,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type SurfaceProps,
  Table,
  type TableBox,
  type Touch,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { Color as Tint, Quaternion, Vector3 } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { closeZoom, closeZoomUnless, toggleZoom } from "@pbgo/core/lib/lens"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { type Drawn, drawnOf, type Moment } from "./drawn"
import { fanKeysFor, NO_FAN, type Returning } from "./fan"
import {
  CARD,
  chairsOf,
  dealtFrom,
  DOWN_YAW,
  endPose,
  endSlots,
  HAND_SETTINGS,
  HELD_SETTINGS,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  middlePoses,
  plateSettingsOf,
  shownPoses,
  trioPoses,
  VIEW_TILT,
} from "./layout"
import { dealSeconds, PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, type Faces, useFaces } from "./textures"
import { type ClientAction, handAction, placeAction, pressableHands, pressablePlaces } from "./turn"

/** How far the pool of light of the table reaches, in world units: past it the table is its plain edge colour */
const POOL_RADIUS = 15

/** How far the pool of light is taken toward black from the surface colour of the settings: the owner's call for every table, dark, with no grain (Hanabi's `DARKER`) */
const DARKER = 0.55

/** A colour of the settings taken toward black by a share */
const darker = (color: string, share: number) => `#${new Tint(color).multiplyScalar(1 - share).getHexString()}`

/**
 * The table: the edge colour of the settings (the black of the box), under the felt of the platform's tables (`FELT_MAT` of the kit), and a pool of light round the middle, where the cards lie, of the
 * settings' surface colour (the grey of the papel picado of the back of the cards) taken toward black, so that the black border of every card still reads against the table
 */
const surfaceOf = (theme: { surface: string; surfaceDark: string }): SurfaceProps => ({ ...FELT_MAT, color: theme.surfaceDark, light: { center: darker(theme.surface, DARKER), radius: POOL_RADIUS } })

/**
 * How Trio's cards stand for the player, over the table's: a card that can be revealed is barely lit and never breathes, and no shine follows the pointer, since the faces are flat paper; under the pointer a card is pushed up, with a little spring, as a card
 * taken between two fingers is (Odin's and dnup's look, which the owner asked for). The debug panel still tunes the rest
 */
const TRIO_CARDS: CardLookProps["states"] = {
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

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** A half turn about the vertical: a card that stood with its back to the middle of the table shows its face to it */
const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)

export type SceneProps = {
  view: PlayerView
  /** The faces and the back of the cards and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** What the viewer sends: a card revealed. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server, or the last one is still playing out on the table: nothing can be pressed until it is over */
  busy: boolean
  /** When each thing of the last move happens (`timelineOf`): where the card revealed comes from, how the turn ended, the opening deal */
  timeline: Timeline
  /** The last move is one the board watched come: it plays it out. A table that is opened, or reloaded, is drawn as it is and plays nothing */
  playing: boolean
  /** The cards of the turn the last move ended, while it plays out: they lie face up where they were revealed (`drawn.ts`) */
  moment: Moment | null
  /** A player's nickname, for the names the board says of a hand */
  nickname: (id: string) => string
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`), and so does the opening deal */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The ids of the cards a click zooms now: every card that lies face up and has nothing else to do; a card zoomed that is no longer one of them is laid back */
function zoomableIds(drawn: Drawn, revealable: { own: boolean }): number[] {
  const middle = drawn.middle.flatMap((place) => (place.kind === "up" ? [place.face.id] : []))
  const shown = [...drawn.shown.values()].flat().map((card) => card.card.id)
  const trios = [...drawn.trios.values()].flat(2).map((face) => face.id)
  // the ends of the viewer's hand are revealed by a press on their turn, the cards between them are read
  const mine = drawn.mine.filter((_, i) => !revealable.own || (i > 0 && i < drawn.mine.length - 1)).map((face) => face.id)
  return [...middle, ...shown, ...trios, ...mine]
}

function World({ view, catalog, onAction, busy, timeline, playing, moment, nickname, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace, and the hands are the kit's Held hands and Hand folders
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, else the kit's own. The display font writes the names
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words } = catalog
  const meId = view.me
  const ids = view.players.map((player) => player.id)
  // The line of every player, along the axis of their seat: the plate, the cards revealed, the trios and the hand, in the frame of the seat
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  const plates = plateSettingsOf(chairs)
  const drawn = drawnOf(view, moment)

  // The opening deal: every card comes in from above the middle once the start screen has gone, the middle first and then the hands; none lies on the table while the screen is up. A table reloaded in a game under way is drawn as it is
  const opening = playing && timeline.opening
  const beforeDeal = opening && !!onStartScreen
  const dealing = opening && !onStartScreen
  const dealt = dealtFrom(chairs)
  const middleCount = view.middle.length
  const handDelay = dealSeconds(middleCount + 1)

  // What can be pressed now: the face-down places of the middle and the two ends of every hand that holds a card, on the viewer's turn only
  const places = new Set(pressablePlaces(view, busy))
  const hands = new Set(pressableHands(view, busy))
  const revealPlace = (place: number) => onAction(placeAction(place))
  const revealHand = (target: string, end: End) => onAction(handAction(target, end))

  // a card zoomed to be read is laid back when the board goes, and when it is no longer face up with nothing else to do
  useEffect(() => () => closeZoom(), [])
  const alive = zoomableIds(drawn, { own: meId !== null && hands.has(meId) }).join(",")
  useEffect(() => closeZoomUnless(new Set(alive ? alive.split(",").map(Number) : [])), [alive])
  /** A card that lies face up and does nothing when pressed is zoomed by a click, to be read (`Lens` of the screen), and laid back by another */
  const zoom = (face: Face) => () => toggleZoom({ id: face.id, face: faces.face(face.number).image as HTMLCanvasElement })

  /** The card the last move revealed, from the hand of an opponent, laid in front of them: it flies from the end of their fan it was revealed from, the hand still the size it was */
  const revealedFrom = (owner: string, card: ShownCard, row: readonly ShownCard[]): Pose | undefined => {
    const from = timeline.revealed?.from
    if (!playing || !from || !("player" in from) || from.player !== owner || owner === meId || row.at(-1)?.card.id !== card.card.id) return undefined
    const line = placed.get(owner)
    const hand = drawn.hands.get(owner)
    if (!line || !hand || !("end" in card.from) || card.from.end !== from.end) return undefined
    return endPose(line.seat, hand.count + 1, from.end, chairs)
  }

  // The middle: each place keeps its card for the whole game (open point 3). A face-down card can be revealed on the viewer's turn; a card turned face up by the last move turns over in its place, and a card of a turn that failed turns back down in it
  const middleSlots = middlePoses(view.players.length, chairs)
  const middleLayout: Pose[] = []
  const middleCards: ZoneCard[] = []
  drawn.middle.forEach((place, i) => {
    const slot = middleSlots[i]
    if (!slot || place.kind === "empty" || beforeDeal) return
    const scale = slot.scale
    const down = onTable(slot.position.x, slot.position.z, { face: "down", yaw: DOWN_YAW, scale })
    const up = onTable(slot.position.x, slot.position.z, { face: "up", scale })
    if (place.kind === "up") {
      const revealedNow = playing && timeline.revealed !== null && "place" in timeline.revealed.from && timeline.revealed.from.place === i
      const ended = playing && view.results !== null
      middleLayout.push(up)
      middleCards.push({ key: `card-${place.face.id}`, id: `card-${place.face.id}`, front: faces.face(place.face.number), back: faces.back, ...(revealedNow || ended ? { from: down } : {}), onPress: zoom(place.face) })
      return
    }
    // a card of a turn that failed, going back face down: it turns over from face up where it lay
    const goingBack = playing && place.known !== null && timeline.ending?.kind === "miss" && !moment
    const entering = dealing ? { from: { ...dealt, delay: i * PACE_SETTINGS.deal } } : goingBack ? { from: up } : {}
    const front = place.known ? faces.face(place.known.number) : faces.back
    const card: ZoneCard = { key: `place-${i}`, id: `place-${i}`, front, back: faces.back, ...entering }
    middleLayout.push(down)
    middleCards.push(places.has(i) ? { ...card, state: "interactive", onPress: () => revealPlace(i), ariaLabel: fill(words.revealPlace, { number: i + 1 }) } : card)
  })

  // The viewer's hand on the screen: the card under the pointer is brought forward over its neighbours
  const [hovered, setHovered] = useState<number | null>(null)
  const mine = beforeDeal ? [] : drawn.mine
  const raised = mine.findIndex((face) => face.id === hovered)
  const ownPressable = meId !== null && hands.has(meId)
  const ownCard = (face: Face, i: number): ZoneCard => {
    const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
    const base: ZoneCard = { key: `card-${face.id}`, id: `card-${face.id}`, front: faces.face(face.number), back: faces.back, onHover }
    // the two ends of the hand, its lowest and its highest card, are revealed by a press on the viewer's turn (leaflet p. 4: never a card from the middle of a hand, the player's own included)
    const end: End | null = !ownPressable ? null : i === 0 ? "lowest" : i === mine.length - 1 ? "highest" : null
    if (end && meId) return { ...base, state: "interactive", onPress: () => revealHand(meId, end), ariaLabel: end === "lowest" ? words.revealOwnLowest : words.revealOwnHighest }
    return { ...base, onPress: zoom(face) }
  }

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)
        if (!line) return null
        const viewer = player.id === meId
        const shown = drawn.shown.get(player.id) ?? []
        const trios = drawn.trios.get(player.id) ?? []
        const hand = drawn.hands.get(player.id) ?? { count: 0, low: 0, high: 0 }
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the player's cards, in the frame of the seat, turned as the name reads: the avatar and the name. The trios won lie in front of the player, and the HUD counts them */}
            <PlayerSeat id={player.id} frame={line.seat} above={joinBoxes([line.shown, line.trios, line.hand])!} settings={plates} font={lettering.display} nameStyle={{ weight: lettering.weight }} />
            {/* The cards revealed from the player's hand in the turn under way (or the turn the last move ended, while it plays out), face up in front of them, in the order revealed */}
            <Zone
              frame={line.seat}
              layout={shownPoses(shown.length, line, chairs)}
              size={CARD_SIZE}
              cards={shown.map((card) => {
                const from = revealedFrom(player.id, card, shown)
                return { key: `card-${card.card.id}`, id: `card-${card.card.id}`, front: faces.face(card.card.number), back: faces.back, ...(from ? { from } : {}), onPress: zoom(card.card) }
              })}
            />
            {/* The trios the player won, face up for good, three cards each, in the order won */}
            <Zone frame={line.seat} layout={trioPoses(trios.length, line, chairs)} size={CARD_SIZE} cards={trios.flat().map((face) => ({ key: `card-${face.id}`, id: `card-${face.id}`, front: faces.face(face.number), back: faces.back, onPress: zoom(face) }))} />
            {/* An opponent's hand: a small fan of backs that stands, its two ends pressed on the viewer's turn. The viewer's own is held on the screen */}
            {!viewer && !beforeDeal && (
              <OpponentHand
                line={line}
                hand={hand}
                faces={faces}
                chairs={chairs}
                revealed={player.hand}
                returning={returningOf(view, player.id)}
                pressable={hands.has(player.id)}
                onReveal={(end) => revealHand(player.id, end)}
                labels={{ lowest: words.lowest, highest: words.highest }}
                aria={{ lowest: fill(words.revealLowest, { player: nickname(player.id) }), highest: fill(words.revealHighest, { player: nickname(player.id) }) }}
                enter={dealing ? { from: dealt, delay: handDelay } : null}
              />
            )}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen, lowest first */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(mine.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(dealing ? { enter: screen.local({ ...dealt, delay: handDelay }), stagger: PACE_SETTINGS.deal * 2 } : {})} cards={mine.map(ownCard)} />}
        </ScreenHand>
      )}

      {/* The middle of the table, on the bare table: its places, face down, face up while revealed, empty once won */}
      <Zone layout={middleLayout} size={CARD_SIZE} cards={middleCards} />
    </>
  )
}

/** The cards of a turn that failed that come back to a player's hand, while the view still says which they are: their names, the low end's and the high end's in the order revealed, and the face of each, which shows as it turns away */
function returningOf(view: PlayerView, playerId: string): { names: Returning; faces: ReadonlyMap<string, Face> } {
  const mine = view.missed.filter((card) => "player" in card.from && card.from.player === playerId)
  const of = (end: End) => mine.flatMap((card) => ("end" in card.from && card.from.end === end ? [`card-${card.card.id}`] : []))
  return { names: { low: of("lowest"), high: of("highest") }, faces: new Map(mine.map((card) => [`card-${card.card.id}`, card.card])) }
}

type OpponentHandProps = {
  line: Line
  /** The hand as it is drawn: how many cards it holds and how many lie face up in front of the player, out of each end */
  hand: { count: number; low: number; high: number }
  faces: Faces
  chairs: number
  /** The faces of the hand, once the game is over and every card is face up (reading 9), lowest first; null while the hand is hidden */
  revealed: readonly Face[] | null
  /** The cards that come back to it after a turn that failed: their names and their faces */
  returning: { names: Returning; faces: ReadonlyMap<string, Face> }
  /** Its two ends can be revealed now (the viewer's turn, a hand that holds a card) */
  pressable: boolean
  onReveal: (end: End) => void
  /** The words over the end under the pointer, and what a screen reader says of each end */
  labels: Record<End, string>
  aria: Record<End, string>
  /** The opening deal: the cards come in from above the middle, after the middle's */
  enter: { from: Pose; delay: number } | null
}

/**
 * Another player's hand: a small fan of backs that stands in the frame of their seat, with its small round shadow, the cards named by the board's rule (`fan.ts`), since a card leaves the hand from either end and comes back to it. Its lowest card is at the left
 * end as the viewer sees it and its highest at the right end (`endSlots`), and on the viewer's turn those two cards can be revealed: each is lit, and the one under the pointer says which end it is over it (`ActionLabel`). Once the game is over the fan turns its
 * faces to the middle of the table.
 */
function OpponentHand({ line, hand, faces, chairs, revealed, returning, pressable, onReveal, labels, aria, enter }: OpponentHandProps) {
  const [held, setHeld] = useState(NO_FAN)
  const now = fanKeysFor(held, hand, returning.names)
  if (now !== held) setHeld(now)
  // What the visitor does to each end of the hand: the area over its half of the fan (`Hotspot`, which takes the press, so that the far end of a hand seen from the side is reached), the end card under the pointer, and the word over it. The end touched lights
  // and its word shows
  const [areas, setAreas] = useState<Record<End, Touch>>({ lowest: NO_TOUCH, highest: NO_TOUCH })
  const [cardOver, setCardOver] = useState<End | null>(null)
  const [labelTouch, setLabelTouch] = useState<Touch>(NO_TOUCH)
  const [labelEnd, setLabelEnd] = useState<End | null>(null)
  const touchOf = (end: End): Touch => {
    const area = areas[end]
    const word = labelEnd === end ? labelTouch : NO_TOUCH
    return { hovered: area.hovered || word.hovered || cardOver === end, focused: area.focused || word.focused, pressed: area.pressed || word.pressed }
  }
  const touched = (end: End) => {
    const touch = touchOf(end)
    return touch.hovered || touch.focused || touch.pressed
  }
  const shownEnd: End | null = !pressable ? null : touched("lowest") ? "lowest" : touched("highest") ? "highest" : null
  if (shownEnd !== null && shownEnd !== labelEnd) setLabelEnd(shownEnd)
  const count = now.keys.length
  const slots = heldLayout(count, line.seat, chairs).map((pose) => (revealed ? { ...pose, quaternion: pose.quaternion.clone().premultiply(HALF_TURN) } : pose))
  const ends = endSlots(line.seat, count, chairs)
  // the names run from the lowest end to the highest; the slots from the viewer's left
  const indexAt = (slot: number) => (ends.lowest === 0 ? slot : count - 1 - slot)
  const shadow = heldShadowOf(chairs)
  const cards = slots.map((_, slot): ZoneCard => {
    const index = indexAt(slot)
    const key = now.keys[index]!
    // the faces once the game is over; a card of a turn that failed, coming back, shows its face as it turns away, while the view still says what it is; else the back
    const face = revealed?.[index] ?? returning.faces.get(key)
    const card: ZoneCard = { key, ...(key.startsWith("card-") ? { id: key } : {}), front: face ? faces.face(face.number) : faces.back, back: faces.back, ...(enter ? { from: { ...enter.from, delay: enter.delay + slot * PACE_SETTINGS.deal * 2 } } : {}) }
    const end: End | null = !pressable ? null : count === 1 || slot === ends.lowest ? "lowest" : slot === ends.highest ? "highest" : null
    if (!end) return card
    // lit while it can be revealed, brighter while its end is touched; the press is the area's, behind it, which a card that cannot be pressed lets through
    return { ...card, state: effectiveState("interactive", touchOf(end)), onHover: (hovering: boolean) => setCardOver((current) => (hovering ? end : current === end ? null : current)) }
  })
  // the areas that take the press: the half of the fan on the side of each end, as the camera sees the cards that stand (the whole fan for a hand of one card, which is both ends)
  const box = count > 0 ? frameBoxOfPoses(slots, CARD, line.seat, { tilt: VIEW_TILT }) : null
  const halves: [End, TableBox][] = !pressable || !box ? [] : count === 1 ? [["lowest", box]] : (["lowest", "highest"] as End[]).map((end) => {
    const middle = (box.minX + box.maxX) / 2
    const first = ends[end] === 0
    return [end, first ? { ...box, maxX: middle } : { ...box, minX: middle }]
  })
  const labelSlot = shownEnd === null || count === 0 ? null : count === 1 ? 0 : ends[shownEnd]
  const labelPose = labelSlot === null ? null : inFrame(line.seat, slots[labelSlot]!)
  const scale = labelPose?.scale ?? 1
  return (
    <>
      {count > 0 && <HandShadow at={line.seat} radius={shadow.radius(count)} {...(shadow.opacity === undefined ? {} : { opacity: shadow.opacity })} />}
      <Zone frame={line.seat} layout={slots} size={CARD_SIZE} cards={cards} />
      {halves.map(([end, area]) => (
        <Hotspot key={end} {...hotspotOf({ frame: line.seat, box: area })} hitY={AREA_Y} ariaLabel={aria[end]} onPress={() => onReveal(end)} onTouch={(touch) => setAreas((now) => ({ ...now, [end]: touch }))} />
      ))}
      {shownEnd && labelPose && (
        <ActionLabel
          at={{ x: labelPose.position.x, y: labelPose.position.y + (CARD.height * scale) / 2, z: labelPose.position.z }}
          over={{ width: CARD.width * scale, depth: 0.05 }}
          label={labels[shownEnd]}
          onPress={() => onReveal(shownEnd)}
          touch={{ ...NO_TOUCH, hovered: true }}
          onTouch={setLabelTouch}
          rise={CARD_STATE_SETTINGS.hoverLift * CARD.height * scale}
        />
      )}
    </>
  )
}

/** The height of the plane that takes the press of an end of a hand: on the table, where the box of the cards that stand is taken as the camera sees them (`frameBoxOfPoses` with the tilt), so that the area is where the cards are seen */
const AREA_Y = 0.02

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const surface = useMemo(() => surfaceOf(theme), [theme])
  return (
    <Table camera={camera} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded}>
      <CardLook states={TRIO_CARDS} gloss={0} body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
