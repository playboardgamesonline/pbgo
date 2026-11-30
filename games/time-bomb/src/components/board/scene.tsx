"use client"

import { type PlayerView, type TeamKey, type WireKey, WIRES_PER_PLAYER } from "@time-bomb/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  Counter,
  Glide,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Picture,
  Piece,
  Playmat,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type SequenceStep,
  Table,
  useLettering,
  useSequence,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  chairsOf,
  cuttersAt,
  cuttersWidthOf,
  dealtFrom,
  HAND_SETTINGS,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  MIDDLE,
  middleOf,
  overMat,
  placePose,
  roleFacePose,
  rolesFrom,
  rowFaces,
  rowPoses,
  spreadPoses,
} from "./layout"
import { type CutFlight, PACE_FIELDS, PACE_SETTINGS, placeKey } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"

/** How far the pool of light of the table reaches, in world units: past the far seats of a table of eight. Past it the table is the plain colour it fades into */
const POOL_RADIUS = 22

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

export type SceneProps = {
  view: PlayerView
  /** The faces and the backs of the cards, the wire cutters token, the mat, the names of the teams and of the wire cards and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** The colour of each team, which the plates write a player's team in once everything is turned face up */
  teamColors: Readonly<Record<TeamKey, string>>
  /** The viewer, who holds the wire cutters, cuts the wire in place `position` of the row of `target` */
  onCut: (target: string, position: number) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** The last move is still playing out: what the table says of it (who holds the wire cutters) waits until it has */
  busy: boolean
  /** Each wire cut by the last move: where it lay and when it sets out for the middle (`timelineOf`) */
  cuts: ReadonlyMap<number, CutFlight>
  /** When each role card and each wire of the last move's deal sets out (`timelineOf`) */
  roles: ReadonlyMap<string, number>
  dealt: ReadonlyMap<string, number>
  /** The version of the last move and, when it ends the game, the second of it everything is turned face up at */
  v: number
  revealAt: number | null
  /** The cards of the opening deal come in from the middle: the start screen has gone, or the table opened with nothing played */
  deal: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** Whether everything is turned face up: once the game is over, and, for a table that watched the last move, from the moment of it that turns it over (a short film of the table kit, started again when the move changes) */
function useRevealed(view: PlayerView, v: number, revealAt: number | null): boolean {
  const over = view.phase.kind === "over"
  const steps: SequenceStep<{ shown: boolean }>[] = revealAt === null ? [] : [[revealAt * 1000, { shown: true }]]
  const { state } = useSequence({ active: over && revealAt !== null, start: { shown: false }, final: { shown: true }, steps, key: v })
  return over && (revealAt === null || state?.shown !== false)
}

function World({ view, catalog, teamColors, onCut, sending, busy, cuts, roles, dealt, v, revealAt, deal, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace. The role cards the others hold are a hand of one that stands, and the viewer's own is held on the
  // screen: the kit's Held hands and Hand folders
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { theme } = useSiteSettings()
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploads to its Sanity project, the display font for the names on the plates and the count, else the kit's own
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words, teams } = catalog
  const { nickname } = useGame()
  const me = view.me
  const meId = me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const placed = useMemo(() => lines(ids, meId), [key, meId])
  const chairs = chairsOf(ids.length, meId !== null)
  const middle = useMemo(() => middleOf(ids.length, chairs), [ids.length, chairs])
  const revealed = useRevealed(view, v, revealAt)
  // Who holds the wire cutters is what the table said before the last move until the move has played out: the token goes to the player whose wire was cut once the wire has landed in the middle (p. 11)
  const [settled, setSettled] = useState(view.holder)
  if (!busy && settled !== view.holder) setSettled(view.holder)
  const holder = busy ? settled : view.holder
  // The viewer cuts while they hold the wire cutters and nothing is on its way: a face-down wire of each player who can be chosen can be pressed (pp. 10-11)
  const cutting = !sending && !busy && meId !== null && view.phase.kind === "cut" && view.holder === meId
  const targets = view.phase.kind === "cut" ? view.phase.targets : []
  // the cards of the deals come in from the middle once the table is dealing; none lies on the table while the start screen is up, so that the opening deal is seen
  const dealing = deal && !onStartScreen
  const dealPose = dealtFrom(chairs)

  /** Where a wire that was cut by the last move comes from: its place in the row it lay in, in the round it was cut in, face down, setting out when the timeline says */
  const cutFrom = (wire: number): Pose | undefined => {
    const flight = cuts.get(wire)
    const line = flight ? placed.get(flight.from) : undefined
    const round = view.cuts.find((cut) => cut.wire.id === wire)?.round
    if (!flight || !line || round === undefined) return undefined
    return { ...placePose(line, WIRES_PER_PLAYER - (round - 1), flight.position), delay: flight.delay }
  }
  /** A wire that lies face up in the middle */
  const cutCard = (id: number, type: WireKey): ZoneCard => ({ key: `cut-${id}`, id, front: faces.wire(type), back: faces.wireBack, from: cutFrom(id) })
  const defused = view.cuts.filter((cut) => cut.wire.type === "defusing")
  const others = view.cuts.filter((cut) => cut.wire.type !== "defusing")

  return (
    <>
      {/* The mat in the middle of the table: the rulebook's double page, the owner's picture, or a plain mat of the settings' colours until there is one */}
      <Playmat frame={{ x: middle.mat.x, z: middle.mat.z }} size={{ width: middle.mat.width, depth: middle.mat.depth }} picture={faces.mat?.texture ?? null} color={theme.surface} />

      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const pressable = cutting && targets.includes(player.id)
        const places = player.wires
        // the places that still hold a wire, face down until the end, when what lies there is shown; a place whose wire was cut is empty until the next deal
        const kept = places.flatMap((place, position) => (place.cut ? [] : [{ place, position }]))
        const poses = (revealed ? rowFaces : rowPoses)(places.length, line)
        const row: ZoneCard[] = (onStartScreen ? [] : kept).map(({ place, position }) => {
          const key = placeKey(view.round, player.id, position)
          const entrance = dealing ? dealt.get(key) : undefined
          return {
            key,
            front: revealed && place.wire ? faces.wire(place.wire.type) : faces.wireBack,
            back: faces.wireBack,
            ...(entrance === undefined ? {} : { from: { ...dealPose, delay: entrance } }),
            ...(pressable ? { state: "interactive" as const, onPress: () => onCut(player.id, position), ariaLabel: fill(words.cutWire, { number: position + 1, target: nickname(player.id) }) } : {}),
          }
        })
        const team = revealed ? (player.role?.team ?? (viewer ? view.me?.role.team : undefined)) : undefined
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the cards, in the frame of the seat, turned as the name reads; once everything is turned face up it says the player's team, in the team's colour */}
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.cards}
              status={team ? teams[team] : undefined}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight, ...(team ? { color: teamColors[team] } : {}) }}
            />
            {/* The row of the player's wires, face down in the places they were dealt to, in the frame of the seat: the holder of the wire cutters presses one of another player's to cut it */}
            <Zone frame={line.seat} layout={kept.map(({ position }) => poses[position]!)} size={CARD_SIZE} cards={row} />
            {/* The role card an opponent holds, a hand of one back that stands, turned face up where it stood once the game is over. The viewer's own is held on the screen */}
            {!viewer && <RoleOf view={view} line={line} chairs={chairs} faces={faces} revealed={revealed} dealing={dealing} entrance={roles.get(player.id)} onStartScreen={!!onStartScreen} playerId={player.id} />}
          </group>
        )
      })}

      {/* The viewer's role card, held at the bottom left of the screen, face up: they looked at it when it was dealt (p. 8) */}
      {me && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <Zone
              layout={screenHandLayout(onStartScreen ? 0 : 1, screen, CARD_SIZE, HAND_SETTINGS)}
              size={CARD_SIZE}
              {...(dealing ? { enter: screen.local({ ...rolesFrom(chairs), delay: roles.get(me.id) ?? 0 }) } : {})}
              cards={onStartScreen ? [] : [{ key: `role-${me.role.id}`, id: me.role.id, front: faces.role(me.role.team, me.role.face), back: faces.roleBack }]}
            />
          )}
        </ScreenHand>
      )}

      {/* The wire cutters, at the right of the role card of the player who holds them: they glide to the player whose wire was cut once it has landed. The owner's token, or a plain disc of the accent until there is one */}
      {!onStartScreen && view.phase.kind === "cut" && placed.get(holder) && (
        <Glide at={cuttersAt(placed.get(holder)!)}>
          {faces.cutters ? (
            <Picture texture={faces.cutters.texture} aspect={faces.cutters.aspect} width={cuttersWidthOf(middle.scale)} lift={0.02} />
          ) : (
            <Piece id="wire-cutters" model="disc" size={cuttersWidthOf(middle.scale) * 0.62} color={theme.accent} at={{ x: 0, z: 0 }} />
          )}
        </Glide>
      )}

      {/* The defusing wires found, set apart in a row of their own, one slot for each defusing wire in play, and how many of them were found against that number (p. 10) */}
      <Zone layout={middle.defusing.slice(0, defused.length).map(overMat)} size={CARD_SIZE} cards={defused.map((cut) => cutCard(cut.wire.id, "defusing"))} />
      <Counter value={view.defused} at={middle.count} y={0.03} height={MIDDLE.countHeight} format={(found) => `${found} / ${view.inPlay.defusing}`} />

      {/* The role card set aside at 4 and 7 players, face down, unseen until the end (p. 8) */}
      {view.aside && !onStartScreen && (
        <Zone
          layout={[overMat(revealed && view.aside.role ? middle.asideUp : middle.aside)]}
          size={CARD_SIZE}
          cards={[{ key: "aside", front: revealed && view.aside.role ? faces.role(view.aside.role.team, view.aside.role.face) : faces.roleBack, back: faces.roleBack }]}
        />
      )}

      {/* The other wires cut, the safe wires and the bomb, face up in the middle, oldest first (pp. 10-11) */}
      <Zone layout={spreadPoses(others.length, middle)} size={CARD_SIZE} cards={others.map((cut) => cutCard(cut.wire.id, cut.wire.type))} />
    </>
  )
}

/** The role card of an opponent: a hand of one back that stands at the foot of their line, which comes in from the middle with the opening deal, and is laid face up where it stood once everything is turned over */
function RoleOf({
  view,
  line,
  chairs,
  faces,
  revealed,
  dealing,
  entrance,
  onStartScreen,
  playerId,
}: {
  view: PlayerView
  line: Line
  chairs: number
  faces: ReturnType<typeof useFaces>
  revealed: boolean
  dealing: boolean
  entrance: number | undefined
  onStartScreen: boolean
  playerId: string
}) {
  const role = view.players.find((player) => player.id === playerId)?.role ?? null
  if (revealed && role) return <Zone frame={line.seat} layout={[roleFacePose(line)]} size={CARD_SIZE} cards={[{ key: `role-${role.id}`, id: role.id, front: faces.role(role.team, role.face), back: faces.roleBack }]} />
  return (
    <HeldHand
      count={onStartScreen ? 0 : 1}
      frame={line.seat}
      layout={(n) => heldLayout(n, line.seat, chairs)}
      size={CARD_SIZE}
      back={faces.roleBack}
      {...(dealing ? { enter: { ...rolesFrom(chairs), delay: entrance ?? 0 } } : {})}
      shadow={heldShadowOf(chairs)}
    />
  )
}

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel
  // edits this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table is the settings' dark edge colour, flat and endless, with the pool of light the cards lie on, `surface` in the middle falling away to `surfaceDark`; the mat lies on it
  const surface = useMemo(() => ({ color: theme.surfaceDark, light: { center: theme.surface, radius: POOL_RADIUS } }), [theme.surfaceDark, theme.surface])
  return (
    <Table camera={camera} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}

