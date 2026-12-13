"use client"

import { COLORS, type Face, type MemberView, type PlayerView, suitOf, valueOf } from "@the-crew-the-quest-for-planet-nine/engine"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { closeZoom, closeZoomUnless, toggleZoom } from "@pbgo/core/lib/lens"
import {
  CARD_BODY,
  CARD_MOTION,
  type CardState,
  CardLook,
  effectiveState,
  HandAction,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  joinBoxes,
  NO_TOUCH,
  Piece,
  plateScale,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Seat,
  TABLE_ICONS,
  Table,
  type Touch,
  useLettering,
  useSequence,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  chairIds,
  chairOfMember,
  dealtFrom,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  JARVIS_COLUMNS,
  jarvisPose,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lineArea,
  lines,
  middleTaskPose,
  nextTrickPose,
  middleTaskScaleOf,
  ownTaskPose,
  plateSettingsOf,
  radioPose,
  radioTokenSpot,
  ownTaskScaleOf,
  taskTokenSpot,
  trickPose,
  tricksPoses,
} from "./layout"
import { cardName, taskName } from "./names"
import { type Gather, PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, type Faces, matOf, TASK_SIZE, useFaces } from "./textures"
import {
  buttonsOf,
  handState,
  jarvisState,
  memberState,
  type Names,
  type Picked,
  type Press,
  pressHand,
  pressJarvis,
  pressMember,
  pressRadioCard,
  pressTask,
  radioCardState,
  type Step,
  taskState,
} from "./turn"

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

export type SceneProps = {
  view: PlayerView
  /** The faces and the backs of the cards, the pictures of the tokens, the colors and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
  /** What the viewer may do now and what they have picked (`turn.ts`): the board lights and presses from them, and holds no rule */
  step: Step
  picked: Picked
  /** A move is on its way, or the last one is still playing out: nothing can be pressed */
  busy: boolean
  /** The names of the members, the cards and the colors, for what a screen reader says */
  names: Names
  /** A press: what is picked changes, or a move is sent */
  onPress: (press: Press | null) => void
  /** When each thing of the last move happens (`timelineOf`), whether this board watched that move come (`playing`: a table opened or reloaded plays nothing), and whether it is still playing out (`moving`) */
  timeline: Timeline
  playing: boolean
  moving: boolean
}

const NO_ENTRANCES: Timeline["entrances"] = new Map()
const NO_TURNED: Timeline["turned"] = new Map()

/** The order of the suits in the viewer's hand: the colors in the rulebook's order (pink, blue, green, yellow, p. 3), then the rockets */
const SUIT_ORDER: readonly string[] = [...COLORS, "rocket"]

/** The viewer's hand as they hold it: color by color in the order of the rulebook, each by its value, then the rockets. The engine keeps a hand in the order it was dealt; the board sorts it as it likes */
export function sortedHand(hand: readonly Face[]): Face[] {
  const rank = (face: Face) => SUIT_ORDER.indexOf(suitOf(face.type)) * 100 + valueOf(face.type)
  return [...hand].sort((a, b) => rank(a) - rank(b) || a.id - b.id)
}

/** The word under a member's name: "Commander" for the commander of the attempt (the plate says it, the commander token is not drawn) */
function statusOf(member: MemberView, view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  return member.member === view.commander ? words.commander : undefined
}

/** JARVIS is the member of the turn: its card to play, its task to take, its answer to give, all of them the commander's to make for it (p. 20) */
function jarvisActive(view: PlayerView, member: number): boolean {
  const { phase } = view
  return (phase.kind === "play" || phase.kind === "take" || phase.kind === "answer") && phase.member === member
}

function World({ view, catalog, step, picked, busy, names, onPress, timeline: told, playing, moving, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of the pace of a move. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the
  // screen
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const lettering = useLettering()
  const { theme } = useSiteSettings()
  const seatTheme = useSeatTheme()
  const faces = useFaces(catalog, { light: theme.foreground, dark: theme.background })
  const { words, colors } = catalog
  const meId = view.me?.playerId ?? null
  // The line of every chair, along the axis of its seat: the plate, the task cards, the radio card and the tricks, and the hand, in the frame of the seat; at two players JARVIS has a chair of its own
  const chairs = chairIds(view)
  const placed = lines(chairs, meId)
  const count = chairs.length + (meId ? 0 : 1)
  const plates = plateSettingsOf(count)
  const named = (face: Face) => cardName(face, words, colors)
  const own = ownOf(view.attempt)
  const lineOfMember = (member: number) => placed.get(chairOfMember(view.members[member]?.playerId ?? null))

  // What the last move did, while it is one this board watched come: a table that was opened or reloaded is drawn as it is
  const timeline = playing ? told : null
  const entrances = timeline?.entrances ?? NO_ENTRANCES
  const turnedUp = timeline?.turned ?? NO_TURNED
  // the cards of the hands come in from above the middle when an attempt is dealt. None lies in a hand while the start screen is up before the opening deal, so that the deal is seen
  const dealing = !!timeline?.dealt
  const beforeDeal = dealing && !!onStartScreen
  const entering = dealing && !onStartScreen ? dealtFrom(count) : undefined

  /**
   * Where a card that came onto the table with the last move comes from: the left end of the held fan of the player who played or communicated it, as many cards as they held then. The viewer's own cards come out of the hand held on the screen, and a card that
   * lay on the table (communicated before, or one of JARVIS's) flies from there: the table remembers both by their name
   */
  const originOf = (id: number): Pose | undefined => {
    const arrival = entrances.get(id)
    if (!arrival || arrival.from === "table") return undefined
    const member = view.members[arrival.member]
    if (!member?.playerId || member.playerId === meId) return undefined
    const line = lineOfMember(arrival.member)
    return line ? { ...heldFrom(line.seat, member.cards + 1, count), delay: arrival.delay } : undefined
  }

  // a card zoomed to be read is laid back when the board goes
  useEffect(() => () => closeZoom(), [])
  /** A face-up card that does nothing when pressed is zoomed by a click, to be read (`Lens` of the screen), and laid back by another */
  const zoom = (id: number | string, texture: Texture) => toggleZoom({ id, face: texture.image as HTMLCanvasElement })

  /** A card of the trick as the table draws it, at the slot of the chair that played it, and where it comes from when it came with the last move; a click zooms it */
  const trickCard = (play: PlayerView["trick"][number], order: number, extra: Partial<ZoneCard> = {}): { card: ZoneCard; pose: Pose } => {
    const line = lineOfMember(play.member)!
    const front = faces.face(play.card.type)
    const origin = originOf(play.card.id)
    return {
      pose: trickPose(line.seat, count, order, play.card.id),
      card: { key: own(play.card.id), id: own(play.card.id), front, back: faces.back, ...(origin ? { from: origin } : {}), onPress: () => zoom(own(play.card.id), front), ariaLabel: named(play.card), ...extra },
    }
  }
  // The trick going on, each card toward the seat that played it; while none is played yet, the last trick won lies there, its winning card lifted and lit (open point "which won trick")
  const lying = view.trick.length === 0 ? view.lastTrick : null
  const trick = lying
    ? lying.plays.map((play, i) => trickCard(play, i, play.member === lying.winner ? { state: "selected" } : {}))
    : view.trick.map((play, i) => trickCard(play, i))

  // The tricks gathered with the last move: each card lies at its slot until its trick sets out, then flies, face down, to the tricks of the winner (`useSequence`, the kit's clock of a state that changes on a clock)
  const gathers = timeline && moving ? timeline.gathers : []
  const sequence = useSequence({
    active: gathers.length > 0,
    start: { set: 0 },
    final: { set: gathers.length },
    steps: gathers.map((gather, i) => [gather.at * 1000, { set: i + 1 }] as const),
    key: timeline?.v ?? 0,
  })
  const setOut = sequence.state?.set ?? gathers.length
  /** How many tricks still lie in the middle or fly to a member: their row waits for them */
  const pendingTricks = (member: number) => (lying && lying.winner === member ? 1 : 0) + gathers.filter((gather) => gather.winner === member).length
  const gatheredCards = gathers.flatMap((gather: Gather, g) => {
    const goes = g < setOut
    const winnerLine = lineOfMember(gather.winner)
    return gather.plays.map((play, order) => {
      const at = trickPose(lineOfMember(play.member)!.seat, count, order, play.card.id)
      // it lands at the end of the winner's row, after the tricks they show and those gathered to them before it in this move
      const before = gathers.slice(0, g).filter((other) => other.winner === gather.winner).length
      const tricks = view.members[gather.winner]?.tricks ?? 0
      const target = goes && winnerLine ? nextTrickPose(winnerLine, count, tricks - pendingTricks(gather.winner) + before) : at
      return { pose: target, card: { key: `gathered-${own(play.card.id)}`, id: own(play.card.id), front: faces.face(play.card.type), back: faces.back } satisfies ZoneCard }
    })
  })
  // The last trick of the attempt before, which lay in the middle when this one was dealt, goes back with the rest
  const ofAttemptBefore = ownOf(view.attempt - 1)
  const cleared = dealing && moving && !onStartScreen ? (timeline?.cleared ?? []) : []

  // The task cards that nobody holds yet lie in the middle, in rows of five, in the order they were laid
  const middle = view.tasks.map((task, at) => ({ task, at })).filter(({ task }) => task.owner === null)
  const hand = beforeDeal ? [] : sortedHand((view.me?.hand ?? []).filter((face) => face.id !== view.members[view.me?.member ?? -1]?.radio?.card?.id))
  // The card under the pointer stands a little out of the hand (`screenHandLayout`'s raised card)
  const [hovered, setHovered] = useState<number | null>(null)
  const raised = hand.findIndex((face) => face.id === hovered)

  /** What a screen reader says of a card of the hand that can be pressed: it is given, communicated or played */
  const handVerb = step.kind === "give" ? words.giveNamed : step.kind === "radio" || (step.kind === "play" && (picked.kind === "radio" || step.jarvis)) ? words.communicateNamed : words.playNamed
  /** A card of the viewer's hand: pressed, it is played, given or communicated (`handState`); a card that does nothing is zoomed by a click, and one that cannot be played now is dark */
  const handCard = (face: Face): ZoneCard => {
    const state = handState(step, picked, face, busy)
    const front = faces.face(face.type)
    const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
    const base = { key: own(face.id), id: own(face.id), front, back: faces.back, onHover }
    if (state === "base") return { ...base, onPress: () => zoom(own(face.id), front), ariaLabel: named(face) }
    if (state === "disabled" || state === "selected") return { ...base, state }
    return { ...base, state, onPress: () => onPress(pressHand(step, picked, face)), ariaLabel: fill(handVerb, { card: named(face) }) }
  }

  /** A task card, in the middle or in front of its owner: taken, its token moved, handed over, or zoomed when it does nothing (`taskState`) */
  const taskCard = (at: number): ZoneCard => {
    const task = view.tasks[at]!
    const front = task.card ? faces.task(task.card) : faces.taskBack
    const base = { key: own(`task-${at}`), id: own(`task-${at}`), front, back: faces.taskBack }
    const state = taskState(step, picked, view, at, busy)
    const spoken = task.card ? taskName(task.card, words, colors) : ""
    if (state === "interactive" || (state === "selected" && step.kind !== "consider")) {
      const verb = step.kind === "take" ? words.takeNamed : step.kind === "tokens" ? (picked.kind === "token" && picked.from !== at ? words.tokenOntoNamed : words.tokenNamed) : words.handoverNamed
      return { ...base, state, onPress: () => onPress(pressTask(step, picked, view, at)), ariaLabel: fill(verb, { task: spoken }) }
    }
    if (state === "selected") return { ...base, state }
    return task.card && !task.done ? { ...base, onPress: () => zoom(own(`task-${at}`), front), ariaLabel: spoken } : base
  }

  /** The viewer's communicated card on the table: played from there on their turn (`radioCardState`), else zoomed */
  const radioCard = (face: Face): ZoneCard => {
    const front = faces.face(face.type)
    const origin = originOf(face.id)
    const base = { key: own(face.id), id: own(face.id), front, back: faces.back, ...(origin ? { from: origin } : {}) }
    if (face.id !== view.members[view.me?.member ?? -1]?.radio?.card?.id) return { ...base, onPress: () => zoom(own(face.id), front), ariaLabel: named(face) }
    const state = radioCardState(step, picked, face.id, busy)
    if (state === "base") return { ...base, onPress: () => zoom(own(face.id), front), ariaLabel: named(face) }
    if (state === "disabled") return { ...base, state }
    return { ...base, state, onPress: () => onPress(pressRadioCard(step, picked, face.id)), ariaLabel: fill(words.playNamed, { card: named(face) }) }
  }

  /** A face-up card of JARVIS: on its turn the commander plays it from there (`jarvisState`), else zoomed */
  const jarvisCard = (face: Face, column: number, line: Line): ZoneCard => {
    const front = faces.face(face.type)
    const turns = turnedUp.get(face.id)
    const base = { key: own(face.id), id: own(face.id), front, back: faces.back, ...(turns !== undefined ? { from: { ...jarvisPose(line, column, false), delay: turns } } : {}) }
    const state = jarvisState(step, face.id, busy)
    if (state === "base") return { ...base, onPress: () => zoom(own(face.id), front), ariaLabel: named(face) }
    if (state === "disabled") return { ...base, state }
    return { ...base, state, onPress: () => onPress(pressJarvis(step, face.id)), ariaLabel: fill(words.playNamed, { card: named(face) }) }
  }

  // How the visitor touches the area of each member that can be picked: its light follows it
  const [touches, setTouches] = useState<Record<number, Touch>>({})
  const touched = (member: number) => (touch: Touch) => setTouches((now) => ({ ...now, [member]: touch }))
  const buttons = view.me ? buttonsOf(step, picked, words, names) : []

  // The cards that can be zoomed that are on the table now: the one zoomed is laid back when its card is no longer there
  const alive = new Set<number | string>([
    ...trick.map(({ card }) => card.id!),
    ...hand.map((face) => own(face.id)),
    ...view.members.flatMap((member) => [...(member.radio?.card ? [own(member.radio.card.id)] : []), ...(member.rows?.up.flatMap((face) => (face ? [own(face.id)] : [])) ?? [])]),
    ...view.tasks.map((_, at) => own(`task-${at}`)),
  ])
  useEffect(() => closeZoomUnless(alive))

  return (
    <>
      {view.members.map((member) => {
        const id = chairOfMember(member.playerId)
        const line = placed.get(id)
        if (!line) return null
        const above = joinBoxes([line.tasks, line.space, line.hand])!
        const light = memberState(step, picked, view, member.member)
        const area = lineArea(line)
        const touch = touches[member.member] ?? NO_TOUCH
        const glow: CardState | null = light ? (light.state === "selected" ? (light.pressable ? effectiveState("selected", touch) : "selected") : effectiveState("interactive", busy ? NO_TOUCH : touch)) : null
        return (
          <group key={id}>
            {/* The plate stands on the middle's side of the member's space, in the frame of the seat, turned as the name reads: the avatar and the name, and "Commander" under the commander's name */}
            {member.playerId ? (
              <PlayerSeat id={member.playerId} frame={line.seat} above={above} settings={plates} status={statusOf(member, view, words)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            ) : (
              <Seat nickname={words.jarvis} color={theme.foreground} theme={seatTheme} frame={line.seat} above={above} settings={plates} active={jarvisActive(view, member.member)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            )}
            {/* Their task cards, in a row, each with its token; face down once fulfilled (p. 10) */}
            <OwnTasks view={view} member={member.member} line={line} count={count} faces={faces} card={taskCard} />
            {/* Their radio communication: the token alone, green, while unused; the card laid face up with the token on it; the red token alone once the card is played (pp. 5–7) */}
            {member.playerId && <Radio member={member} line={line} count={count} faces={faces} card={radioCard} />}
            {/* The tricks they won, a row of backs counted by their edges; a trick that still lies in the middle or flies to them is counted once it lands */}
            <TricksRow line={line} count={count} taken={Math.max(0, member.tricks - pendingTricks(member.member))} faces={faces} owner={id} />
            {/* Another player's hand: a small fan of backs that stands, with a round shadow under it, dealt from above the middle. The viewer's own is held on the screen; JARVIS's are its seven columns */}
            {member.playerId && member.playerId !== meId && (
              <HeldHand
                count={beforeDeal ? 0 : member.cards}
                frame={line.seat}
                layout={(n) => heldLayout(n, line.seat, count)}
                size={CARD_SIZE}
                back={faces.back}
                {...(entering ? { enter: entering, stagger: 0.05 } : {})}
                shadow={heldShadowOf(count)}
              />
            )}
            {member.rows && !beforeDeal && <JarvisColumns rows={member.rows} line={line} faces={faces} card={(face, column) => jarvisCard(face, column, line)} entering={entering} />}
            {/* A member who can be picked (the commander's pick, the receiver of a task handed over, mission 50's roles): a light round their line, brighter under the pointer, and the area that picks them; the members a proposal names stand lit */}
            {glow && <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={glow} />}
            {light?.pressable && (
              <Hotspot
                at={area.at}
                width={area.width}
                depth={area.depth}
                ariaLabel={fill(words.pickNamed, { player: names.member(member.member) })}
                {...(busy ? {} : { onPress: () => onPress(pressMember(step, picked, view, member.member)) })}
                onTouch={touched(member.member)}
              />
            )}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen, sorted by color; the card they communicated lies on the table. Beside it, the choices that have no object: JARVIS's seat, an answer, the distress signal, a yes or a no to a proposal, and the
          pass icon for "nothing more" */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map(handCard)} />
              {buttons.map((button, index) => (
                <HandAction
                  key={`${index}-${button.label}`}
                  view={screen}
                  count={hand.length}
                  card={CARD_SIZE}
                  hand={HAND_SETTINGS}
                  index={index}
                  tone={button.tone}
                  label={button.label}
                  ariaLabel={button.label}
                  {...(button.icon ? { icon: TABLE_ICONS.pass } : {})}
                  disabled={busy}
                  onPress={() => onPress(button.press)}
                />
              ))}
            </>
          )}
        </ScreenHand>
      )}

      {/* The task cards not yet given out, in the middle, in rows of five: face up, or face down in the commander's decision and in the distribution until turned up */}
      <Zone layout={middle.map(({ task }, k) => middleTaskPose(k, middle.length, count, task.card !== null))} size={TASK_SIZE} cards={middle.map(({ at }) => taskCard(at))} />
      {middle.map(({ task, at }, k) =>
        task.token ? <TaskToken key={own(`token-${at}`)} id={own(`token-${at}`)} pose={middleTaskPose(k, middle.length, count, task.card !== null)} scale={middleTaskScaleOf(count)} yaw={0} texture={faces.token(task.token)} /> : null,
      )}

      {/* The trick in the middle, each card toward the seat that played it, or the last trick won while it lies there */}
      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      {/* The trick that lay won in the middle, gathered to its winner when the next one is led */}
      <Zone layout={gatheredCards.map(({ pose }) => pose)} size={CARD_SIZE} cards={gatheredCards.map(({ card }) => card)} />
      {/* The last trick of the attempt before, going back with the rest when an attempt is dealt */}
      <Zone layout={cleared.map(() => dealtFrom(count))} size={CARD_SIZE} cards={cleared.map((play) => ({ key: `cleared-${ofAttemptBefore(play.card.id)}`, id: ofAttemptBefore(play.card.id), front: faces.face(play.card.type), back: faces.back }))} />
    </>
  )
}

/**
 * The name the table knows a card by in this attempt: the engine issues the ids of the playing cards again at each attempt, and the task cards of an attempt are new cards, so a card of the attempt before is never taken for one of this attempt (the table
 * flies a card that comes back with the same name from where it was last seen)
 */
const ownOf = (attempt: number) => (id: number | string) => `${attempt}:${id}`

/** A task token on its task card: a square piece with the token's picture, on the lower half of the card */
function TaskToken({ id, pose, scale, yaw, texture }: { id: string; pose: Pose; scale: number; yaw: number; texture: Texture }) {
  const spot = taskTokenSpot(pose, scale, yaw)
  return <Piece id={id} model="square" at={{ x: spot.x, z: spot.z, yaw: spot.yaw }} y={spot.y} size={spot.size} faces={{ top: texture }} shadow={false} />
}

/** A member's task cards, in a row in their space, each with its token: face down once fulfilled, the token then off the card (p. 10) */
function OwnTasks({ view, member, line, count, faces, card }: { view: PlayerView; member: number; line: Line; count: number; faces: Faces; card: (at: number) => ZoneCard }) {
  const owned = view.tasks.map((task, at) => ({ task, at })).filter(({ task }) => task.owner === member)
  const scale = ownTaskScaleOf(count)
  const own = ownOf(view.attempt)
  return (
    <>
      <Zone layout={owned.map(({ task }, k) => ownTaskPose(line, count, k, owned.length, task.done))} size={TASK_SIZE} cards={owned.map(({ at }) => card(at))} />
      {owned.map(({ task, at }, k) => (task.token && !task.done ? <TaskToken key={own(`token-${at}`)} id={own(`token-${at}`)} pose={ownTaskPose(line, count, k, owned.length, false)} scale={scale} yaw={line.seat.yaw} texture={faces.token(task.token)} /> : null))}
    </>
  )
}

/** A player's radio communication token and the card they communicated: the token alone (green while unused, red once the card is played), or on the card at its top, middle or bottom, or beside it in a dead zone */
function Radio({ member, line, count, faces, card }: { member: MemberView; line: Line; count: number; faces: Faces; card: (face: Face) => ZoneCard }) {
  const radio = member.radio
  const laid = radio?.card ?? null
  const spot = radioTokenSpot(line, count, laid ? (radio?.place ?? null) : "alone")
  return (
    <>
      {laid && <Zone layout={[radioPose(line, count)]} size={CARD_SIZE} cards={[card(laid)]} />}
      <Piece id={`radio-${member.member}`} model="disc" at={{ x: spot.x, z: spot.z, yaw: spot.yaw }} y={laid ? 0.05 : 0} size={spot.size} faces={{ top: faces.radioGreen, bottom: faces.radioRed }} face={radio?.red ? "bottom" : "top"} />
    </>
  )
}

/** The tricks a member won in this attempt: a row of backs in their space, one for each */
function TricksRow({ line, count, taken, faces, owner }: { line: Line; count: number; taken: number; faces: Faces; owner: string }) {
  return <Zone layout={tricksPoses(line, count, taken)} size={CARD_SIZE} cards={Array.from({ length: taken }, (_, i) => ({ key: `trick-${owner}-${i}`, front: faces.back, back: faces.back }))} />
}

/** JARVIS's seven columns at two players, where a hand would stand: each face-up card on its face-down one, a column with one card once its face-down card turned up (p. 20) */
function JarvisColumns({ rows, line, faces, card, entering }: { rows: NonNullable<MemberView["rows"]>; line: Line; faces: Faces; card: (face: Face, column: number) => ZoneCard; entering: Pose | undefined }) {
  const columns = Array.from({ length: JARVIS_COLUMNS }, (_, i) => i)
  const down = columns.filter((i) => rows.down[i])
  const up = columns.flatMap((i) => (rows.up[i] ? [{ i, face: rows.up[i]! }] : []))
  const dealt = entering ? { enter: entering, stagger: 0.05 } : {}
  return (
    <>
      <Zone layout={down.map((i) => jarvisPose(line, i, false))} size={CARD_SIZE} {...dealt} cards={down.map((i) => ({ key: `jarvis-down-${i}`, front: faces.back, back: faces.back }))} />
      <Zone layout={up.map(({ i }) => jarvisPose(line, i, true))} size={CARD_SIZE} {...dealt} cards={up.map(({ face, i }) => card(face, i))} />
    </>
  )
}

/** The table whose plates give the size of the plates of every table: five players, the most */
const PLATES_AS_AT = 5

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.members.filter((member) => member.playerId !== null).length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of five: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  // The mat is data, from the colours of the game's settings: the table bakes the felt once and lights its middle
  const mat = useMemo(() => matOf({ surface: theme.surface, surfaceDark: theme.surfaceDark }), [theme.surface, theme.surfaceDark])
  return (
    <Table camera={camera} plates={plates} photo={PHOTO} surface={mat} held={props.held} onLoaded={props.onLoaded}>
      {/* The cards of the platform's tables: an edge that is seen, a soft bounce where a card lands and a hop as it is turned over (`CARD_BODY`, `CARD_MOTION` of the kit) */}
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
