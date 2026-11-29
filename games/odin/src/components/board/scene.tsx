"use client"

import { CARDS, COLORS, type Face, type PlayerView, type PublicSeat } from "@odin/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Pile,
  Playmat,
  PlayerSeat,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Table,
  TableText,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { useDeferredValue, useMemo } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { cardScaleOf, chairsOf, dealtFrom, HAND_SETTINGS, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, MIDDLE, middlePoses, pilePlaces, valuePlace } from "./layout"
import { CARD_SIZE, useFaces } from "./textures"

/** How far the pool of light of the table reaches, in world units: past it the table is its edge colour */
const POOL_RADIUS = 16

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

export type SceneProps = {
  view: PlayerView
  /** The faces and the back of the cards, the mat, the names of the colours and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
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

/** The word under a player's name, after their points: who passed since the set in the middle was placed, and between two hands who emptied their hand or the points the hand gave the others. A player who is none of them has none */
function statusOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  if (view.phase.kind === "between") {
    if (view.phase.ended === player.id) return words.dealEnded
    const seat = view.players.findIndex((other) => other.id === player.id)
    const points = view.scores.at(-1)?.[seat]
    return points === undefined ? undefined : fill(words.dealPoints, { points })
  }
  return player.passed && view.phase.kind === "follow" ? words.passed : undefined
}

function World({ view, catalog, pointsText, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen: the kit's Held hands and Hand folders
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { theme } = useSiteSettings()
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, else the kit's own. The display font (the titles of the rulebook) writes the names, the counts and the value of the set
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
  // none of the cards of the hands lies on the table while the start screen is up, so that the opening deal is seen
  const dealt = dealtFrom(chairs)

  /** A card of the view as the table draws it: its face and the back it lies on */
  const cardOf = (face: Face, extra: Partial<ZoneCard> = {}): ZoneCard => ({ key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, ...extra })

  const hand = onStartScreen ? [] : sortedHand(view.me?.hand ?? [])
  const middle = view.middle?.cards ?? []
  const value = valuePlace(chairs)
  const piles = pilePlaces(chairs)
  return (
    <>
      {/* The mat of the middle of the table: the landscape of the rulebook, laid flat, the set in the middle on it. Its colour, the surface of the settings, while Sanity has no picture */}
      <Playmat size={{ width: MIDDLE.mat.width, depth: MIDDLE.mat.depth }} frame={{ x: 0, z: MIDDLE.mat.z }} picture={faces.mat} color={theme.surface} />

      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the hand, in the frame of the seat, turned as the name reads: the avatar and the name, the points and whether the player passed */}
            <PlayerSeat id={player.id} frame={line.seat} above={line.hand} line={pointsText(player.total)} status={statusOf(player, view, words)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it; how many cards it holds is all anybody sees of it. The viewer's own is held on the screen */}
            {!viewer && <HeldHand count={onStartScreen ? 0 : player.cards} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={faces.back} enter={dealt} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen: nine cards when a hand is dealt, sorted by colour */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS)} size={CARD_SIZE} enter={screen.local(dealt)} cards={hand.map((face) => cardOf(face))} />}
        </ScreenHand>
      )}

      {/* The set in the middle, face up on the mat, in a row, the highest number first as its value reads, and its value written under it */}
      <Zone layout={middlePoses(middle.length, chairs)} size={CARD_SIZE} cards={middle.map((face) => cardOf(face))} />
      {view.middle && (
        <TableText text={String(view.middle.value)} style={{ color: theme.foreground, weight: lettering.weight, shadow: `${theme.background}|12|4` }} height={MIDDLE.value.height} position={[value.x, 0.04, value.z]} font={lettering.display} />
      )}

      {/* The cards set aside at the deal, face down on the left of the mat, and the discard on its right, face down too: piles the game only counts, each writing its count under it */}
      <Pile frame={piles.aside} count={view.aside} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={12} />
      <Pile frame={piles.discard} count={view.discard} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={12} />
    </>
  )
}

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table is the colours of the settings: `surface` in the middle of the pool of light, `surfaceDark` at its edge and beyond
  const surface = useMemo(() => ({ color: theme.surfaceDark, light: { center: theme.surface, radius: POOL_RADIUS } }), [theme.surface, theme.surfaceDark])
  return (
    <Table camera={camera} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}
