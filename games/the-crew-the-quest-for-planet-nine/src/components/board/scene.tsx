"use client"

import { COLORS, type Face, isRocket, type MemberView, type PlayerView, suitOf, type TaskView, valueOf } from "@the-crew-the-quest-for-planet-nine/engine"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { closeZoom, closeZoomUnless, toggleZoom } from "@pbgo/core/lib/lens"
import {
  CardLook,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  joinBoxes,
  Piece,
  plateScale,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Seat,
  Table,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { useDeferredValue, useEffect, useMemo } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  chairIds,
  chairOfMember,
  HAND_SETTINGS,
  heldLayout,
  heldShadowOf,
  JARVIS_COLUMNS,
  jarvisPose,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  middleTaskPose,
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
import { CARD_SIZE, type Faces, matOf, TASK_SIZE, useFaces } from "./textures"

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
}

/** The order of the suits in the viewer's hand: the colors in the rulebook's order (pink, blue, green, yellow, p. 3), then the rockets */
const SUIT_ORDER: readonly string[] = [...COLORS, "rocket"]

/** The viewer's hand as they hold it: color by color in the order of the rulebook, each by its value, then the rockets. The engine keeps a hand in the order it was dealt; the board sorts it as it likes */
export function sortedHand(hand: readonly Face[]): Face[] {
  const rank = (face: Face) => SUIT_ORDER.indexOf(suitOf(face.type)) * 100 + valueOf(face.type)
  return [...hand].sort((a, b) => rank(a) - rank(b) || a.id - b.id)
}

/** The name of a card, spoken: a color card by its color and value, a rocket by its value */
export function cardName(face: Pick<Face, "type">, words: ClientCatalog["words"], colors: ClientCatalog["colors"]): string {
  const value = valueOf(face.type)
  return isRocket(face.type) ? fill(words.rocketName, { number: value }) : fill(words.cardName, { color: colors[suitOf(face.type) as keyof typeof colors].name, number: value })
}

/** The name of a task card, spoken: the card it names */
export const taskName = (card: TaskView["card"] & string, words: ClientCatalog["words"], colors: ClientCatalog["colors"]) => fill(words.taskName, { card: cardName({ type: card }, words, colors) })

/** The word under a member's name: "Commander" for the commander of the attempt (the plate says it, the commander token is not drawn) */
function statusOf(member: MemberView, view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  return member.member === view.commander ? words.commander : undefined
}

/** JARVIS is the member of the turn: its card to play, its task to take, its answer to give, all of them the commander's to make for it (p. 20) */
function jarvisActive(view: PlayerView, member: number): boolean {
  const { phase } = view
  return (phase.kind === "play" || phase.kind === "take" || phase.kind === "answer") && phase.member === member
}

function World({ view, catalog }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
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

  // a card zoomed to be read is laid back when the board goes
  useEffect(() => () => closeZoom(), [])
  /** A face-up card that does nothing when pressed is zoomed by a click, to be read (`Lens` of the screen), and laid back by another */
  const zoom = (id: number | string, texture: Texture) => toggleZoom({ id, face: texture.image as HTMLCanvasElement })

  /** A card of the trick as the table draws it, at the slot of the chair that played it; a click zooms it */
  const trickCard = (play: PlayerView["trick"][number], order: number, extra: Partial<ZoneCard> = {}): { card: ZoneCard; pose: Pose } => {
    const line = placed.get(chairOfMember(view.members[play.member]?.playerId ?? null))!
    const front = faces.face(play.card.type)
    return {
      pose: trickPose(line.seat, count, order, play.card.id),
      card: { key: play.card.id, id: play.card.id, front, back: faces.back, onPress: () => zoom(play.card.id, front), ariaLabel: named(play.card), ...extra },
    }
  }
  // The trick going on, each card toward the seat that played it; while none is played yet, the last trick won lies there, its winning card lifted and lit (open point "which won trick")
  const lying = view.trick.length === 0 ? view.lastTrick : null
  const trick = lying
    ? lying.plays.map((play, i) => trickCard(play, i, play.member === lying.winner ? { state: "selected" } : {}))
    : view.trick.map((play, i) => trickCard(play, i))

  // The task cards that nobody holds yet lie in the middle, in rows of five, in the order they were laid
  const middle = view.tasks.map((task, at) => ({ task, at })).filter(({ task }) => task.owner === null)
  const hand = sortedHand((view.me?.hand ?? []).filter((face) => face.id !== view.members[view.me?.member ?? -1]?.radio?.card?.id))

  // The cards that can be zoomed that are on the table now: the one zoomed is laid back when its card is no longer there
  const alive = new Set<number | string>([
    ...trick.map(({ card }) => card.id as number),
    ...hand.map((face) => face.id),
    ...view.members.flatMap((member) => [...(member.radio?.card ? [member.radio.card.id] : []), ...(member.rows?.up.flatMap((face) => (face ? [face.id] : [])) ?? [])]),
    ...view.tasks.map((_, at) => `task-${at}`),
  ])
  useEffect(() => closeZoomUnless(alive))

  return (
    <>
      {view.members.map((member) => {
        const id = chairOfMember(member.playerId)
        const line = placed.get(id)
        if (!line) return null
        const above = joinBoxes([line.tasks, line.space, line.hand])!
        return (
          <group key={id}>
            {/* The plate stands on the middle's side of the member's space, in the frame of the seat, turned as the name reads: the avatar and the name, and "Commander" under the commander's name */}
            {member.playerId ? (
              <PlayerSeat id={member.playerId} frame={line.seat} above={above} settings={plates} status={statusOf(member, view, words)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            ) : (
              <Seat nickname={words.jarvis} color={theme.foreground} theme={seatTheme} frame={line.seat} above={above} settings={plates} active={jarvisActive(view, member.member)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            )}
            {/* Their task cards, in a row, each with its token; face down once fulfilled (p. 10) */}
            <OwnTasks view={view} member={member.member} line={line} count={count} faces={faces} catalog={catalog} zoom={zoom} />
            {/* Their radio communication: the token alone, green, while unused; the card laid face up with the token on it; the red token alone once the card is played (pp. 5–7) */}
            {member.playerId && <Radio member={member} line={line} count={count} faces={faces} named={named} zoom={zoom} />}
            {/* The tricks they won, a row of backs counted by their edges */}
            <TricksRow line={line} count={count} taken={member.tricks} faces={faces} owner={id} />
            {/* Another player's hand: a small fan of backs that stands, with a round shadow under it. The viewer's own is held on the screen; JARVIS's are its seven columns */}
            {member.playerId && member.playerId !== meId && <HeldHand count={member.cards} frame={line.seat} layout={(n) => heldLayout(n, line.seat, count)} size={CARD_SIZE} back={faces.back} shadow={heldShadowOf(count)} />}
            {member.rows && <JarvisColumns rows={member.rows} line={line} faces={faces} named={named} zoom={zoom} />}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen, sorted by color; the card they communicated lies on the table */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <Zone
              layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS)}
              size={CARD_SIZE}
              cards={hand.map((face) => {
                const front = faces.face(face.type)
                return { key: face.id, id: face.id, front, back: faces.back, onPress: () => zoom(face.id, front), ariaLabel: named(face) }
              })}
            />
          )}
        </ScreenHand>
      )}

      {/* The task cards not yet given out, in the middle, in rows of five: face up, or face down in the commander's decision and in the distribution until turned up */}
      <Zone
        layout={middle.map(({ task }, k) => middleTaskPose(k, middle.length, count, task.card !== null))}
        size={TASK_SIZE}
        cards={middle.map(({ task, at }) => {
          const front = task.card ? faces.task(task.card) : faces.taskBack
          return { key: `task-${at}`, id: `task-${at}`, front, back: faces.taskBack, ...(task.card ? { onPress: () => zoom(`task-${at}`, front), ariaLabel: taskName(task.card, words, colors) } : {}) }
        })}
      />
      {middle.map(({ task, at }, k) =>
        task.token ? <TaskToken key={`token-${at}`} id={`token-${at}`} pose={middleTaskPose(k, middle.length, count, task.card !== null)} scale={middleTaskScaleOf(count)} yaw={0} texture={faces.token(task.token)} /> : null,
      )}

      {/* The trick in the middle, each card toward the seat that played it, or the last trick won while it lies there */}
      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
    </>
  )
}

/** A task token on its task card: a square piece with the token's picture, on the lower half of the card */
function TaskToken({ id, pose, scale, yaw, texture }: { id: string; pose: Pose; scale: number; yaw: number; texture: Texture }) {
  const spot = taskTokenSpot(pose, scale, yaw)
  return <Piece id={id} model="square" at={{ x: spot.x, z: spot.z, yaw: spot.yaw }} y={spot.y} size={spot.size} faces={{ top: texture }} shadow={false} />
}

/** A member's task cards, in a row in their space, each with its token: face down once fulfilled, the token then off the card (p. 10) */
function OwnTasks({ view, member, line, count, faces, catalog, zoom }: { view: PlayerView; member: number; line: Line; count: number; faces: Faces; catalog: ClientCatalog; zoom: (id: string, texture: Texture) => void }) {
  const owned = view.tasks.map((task, at) => ({ task, at })).filter(({ task }) => task.owner === member)
  const scale = ownTaskScaleOf(count)
  return (
    <>
      <Zone
        layout={owned.map(({ task }, k) => ownTaskPose(line, count, k, owned.length, task.done))}
        size={TASK_SIZE}
        cards={owned.map(({ task, at }) => {
          const front = task.card ? faces.task(task.card) : faces.taskBack
          return { key: `task-${at}`, id: `task-${at}`, front, back: faces.taskBack, ...(task.card && !task.done ? { onPress: () => zoom(`task-${at}`, front), ariaLabel: taskName(task.card, catalog.words, catalog.colors) } : {}) }
        })}
      />
      {owned.map(({ task, at }, k) => (task.token && !task.done ? <TaskToken key={`token-${at}`} id={`token-${at}`} pose={ownTaskPose(line, count, k, owned.length, false)} scale={scale} yaw={line.seat.yaw} texture={faces.token(task.token)} /> : null))}
    </>
  )
}

/** A player's radio communication token and the card they communicated: the token alone (green while unused, red once the card is played), or on the card at its top, middle or bottom, or beside it in a dead zone */
function Radio({ member, line, count, faces, named, zoom }: { member: MemberView; line: Line; count: number; faces: Faces; named: (face: Face) => string; zoom: (id: number, texture: Texture) => void }) {
  const radio = member.radio
  const card = radio?.card ?? null
  const spot = radioTokenSpot(line, count, card ? (radio?.place ?? null) : "alone")
  const front = card ? faces.face(card.type) : null
  return (
    <>
      {card && front && <Zone layout={[radioPose(line, count)]} size={CARD_SIZE} cards={[{ key: card.id, id: card.id, front, back: faces.back, onPress: () => zoom(card.id, front), ariaLabel: named(card) }]} />}
      <Piece id={`radio-${member.member}`} model="disc" at={{ x: spot.x, z: spot.z, yaw: spot.yaw }} y={card ? 0.05 : 0} size={spot.size} faces={{ top: faces.radioGreen, bottom: faces.radioRed }} face={radio?.red ? "bottom" : "top"} />
    </>
  )
}

/** The tricks a member won in this attempt: a row of backs in their space, one for each */
function TricksRow({ line, count, taken, faces, owner }: { line: Line; count: number; taken: number; faces: Faces; owner: string }) {
  return <Zone layout={tricksPoses(line, count, taken)} size={CARD_SIZE} cards={Array.from({ length: taken }, (_, i) => ({ key: `trick-${owner}-${i}`, front: faces.back, back: faces.back }))} />
}

/** JARVIS's seven columns at two players, where a hand would stand: each face-up card on its face-down one, a column with one card once its face-down card turned up (p. 20) */
function JarvisColumns({ rows, line, faces, named, zoom }: { rows: NonNullable<MemberView["rows"]>; line: Line; faces: Faces; named: (face: Face) => string; zoom: (id: number, texture: Texture) => void }) {
  const columns = Array.from({ length: JARVIS_COLUMNS }, (_, i) => i)
  const down = columns.filter((i) => rows.down[i])
  const up = columns.flatMap((i) => (rows.up[i] ? [{ i, face: rows.up[i]! }] : []))
  return (
    <>
      <Zone layout={down.map((i) => jarvisPose(line, i, false))} size={CARD_SIZE} cards={down.map((i) => ({ key: `jarvis-down-${i}`, front: faces.back, back: faces.back }))} />
      <Zone
        layout={up.map(({ i }) => jarvisPose(line, i, true))}
        size={CARD_SIZE}
        cards={up.map(({ face }) => {
          const front = faces.face(face.type)
          return { key: face.id, id: face.id, front, back: faces.back, onPress: () => zoom(face.id, front), ariaLabel: named(face) }
        })}
      />
    </>
  )
}

/** The table whose plates give the size of the plates of every table: five players, the most */
const PLATES_AS_AT = 5

/** The body of the cards: Skyjo's (pull request 399), thick enough for their edge to be seen. They lie on the table, so they lay no shadow on it */
const CREW_BODY = { thickness: 0.035 }

/** How the cards move: Skyjo's, a bounce where they land and a hop as they are turned over */
const CREW_MOTION = { land: 0.4, hop: 0.4, turn: 0.2 }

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
      <CardLook body={CREW_BODY} motion={CREW_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
