"use client"

import type { Face, PlayerView, PublicSeat } from "@dnup/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  Aura,
  HELD_FAN_FIELDS,
  HeldHand,
  Picture,
  Pile,
  Playmat,
  PlayerSeat,
  pointInFrame,
  centreOf,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Stack,
  Table,
  type TableBox,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useState } from "react"
import { ACTIONS, type ClientCatalog } from "../../lib/catalog"
import { cameraFor, PHOTO } from "./camera"
import {
  actionPlaces,
  CARD,
  cardScaleOf,
  chairsOf,
  HAND_SETTINGS,
  HELD_SETTINGS,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  MIDDLE,
  matSize,
  setPoses,
  turnedPose,
} from "./layout"
import { CARD_SIZE, useFaces } from "./textures"
import { handOrder } from "./turn"

/** How far the pool of light of the table reaches, in world units: past the far seats of a table of five. Past it the table is the plain colour it fades into */
const POOL_RADIUS = 24

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** How lit the Play Area of the turn is: the viewer's own when the turn is theirs, and another player's, a little less */
const TURN_GLOW = { mine: 0.9, theirs: 0.5 }

export type SceneProps = {
  view: PlayerView
  /** The faces and the back of the cards, the mat, the pictograms of the four actions and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The letter tokens of a player (the rounds they won at two players): a stack of discs at the right of the plate, in the `PLATE_TRAILING` the layout keeps for them. A player who has none has no stack: the discs are the count, and the list of the players says it in figures */
function Tokens({ id, count, color }: { id: string; count: number; color: string }) {
  return <Stack id={`tokens-${id}`} count={count} cap={8} model="disc" size={0.32} at={{ x: 0.42, z: 0 }} color={color} />
}

/** Where a box of the frame of a seat lies on the table, for a light laid flat over it: its middle, turned as the seat is */
const frameOfBox = (line: Line, box: TableBox) => ({ ...pointInFrame(line.seat, centreOf(box)), yaw: line.seat.yaw })

function World({ view, catalog, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen: the
  // kit's Held hands and Hand folders, bound to this game's numbers
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Held hands", HELD_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { theme } = useSiteSettings()
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploads to its Sanity project, the display font for the names on the plates and the counts, else the kit's own
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const placed = useMemo(() => lines(ids, meId, view.areas), [key, meId, view.areas])
  const chairs = chairsOf(ids.length, meId !== null)
  const cardScale = cardScaleOf(chairs)
  const [hovered, setHovered] = useState<number | null>(null)
  const phase = view.phase

  /** A card of the view as the table draws it: its face as the sheet draws it, the back it lies on */
  const cardOf = (face: Face, extra: Partial<ZoneCard> = {}): ZoneCard => ({ key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, ...extra })

  // The viewer's hand, in the order the board holds it in (by value), and the card under the pointer brought forward
  const hand = onStartScreen ? [] : handOrder(view.me?.hand ?? [])
  const raised = hand.findIndex((face) => face.id === hovered)
  const handCards = hand.map((face) => cardOf(face, { onHover: (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current)) }))
  const mat = matSize()

  return (
    <>
      {/* The mat in the middle of the table: the owner's picture, or a plain mat of the settings' colours until there is one */}
      <Playmat frame={{ x: 0, z: MIDDLE.mat.z }} size={mat} picture={faces.mat?.texture ?? null} color={theme.surface} />

      {/* The discard pile, face down: only its size is known, which the pile writes under itself (p. 1) */}
      <Pile frame={{ x: MIDDLE.pile.x, z: MIDDLE.pile.z }} count={view.discard} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={MIDDLE.pile.limit} />

      {/* The pictograms of the four actions of a turn, A to D, in the order of the rulebook, lit while the turn is the viewer's */}
      {actionPlaces().map((place, i) => {
        const picture = faces.action(ACTIONS[i]!)
        const lit = phase.kind === "turn" && phase.player === meId
        return <Picture key={ACTIONS[i]} texture={picture.texture} aspect={picture.aspect} width={place.width} at={{ x: place.x, z: place.z }} lift={0.03} opacity={lit ? 1 : 0.45} />
      })}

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
            <Areas player={player} line={line} view={view} cardOf={cardOf} accent={theme.accent} bright={theme.foreground} turnMine={meId !== null && phase.kind === "turn" && phase.player === meId} />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it, which says how many cards they hold and nothing more. The viewer's own is held on the screen */}
            {!viewer && <HeldHand count={onStartScreen ? 0 : player.hand} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={faces.back} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen, face up, each card with its active value at the top (a card held the other way up is turned half a turn) */}
      {view.me && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <Zone
              layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised).map((pose, i) => turnedPose(pose, hand[i]!.turned))}
              size={CARD_SIZE}
              cards={handCards}
            />
          )}
        </ScreenHand>
      )}
    </>
  )
}

/** The Play Areas of a player, in the frame of their seat: the set in front of them in each (one at three to five players, two at two), face up, each card the way up it was held (p. 1), and the area of the turn lit */
function Areas({ player, line, view, cardOf, accent, bright, turnMine }: { player: PublicSeat; line: Line; view: PlayerView; cardOf: (face: Face, extra?: Partial<ZoneCard>) => ZoneCard; accent: string; bright: string; turnMine: boolean }) {
  const phase = view.phase
  return (
    <>
      {line.areas.map((box, area) => {
        const set = player.sets[area] ?? []
        const ofTurn = phase.kind === "turn" && phase.player === player.id && phase.area === area
        return (
          <group key={area}>
            {/* The Play Area of the turn: where the set played now goes, at two players the area the turn is for (p. 2) */}
            <Aura frame={frameOfBox(line, box)} size={{ width: box.maxX - box.minX, depth: CARD.height * line.area.scale }} strength={ofTurn ? (turnMine ? TURN_GLOW.mine : TURN_GLOW.theirs) : 0} color={accent} bright={bright} />
            <Zone frame={line.seat} layout={setPoses(set.length, line.area, box).map((pose, i) => turnedPose(pose, set[i]!.turned))} size={CARD_SIZE} cards={set.map((face) => cardOf(face))} />
          </group>
        )
      })}
    </>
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
  // The table is the settings' black of the box at its edge, flat and endless, with the pool of light the cards lie on, `surface` in the middle falling away to `surfaceDark`; the mat lies on it
  const surface = useMemo(() => ({ color: theme.surfaceDark, light: { center: theme.surface, radius: POOL_RADIUS } }), [theme.surfaceDark, theme.surface])
  return (
    <Table camera={camera} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}
