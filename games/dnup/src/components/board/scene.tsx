"use client"

import type { Face, PlayerView, PublicSeat } from "@dnup/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  FELT_MAT,
  ActionLabel,
  Aura,
  type AuraLook,
  CLEAN_ZONE,
  boxShape,
  type CardState,
  CARD_BODY,
  useDragState,
  useDropZones,
  useHandDrag,
  type ZoneId,
  CARD_MOTION,
  CardLook,
  cardRise,
  effectiveState,
  HandAction,
  HELD_FAN_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Pile,
  type Pose,
  PlayerSeat,
  pointInFrame,
  centreOf,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Stack,
  Table,
  type TableBox,
  TABLE_ICONS,
  type Touch,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  plateScale,
  useUnplayable,
  type Cutout,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill, type Vocabulary } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  CARD,
  cardScaleOf,
  chairsOf,
  dealtFrom,
  discardPose,
  heldFrom,
  HAND_SETTINGS,
  HELD_SETTINGS,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  MIDDLE,
  pressBox,
  setPoses,
  turnedPose,
  worldPose,
} from "./layout"
import { type From, type FromSet, PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"
import { type ClientAction, handOrder, inactiveValue, NO_PICK, offerOf, type Pick, pressCard, pressPlay, pressSet, type Step, stepOf } from "./turn"

/** How far the pool of light of the table reaches, in world units: past the far seats of a table of five. Past it the table is the plain colour it fades into */
const POOL_RADIUS = 24

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** How lit the Play Area of the turn is: the viewer's own when the turn is theirs, brighter when the pointer is on it to play the cards picked there, and another player's, a little less. Bright, since the light is now a line and not a haze (the owner, 2026-12-02) */
const TURN_GLOW = { mine: 0.85, aimed: 1.15, theirs: 0.6 }

/** How the light round a Play Area looks: a crisp line on its rim, a faint flat fill inside and a tight glow round the line, no halo, no stars, no wave, no chase of light, corners softly rounded (the owner: luminous but clean, no big blur, 2026-12-02) */
const ZONE_LOOK: Partial<AuraLook> = CLEAN_ZONE

export type SceneProps = {
  view: PlayerView
  /** The faces and the back of the cards, the mat, the pictograms of the four actions and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** What the viewer sends: a set played, a card added, a set taken, the hand rotated, the next round dealt. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  busy: boolean
  /** What the viewer has picked in their hand and what the board offers for it (`turn.ts`), which the screen around the table holds too, since the ticker says what to do: the table draws the cards in the state that fits and `onPick` holds what is pressed */
  pick: Pick
  step: Step
  onPick: (pick: Pick) => void
  /** What the last move brought, from the log (`timelineOf`): where each card that came comes from and when, the cards that went to the discard pile, the hands that grew with cards of the table, the round it dealt. Empty for a table that was opened
   * or reloaded, which plays nothing */
  timeline: Omit<Timeline, "v" | "settle">
  /** The last move is still playing out: the cards it sent to the discard pile are still on their way */
  moving: boolean
  /** The cards of the opening deal come in from the middle: the start screen has gone, or the table opened with nothing played */
  deal: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The letter tokens of a player (the rounds they won at two players): a stack of discs at the right of the plate, in the `PLATE_TRAILING` the layout keeps for them. A player who has none has no stack: the discs are the count, and the list of the players says it in figures */
function Tokens({ id, count, color }: { id: string; count: number; color: string }) {
  return <Stack id={`tokens-${id}`} count={count} cap={8} model="disc" size={0.32} at={{ x: 0.42, z: 0 }} color={color} />
}

/** What the visitor does to a set and to the word over it, as one: the set lights as the word does, and the word as the set does */
const joined = (a: Touch = NO_TOUCH, b: Touch = NO_TOUCH): Touch => ({ hovered: a.hovered || b.hovered, focused: a.focused || b.focused, pressed: a.pressed || b.pressed })

/** Where a box of the frame of a seat lies on the table, for a light laid flat over it: its middle, turned as the seat is */
const frameOfBox = (line: Line, box: TableBox) => ({ ...pointInFrame(line.seat, centreOf(box)), yaw: line.seat.yaw })

function World({ view, catalog, onAction, busy, pick, step, onPick, timeline, moving, deal, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen: the
  // kit's Held hands and Hand folders, bound to this game's numbers
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { theme } = useSiteSettings()
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploads to its Sanity project, the display font for the names on the plates and the counts, else the kit's own
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words } = catalog
  const { nickname } = useGame()
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const placed = useMemo(() => lines(ids, meId, view.areas), [key, meId, view.areas])
  const chairs = chairsOf(ids.length, meId !== null)
  const cardScale = cardScaleOf(chairs)
  const [hovered, setHovered] = useState<number | null>(null)
  const phase = view.phase

  /** The number of cards a player holds now */
  const holds = (id: string) => view.players.find((player) => player.id === id)?.hand ?? 0
  /** Where a card that lay in a set lay, in the world, the way up it lay */
  const setPoseOf = (from: FromSet): Pose | undefined => {
    const line = placed.get(from.owner)
    const box = line?.areas[from.area]
    if (!line || !box) return undefined
    return turnedPose(worldPose(line.seat, setPoses(from.size, line.area, box)[from.index]!), from.turned)
  }
  /**
   * Where a card that came with the last move comes in from, in the world, and when it sets out: out of the hand of the player who played it (the left end of the hand they held, as the viewer sees it), from where it lay on the table, or from above the
   * pile, dealt. The viewer's own cards come out of the hand held on the screen, which the card remembers
   */
  const originOf = (from: From | undefined): Pose | undefined => {
    if (!from) return undefined
    let pose: Pose | undefined
    if (from.kind === "hand") {
      const line = placed.get(from.by)
      pose = line && from.by !== meId ? heldFrom(line.seat, holds(from.by) + from.played, chairs) : undefined
    } else pose = from.kind === "set" ? setPoseOf(from) : dealtFrom(chairs)
    return pose && { ...pose, delay: from.delay }
  }
  /** A card of the view as the table draws it: its face as the sheet draws it, the back it lies on, and where it comes in from when it came with the last move */
  const cardOf = (face: Face, extra: Partial<ZoneCard> = {}): ZoneCard => {
    const from = originOf(timeline.entrances.get(face.id))
    return { key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, ...(from ? { from } : {}), ...extra }
  }

  // The viewer's hand, in the order the board holds it in (by value), and the card under the pointer brought forward
  const hand = onStartScreen ? [] : handOrder(view.me?.hand ?? [])
  const raised = hand.findIndex((face) => face.id === hovered)
  const myTurn = step.kind === "turn" && !busy
  const shown = useUnplayable()
  /** How a card of the viewer's hand stands on their turn: picked, or one that can be picked (a set of its value can be played, or it can be added to a set), or dark when it can do neither; with no state between turns */
  const handState = (face: Face): CardState | undefined => {
    if (!myTurn) return undefined
    if (pick.includes(face.id)) return "selected"
    return shown(step.pickable.has(face.id) ? "interactive" : "disabled")
  }
  // The cards picked can also be dragged: a card that is picked up joins what is picked (or starts a pick of its value, as a press does), the others picked come with it in a tight row, and the group is let go on the viewer's Play Area of the turn to
  // play it there (A), or, one card alone, on a set in front of an opponent that takes it (B). Picking how many cards stays the click's; taking a set (C) has no card to drag, it is a press. The places they may go light up as for a press, fully under
  // the pointer
  const drag = useHandDrag()
  const dragState = useDragState()
  const myLine = meId ? placed.get(meId) : undefined
  const turnArea = step.kind === "turn" ? step.area : -1
  /** Where a card of the hand may be let go: what the step after it is picked up offers */
  const landingOf = (face: Face): ZoneId[] => {
    if (!myTurn) return []
    const next = stepOf(view, pick.includes(face.id) ? pick : pressCard(view, pick, face))
    if (next.kind !== "turn") return []
    return [...(next.playable ? [OWN_DROP] : []), ...next.adds.map((set) => setDrop(set.target, set.area))]
  }
  useDropZones(
    myTurn
      ? [
          ...(myLine && myLine.areas[turnArea] ? [{ id: OWN_DROP, shape: boxShape(pressBox(myLine.areas[turnArea]!), myLine.seat) }] : []),
          ...view.players.flatMap((player) => {
            const line = placed.get(player.id)
            if (!line || player.id === meId) return []
            return line.areas.map((box, area) => ({ id: setDrop(player.id, area), shape: boxShape(pressBox(box), line.seat) }))
          }),
        ]
      : [],
  )
  const dropped = (target: ZoneId) => {
    if (target === OWN_DROP) return send(pressPlay(step, pick))
    const [, owner, area] = String(target).split("|")
    const set = { target: owner!, area: Number(area) }
    if (offerOf(step, set) === "add") send(pressSet(step, pick, set))
  }
  /** The cards of the viewer's hand, in the frame of the screen: a card that came from the table (a set taken, a set sent back) or with a deal comes in from where it was, taken into the frame of the screen (`toFrame`) */
  const handCards = (toFrame: (pose: Pose) => Pose): ZoneCard[] =>
    hand.map((face, i) => {
      const state = handState(face)
      const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
      const came = timeline.entrances.get(face.id) ?? (timeline.dealAt === null ? undefined : ({ kind: "deal", delay: timeline.dealAt + i * PACE_SETTINGS.dealCard } as const))
      const from = originOf(came)
      const extra: Partial<ZoneCard> = { onHover, ...(from ? { from: { ...toFrame(from), delay: from.delay } } : {}) }
      if (!state) return { key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, ...extra }
      return {
        key: face.id,
        id: face.id,
        front: faces.face(face.type),
        back: faces.back,
        ...extra,
        state,
        onPress: () => onPick(pressCard(view, pick, face)),
        ariaLabel: fill(words.card, { value: `${face.value}/${inactiveValue(face)}` }),
        ...(state === "disabled"
          ? {}
          : drag({
              key: face.id,
              local: toFrame,
              scale: cardScale,
              yaw: face.turned ? Math.PI : 0,
              width: CARD.width,
              group: { hand: hand.map((card) => card.id), picked: pick },
              dropOn: landingOf(face),
              onDragStart: () => {
                if (!pick.includes(face.id)) onPick(pressCard(view, pick, face))
              },
              onDrop: dropped,
            })),
      }
    })
  // the cards of the hands come in from above the pile once the table is dealing; none lies on the table while the start screen is up, so that the opening deal is seen
  const opening = deal && !onStartScreen ? dealtFrom(chairs) : undefined
  /** Where the backs that join the hand of another player come in from, and when: from the set they lay in (a set taken, a set sent back), dealt round the table from above the pile in the order of the seats, or dealt at the opening */
  const backsOf = (id: string, rank: number): { enter: Pose; stagger: number } | undefined => {
    const from = timeline.backs.get(id)
    const pose = from ? originOf(from) : undefined
    if (pose) return { enter: pose, stagger: 0.06 }
    if (timeline.dealAt !== null) return { enter: { ...dealtFrom(chairs), delay: timeline.dealAt + rank * PACE_SETTINGS.dealSeat }, stagger: PACE_SETTINGS.dealCard }
    return opening ? { enter: opening, stagger: PACE_SETTINGS.dealCard } : undefined
  }
  // The cards the last move sent to the discard pile fly to it from where they lay, face down, while the move plays out; they lie on the pile, which writes no count
  const falling = moving ? timeline.discards : []
  const piled = view.discard - falling.length
  /** A move sent, once: a press while the last one is on its way is not one */
  const send = (action: ClientAction | null) => {
    if (action && !busy) onAction(action)
  }

  return (
    <>
      {/* The discard pile, face down: only its size is known, which the pile writes under itself (p. 1) */}
      <Pile frame={{ x: MIDDLE.pile.x, z: MIDDLE.pile.z }} count={piled} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={MIDDLE.pile.limit} label={false} />
      {falling.length > 0 && (
        <Zone
          layout={falling.map((_, i) => discardPose(chairs, Math.min(piled, MIDDLE.pile.limit) + i))}
          size={CARD_SIZE}
          cards={falling.map(({ face, from }) => {
            const pose = setPoseOf(from)
            return { key: `gone-${face.id}`, id: face.id, front: faces.face(face.type), back: faces.back, ...(pose ? { from: { ...pose, delay: from.delay } } : {}) }
          })}
        />
      )}

      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the cards, in the frame of the seat, turned as the name reads: the avatar and the name, and the letter tokens beside the name */}
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.cards}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
              trailing={player.won > 0 ? <Tokens id={player.id} count={player.won} color={theme.accent} /> : undefined}
            />
            <Areas
              player={player}
              line={line}
              view={view}
              cardOf={cardOf}
              accent={theme.accent}
              bright={theme.foreground}
              turnMine={meId !== null && phase.kind === "turn" && phase.player === meId}
              step={myTurn ? step : NO_STEP}
              words={words}
              targetName={nickname(player.id)}
              onPress={(area) => send(pressSet(step, pick, { target: player.id, area }))}
              over={dragState.dragging ? dragState.over : null}
              onPlay={viewer && myTurn && step.kind === "turn" && step.playable ? () => send(pressPlay(step, pick)) : undefined}
            />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it, which says how many cards they hold and nothing more. The viewer's own is held on the screen */}
            {!viewer && (
              <HeldHand
                count={onStartScreen ? 0 : player.hand}
                frame={line.seat}
                layout={(n) => heldLayout(n, line.seat, chairs)}
                size={CARD_SIZE}
                back={faces.back}
                shadow={heldShadowOf(chairs)}
                {...backsOf(player.id, ids.indexOf(player.id))}
              />
            )}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen, face up, each card with its active value at the top (a card held the other way up is turned half a turn) */}
      {view.me && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone
                layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised).map((pose, i) => turnedPose(pose, hand[i]!.turned))}
                size={CARD_SIZE}
                {...(opening ? { enter: screen.local(opening), stagger: PACE_SETTINGS.dealCard } : {})}
                cards={handCards(screen.local)}
              />
              {/* The one action with no object on the table, just right of the hand on the viewer's turn, held with it and not on the table: D rotates the whole hand (p. 1). A plays the cards picked by pressing the viewer's own Play Area */}
              {step.kind === "turn" && <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} tone="neutral" icon={TABLE_ICONS.rotate} label={words.rotate} disabled={!myTurn} onPress={() => send({ type: "rotate" })} />}
            </>
          )}
        </ScreenHand>
      )}
    </>
  )
}

/** The zones a card dragged from the hand is let go on: the viewer's Play Area of the turn, and each Play Area in front of an opponent */
const OWN_DROP = "own"
const setDrop = (owner: string, area: number) => `set|${owner}|${area}`

/** Nothing to offer: the step of a viewer whose turn it is not, or whose move is on its way */
const NO_STEP: Step = { kind: "none" }

type AreasProps = {
  player: PublicSeat
  line: Line
  view: PlayerView
  cardOf: (face: Face, extra?: Partial<ZoneCard>) => ZoneCard
  accent: string
  bright: string
  turnMine: boolean
  step: Step
  words: Vocabulary
  targetName: string
  onPress: (area: number) => void
  /** The cards the viewer picked make a set the table takes: their own Play Area of the turn is pressed to play it there (A), with "Play" over it. Only for the viewer's line */
  onPlay?: () => void
  /** The zone a card dragged from the viewer's hand is over: the area it would be let go on is lit as under the pointer */
  over?: ZoneId | null
}

/**
 * The Play Areas of a player, in the frame of their seat: the set in front of them in each (one at three to five players, two at two), face up, each card the way up it was held (p. 1), and the area of the turn lit. On the viewer's turn a set in front of an
 * opponent is pressed (an invisible area over it, `Hotspot`): the card picked is added to it when it takes it (B), else the set is taken (C), and the word over it says which; its cards light as the pointer comes onto the set or onto the word. Once the cards the viewer picked make a set the table takes, their own Play Area of the
 * turn is pressed to play it there (A): the same invisible area, with no word, and the area a little brighter under the pointer. There is no other Play button
 */
function Areas({ player, line, view, cardOf, accent, bright, turnMine, step, words, targetName, onPress, onPlay, over = null }: AreasProps) {
  const phase = view.phase
  const [touches, setTouches] = useState<Record<number, Touch>>({})
  const [labels, setLabels] = useState<Record<number, Touch>>({})
  return (
    <>
      {line.areas.map((box, area) => {
        const set = player.sets[area] ?? []
        const ofTurn = phase.kind === "turn" && phase.player === player.id && phase.area === area
        const offer = set.length > 0 ? offerOf(step, { target: player.id, area }) : "none"
        const aimed = over !== null && (over === setDrop(player.id, area) || (over === OWN_DROP && onPlay !== undefined && ofTurn))
        const touch = joined(touches[area], aimed ? { ...NO_TOUCH, hovered: true } : labels[area])
        const state: CardState | undefined = offer === "none" ? undefined : effectiveState("interactive", touch)
        const middle = pointInFrame(line.seat, centreOf(box))
        const play = onPlay && ofTurn ? onPlay : undefined
        const glow = ofTurn ? (turnMine ? (play && (touch.hovered || touch.focused) ? TURN_GLOW.aimed : TURN_GLOW.mine) : TURN_GLOW.theirs) : 0
        const depth = CARD.height * line.area.scale
        return (
          <group key={area}>
            {/* The Play Area of the turn: where the set played now goes, at two players the area the turn is for (p. 2) */}
            <Aura frame={frameOfBox(line, box)} size={{ width: box.maxX - box.minX, depth }} strength={glow} color={accent} bright={bright} look={ZONE_LOOK} />
            <Zone frame={line.seat} layout={setPoses(set.length, line.area, box).map((pose, i) => turnedPose(pose, set[i]!.turned))} size={CARD_SIZE} cards={set.map((face) => cardOf(face, state ? { state } : {}))} />
            {offer !== "none" && (
              <>
                <Hotspot
                  {...hotspotOf({ frame: line.seat, box: pressBox(box) })}
                  ariaLabel={fill(offer === "add" ? words.addTo : words.takeFrom, { target: targetName })}
                  onPress={() => onPress(area)}
                  onTouch={(now) => setTouches((all) => ({ ...all, [area]: now }))}
                />
                <ActionLabel
                  at={{ x: middle.x, y: 0.05, z: middle.z }}
                  over={{ width: box.maxX - box.minX, depth, yaw: line.seat.yaw }}
                  label={offer === "add" ? words.add : words.take}
                  onPress={() => onPress(area)}
                  touch={touches[area] ?? NO_TOUCH}
                  onTouch={(now) => setLabels((all) => ({ ...all, [area]: now }))}
                  rise={cardRise(CARD_SIZE, line.area.scale)}
                />
              </>
            )}
            {/* The viewer's own Play Area of the turn, once the cards picked make a set the table takes: pressed to play it there (A), a little brighter under the pointer, with no word written in it */}
            {play && <Hotspot {...hotspotOf({ frame: line.seat, box: pressBox(box) })} ariaLabel={words.play} onPress={play} onTouch={(now) => setTouches((all) => ({ ...all, [area]: now }))} />}
          </group>
        )
      })}
    </>
  )
}

/** The table whose plates give the size of the plates of every table: five players, the fullest table of the game */
const PLATES_AS_AT = 5

/** What the light of an ambience passes through (the light `cutout`): the numbers of the back of the cards */
const CUTOUT: Omit<Cutout, "url"> = { ink: "light", levels: [50, 120], open: "ink", layout: { kind: "row", across: 2, tall: 0.86, gap: 0.05 } }

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel
  // edits this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of five, the fullest: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  // The table is the settings' black of the box at its edge, flat and endless, with the pool of light the cards lie on, `surface` in the middle falling away to `surfaceDark`; the mat lies on it
  const surface = useMemo(() => ({ color: theme.surfaceDark, ...FELT_MAT, light: { center: theme.surface, radius: POOL_RADIUS } }), [theme.surfaceDark, theme.surface])
  // A press on the empty table puts back what was picked in the hand, as pressing the cards again does
  const letGo = props.pick.length > 0 && !props.busy ? () => props.onPick(NO_PICK) : undefined
  const cutout = useMemo(() => ({ ...CUTOUT, url: props.catalog.backUrl }), [props.catalog.backUrl])
  return (
    <Table cutout={cutout} round={props.view.round} camera={camera} plates={plates} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
