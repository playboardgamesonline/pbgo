"use client"

import { CARDS, COLORS, type Face, type PlayerView, type PublicSeat } from "@odin/engine"
import {
  gameCloth,
  TABLE_VIGNETTE,
  type CardState,
  effectiveState,
  HandAction,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  inFrame,
  leftEndIsFirst,
  LightPool,
  NO_TOUCH,
  onTable,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  DRAG_SETTINGS,
  rectShape,
  useDragState,
  useDropZones,
  useTableHold,
  TABLE_ICONS,
  Pile,
  PlayerSeat,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  type Pose,
  type Touch,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  useUnplayable,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useRef, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { CARD, cardScaleOf, plateSettingsOf, chairsOf, dealtFrom, HAND_MAX, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, matPlace, MIDDLE, middlePoses, pilePlaces, rowGap, type SeatSpot } from "./layout"
import { type Arrival, type Departure, PACE_FIELDS, PACE_SETTINGS } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"
import { cardName, type Choice, type ClientAction, handState, NO_CHOICE, type Press, pressHand, pressMiddle, type Step } from "./turn"

/**
 * The table, the owner's (2026-12-13, the mockup he kept): the sky blue of its box, a little deeper and calmer (#43a6b9: the sky of the box front, #7cd2e3, at 72 % of its lightness and saturation; the owner, 2026-12-15: "la couleur de la boîte", then "pas aussi clair et pétillant"), flat, with targets laid tone on tone in a quincunx, the felt and the wear of every game's table (`gameCloth`) and the screen vignette
 */
const ODIN_SURFACE = gameCloth("#43a6b9", { kind: "rings", line: "#5fb8c9", across: 10, width: 5, opacity: 0.13 }, "felt")

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

export type SceneProps = {
  view: PlayerView
  /** The faces and the back of the cards, the mat, the names of the colours and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a play (the cards and the card taken back), a pass, the deal of the next hand. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  busy: boolean
  /** What the viewer has picked and what the board offers for it (`turn.ts`), which the screen around the table holds too, since the ticker says what to do for it: the table draws the cards in the state that fits and the screen's `onChoice` holds what is pressed */
  choice: Choice
  step: Step
  onChoice: (choice: Choice) => void
  /** Where each card that came into the middle with the last move comes from, and when, from the log (`timelineOf`) */
  entrances: ReadonlyMap<number, Arrival>
  /** The cards that left the middle with the last move, while it plays out: to the discard, to the hand of the player who took one back, or back to be dealt again */
  departures: readonly Departure[]
  /** The last move dealt a hand, and this board watched it come: the cards of the hands come in from where they are dealt (the opening deal, drawn when the start screen goes, and every hand dealt after it), but not those of a table that was just opened in the middle of a hand, which are where they lie */
  dealing: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`), and so do the cards of the opening deal */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The viewer's hand as they hold it: by colour, in the order of the colours, and the highest number first in a colour, as a set of one colour reads. The engine keeps a hand in the order it was dealt; the board sorts it as it likes */
export function sortedHand(hand: readonly Face[]): Face[] {
  return [...hand].sort((a, b) => {
    const [x, y] = [CARDS[a.type], CARDS[b.type]]
    return COLORS.indexOf(x.color) - COLORS.indexOf(y.color) || y.number - x.number
  })
}

/** The hand before was just counted: the break between two deals runs, or the next hand was dealt and nobody has played from it yet */
const freshHand = (view: PlayerView) => view.phase.kind === "between" || (view.phase.kind === "lead" && view.scores.length > 0 && view.discard === 0 && view.players.every((player) => player.cards === HAND_MAX))

/** The word under a player's name, after their points: who passed since the set in the middle was placed, and until the first card of a new hand is led, who emptied the hand before or the points it gave the others. A player who is none of them has none */
function statusOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  if (freshHand(view)) {
    const seat = view.players.findIndex((other) => other.id === player.id)
    const points = view.scores.at(-1)?.[seat]
    // the plate writes the points of the hand itself, before the total (`handPointsOf`); the word says who emptied their hand
    return points === 0 ? words.dealEnded : undefined
  }
  return player.passed && view.phase.kind === "follow" ? words.passed : undefined
}

/** What the hand that just ended gave a player, for their plate, while the new hand has not begun */
function handPointsOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"]): { roundPoints?: number; roundPointsText?: string } {
  if (!freshHand(view)) return {}
  const points = view.scores.at(-1)?.[view.players.findIndex((other) => other.id === player.id)]
  return points === undefined || points === 0 ? {} : { roundPoints: points, roundPointsText: fill(words.dealPoints, { points }) }
}

/** The zone the cards picked are dragged to: the middle of the table */
const MIDDLE_DROP = "middle"
/** The zone of a card of the set in the middle, the one taken back when the cards are let go on it */
const takeDrop = (id: number) => `take:${id}`

function World({ view, catalog, pointsText, onAction, busy, choice, step, onChoice, entrances, departures, dealing, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen: the kit's Held hands and Hand folders
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, else the kit's own. The display font (the titles of the rulebook) writes the names and the counts
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words } = catalog
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  // The line of every player, along the axis of their seat: the plate and the hand, in the frame of the seat
  const placed = lines(ids, meId)
  // the chairs of the table, and the size every card of its surface has
  const chairs = chairsOf(view.players.length, view.me !== null)
  const cardScale = cardScaleOf(chairs)
  const plates = plateSettingsOf(chairs)
  // the cards of the hands come in from above the middle of the mat when a hand is dealt. None lies on the table while the start screen is up before the opening deal, so that the deal is seen; a table reloaded in a game under way is drawn as it is behind
  // the screen, and nothing comes in when it goes
  const dealt = dealtFrom(chairs)
  const beforeDeal = dealing && onStartScreen
  const entering = dealing && !onStartScreen ? dealt : undefined
  /** The right end of a player's hand of `count` cards, as the viewer sees it, on the table: where a card taken back comes into it */
  const heldRight = (seat: SeatSpot, count: number): Pose => {
    const layout = (n: number) => heldLayout(n, seat, chairs)
    const slots = layout(Math.max(1, count))
    return inFrame(seat, slots[leftEndIsFirst(seat, layout) ? slots.length - 1 : 0]!)
  }

  /** Where a card that came into the middle with the last move comes from: the left end of the hand of the player who played it, which still held it (the viewer's own come out of the hand held on the screen, which the card remembers) */
  const originOf = (face: Face): Pose | undefined => {
    const arrival = entrances.get(face.id)
    if (!arrival || arrival.by === meId) return undefined
    const line = placed.get(arrival.by)
    const held = view.players.find((player) => player.id === arrival.by)?.cards ?? 0
    return line ? { ...heldFrom(line.seat, held + 1, chairs), delay: arrival.delay } : undefined
  }
  /** A card of the view as the table draws it: its face and the back it lies on, and where it comes from when it came with the last move */
  const cardOf = (face: Face, extra: Partial<ZoneCard> = {}): ZoneCard => {
    const origin = originOf(face)
    return { key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, ...(origin ? { from: origin } : {}), ...extra }
  }
  /** What the viewer pressed: a card picked or put back, or a move sent. A move waits for the answer to the last one */
  const apply = (press: Press | null) => {
    if (!press || busy) return
    if (press.kind === "choose") onChoice(press.choice)
    else onAction(press.action)
  }
  const named = (face: Face) => cardName(face, words, catalog.colors)

  // The card under the pointer is brought forward in the hand, over its neighbours
  const [hovered, setHovered] = useState<number | null>(null)
  const hand = beforeDeal ? [] : sortedHand(view.me?.hand ?? [])
  const raised = hand.findIndex((face) => face.id === hovered)
  // The cards picked are dragged together. Any card that can be picked is taken by the pointer (it joins the cards picked), the others picked come with it in a tight row under the pointer, and the middle of the
  // table is where they are let go to play them, as a press on it does. Picking stays the click's
  const hold = useTableHold()
  const shown = useUnplayable()
  const carry = useRef<{ lead: number | null; at: { x: number; z: number } | null }>({ lead: null, at: null })
  /** The cards carried, in the order of the hand: the ones picked and the one the pointer holds. Read while a frame is drawn */
  const groupOf = () => hand.filter((face) => choice.cards.includes(face.id) || face.id === carry.current.lead).map((face) => face.id)
  const dragged = () => {
    carry.current = { lead: null, at: null }
  }
  const carriedGap = CARD.width * cardScale * MIDDLE.row.closest
  /** A card of the viewer's hand: on their turn it can be picked, is picked, or is dark when no play holds it (`handState`); a press picks it or puts it back */
  const handCard = (face: Face, screen: ScreenHandView): ZoneCard => {
    const state = shown(handState(view, choice, face, busy))
    const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
    if (state === "base" || state === "disabled") return cardOf(face, { state, onHover })
    return cardOf(face, {
      state,
      onHover,
      onPress: () => apply(pressHand(view, choice, face)),
      ariaLabel: fill(words.pickCard, { card: named(face) }),
      draggable: true,
      dropOn: [MIDDLE_DROP, ...middle.map((card) => takeDrop(card.id))],
      onDragStart: () => {
        carry.current = { lead: face.id, at: null }
        if (!choice.cards.includes(face.id)) apply(pressHand(view, choice, face))
      },
      heldPose: (x, z, out, home) => {
        const lead = carry.current.lead
        if (lead === face.id) carry.current.at = { x, z }
        const order = groupOf()
        const [i, l] = [order.indexOf(face.id), lead === null ? -1 : order.indexOf(lead)]
        const offset = i < 0 || l < 0 ? {} : { x: (i - l) * carriedGap, y: 0.012 * i }
        return hold(face.id, { local: screen.local, lift: DRAG_SETTINGS.lift, scale: cardScale * DRAG_SETTINGS.grow, offset })(x, z, out, home)
      },
      carried: () => {
        const { lead, at } = carry.current
        return lead !== null && lead !== face.id && groupOf().includes(face.id) ? at : null
      },
      onDrop: ({ target }) => {
        dragged()
        // On a set of several cards, the card of it they are let go on is the one taken back, as a press on it is; elsewhere on the middle they are played
        const taken = middle.find((card) => target === takeDrop(card.id))
        if (taken) apply(pressMiddle(step, taken))
        else if (target === MIDDLE_DROP && !(step.kind === "follow" && step.take === "choose")) apply(pressMiddle(step))
      },
      onDragCancel: dragged,
    })
  }

  // The middle is pressed once the cards picked make a play: on a lead the empty middle (a pool of light where the set will lie), on a set the card taken back when it has several, else the set itself; an invisible area over the mat (`Hotspot`) says how
  // the middle is touched, and lights the pool or the cards of the set
  const [touch, setTouch] = useState<Touch>(NO_TOUCH)
  const play = !busy && (step.kind === "lead" || step.kind === "follow") ? step.play : null
  const choosing = !!play && step.kind === "follow" && step.take === "choose"
  const pressingMiddle = !!play && !choosing
  // The middle is where the cards picked are let go of too: lit under the pointer while they are dragged over it
  // On a set of several cards each card of it is a zone too, the one taken back
  const middleCards = view.middle?.cards ?? []
  const middleSlots = middlePoses(middleCards.length, chairs)
  const takeZones = step.kind === "follow" && step.take === "choose" ? middleCards.map((card, i) => ({ id: takeDrop(card.id), shape: rectShape(middleSlots[i]!.position.x, middleSlots[i]!.position.z, CARD.width * cardScale, CARD.height * cardScale) })) : []
  useDropZones(meId ? [...(takeZones.length > 0 ? takeZones : [{ id: MIDDLE_DROP, shape: rectShape(0, MIDDLE.mat.z, matPlace().width, matPlace().depth) }])] : [])
  const { over, dragging: carrying } = useDragState()
  const lit: CardState = effectiveState("interactive", over === MIDDLE_DROP ? { ...touch, hovered: true } : touch)
  const middle = view.middle?.cards ?? []
  /** A card of the set in the middle: the card taken back when the play is ready and the set has several, lit with the area over the mat when the set is pressed whole */
  const middleCard = (face: Face): ZoneCard => {
    if (choosing && carrying && over === takeDrop(face.id)) return cardOf(face, { state: "hover", onPress: () => apply(pressMiddle(step, face)), ariaLabel: fill(words.takeBack, { card: named(face) }) })
    if (choosing) return cardOf(face, { state: "interactive", onPress: () => apply(pressMiddle(step, face)), ariaLabel: fill(words.takeBack, { card: named(face) }) })
    return pressingMiddle ? cardOf(face, { state: lit }) : cardOf(face)
  }
  // The pool of light of a lead: where the set will lie, as wide as the cards picked will be
  const leading = !!play && step.kind === "lead" && middle.length === 0
  const poolWidth = play ? CARD.width * cardScale + (play.cards.length - 1) * rowGap(play.cards.length, chairs) : 0

  const piles = pilePlaces(chairs)
  // The cards that left the middle with the last move, while it plays out: each flies from where it lay to where it goes, and goes when the move is over. The one an opponent took back flies to the right end of their hand, which waits for it; one that is in the
  // viewer's hand now (taken back, or dealt to them again) flies there by itself, the hand on the screen remembering it
  const holding = new Set(hand.map((face) => face.id))
  const leaving = departures.filter((departure) => departure.to !== meId && !holding.has(departure.face.id))
  const coming = (id: string) => leaving.filter((departure) => departure.to === id).length
  const leavingPoses = leaving.map(({ to }) => {
    if (to === "discard") return onTable(piles.discard.x, piles.discard.z, { face: "down", y: 0.2, scale: cardScale })
    if (to === "deal") return dealt
    const line = placed.get(to)
    return line ? heldRight(line.seat, view.players.find((player) => player.id === to)?.cards ?? 1) : dealt
  })
  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the hand, in the frame of the seat, turned as the name reads: the avatar and the name, the points and whether the player passed */}
            <PlayerSeat id={player.id} frame={line.seat} above={line.hand} settings={plates} line={pointsText(player.total)} status={statusOf(player, view, words)} {...handPointsOf(player, view, words)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it; how many cards it holds is all anybody sees of it. The viewer's own is held on the screen */}
            {!viewer && <HeldHand count={beforeDeal ? 0 : player.cards - coming(player.id)} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={faces.back} {...(entering ? { enter: entering, stagger: 0.05 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen: nine cards when a hand is dealt, sorted by colour */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map((face) => handCard(face, screen))} />
              {/* Pass, just right of the hand, on the viewer's turn on a set (they may pass whether or not they could play): the one action with no object, held with the hand and not on the table. Nobody deals: the next hand is dealt with the move that ends one */}
              {step.kind === "follow" && <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} tone="neutral" icon={TABLE_ICONS.pass} label={words.pass} disabled={busy} onPress={() => onAction({ type: "pass" })} />}
            </>
          )}
        </ScreenHand>
      )}

      {/* The set in the middle, face up, in a row, the highest number first as its value reads. No number is written under it (the owner asked for none): the cards and the ticker say it */}
      <Zone layout={middlePoses(middle.length, chairs)} size={CARD_SIZE} cards={middle.map(middleCard)} />

      {/* The cards that leave the middle with the last move, while it plays out: the set beaten to the discard, the card taken back to the hand of the opponent who took it, the set left on the table back to be dealt again */}
      <Zone layout={leavingPoses} size={CARD_SIZE} cards={leaving.map(({ face }) => ({ key: `leaving-${face.id}`, id: face.id, front: faces.face(face.type), back: faces.back }))} />

      {/* The cards set aside at the deal, face down on the left of the mat, and the discard on its right, face down too, with no count under them: nobody plays from either and how many they hold changes no choice (the owner, 2026-12-14) */}
      <Pile frame={piles.aside} count={beforeDeal ? 0 : view.aside} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={12} label={false} {...(entering ? { enter: entering } : {})} />
      <Pile frame={piles.discard} count={view.discard} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={12} label={false} />

      {/* Where the set will lie on a lead, lit while the cards picked can be led, and the area over the mat that a press plays them in: on a lead, and on a set whose one card is taken back, or when the play empties the hand */}
      {leading && <LightPool size={{ width: poolWidth, height: CARD.height * cardScale }} state={lit} position={[0, 0.025, MIDDLE.mat.z]} />}
      {pressingMiddle && (
        <Hotspot at={{ x: 0, z: MIDDLE.mat.z, yaw: 0 }} width={matPlace().width} depth={matPlace().depth} ariaLabel={words.playHere} onPress={() => apply(pressMiddle(step))} onTouch={setTouch} />
      )}

    </>
  )
}

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A press on the empty table puts back the cards picked
  const letGo = props.choice.cards.length > 0 && !props.busy ? () => props.onChoice(NO_CHOICE) : undefined
  // A card that leaves the table for good (the middle when a new hand is dealt) goes to the discard, face down, as the cards beaten do
  const chairs = chairsOf(players, seated)
  const sweepTo = useMemo(() => {
    const { discard } = pilePlaces(chairs)
    return onTable(discard.x, discard.z, { face: "down", y: 0.2, scale: cardScaleOf(chairs) })
  }, [chairs])
  return (
    <Table round={props.view.deal} camera={camera} photo={PHOTO} surface={ODIN_SURFACE} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo} sweepTo={sweepTo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
