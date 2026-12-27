"use client"

import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  type Ambience,
  AMBIENCES,
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardState,
  chairsOf,
  Counter,
  dropLit,
  effectiveState,
  gameCloth,
  HandAction,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  onTable,
  Piece,
  PlayerSeat,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  TABLE_VIGNETTE,
  tableMotif,
  type Touch,
  useDragState,
  useDropZones,
  useHandDrag,
  useLettering,
  useMatPicture,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { type Disc, DISC_TYPES, type DiscType, type PlayerView } from "@skull/engine"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { discName } from "../../lib/disc-name"
import { fill, type Vocabulary } from "../../lib/words"
import { cameraFor } from "./camera"
import { choicePose, DISC, discPose, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, type Line, lines, MAT, matSpot, MIDDLE, PASS_SETTINGS, plateSettingsOf } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { MAT_MODEL, usePictures } from "./textures"

export type BoardAction = { type: "place"; disc: number } | { type: "pass" } | { type: "flip"; owner: string } | { type: "discard"; disc: DiscType } | { type: "starter"; starter: string }

export type SceneProps = {
  view: PlayerView
  catalog: ClientCatalog
  onAction: (action: BoardAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come, and it is still playing out (`useMoveClock`) */
  playing: boolean
  busy: boolean
  held?: boolean
  onLoaded?: () => void
}

const MAT_DROP = "mat"

type Target = { label: string; onPress: () => void }

/** A mat that can be pressed: the light round it, and the press */
function OpenMat({ line, label, onPress }: { line: Line } & Target) {
  const [touch, setTouch] = useState<Touch>(NO_TOUCH)
  return (
    <>
      <MatGlow line={line} state={effectiveState("interactive", touch)} />
      <Hotspot {...hotspotOf({ frame: line.seat, box: line.mat })} ariaLabel={label} onPress={onPress} onTouch={setTouch} />
    </>
  )
}

const MatGlow = ({ line, state }: { line: Line; state: CardState }) => <ZoneGlow size={{ width: MAT.size, depth: MAT.size }} frame={matSpot(line)} state={state} />

/** What a player last said, under their name */
function statusOf(player: PlayerView["players"][number], view: PlayerView, words: Vocabulary): string | undefined {
  if (player.out) return words.statusOut
  if (player.passed) return words.statusPassed
  return view.bid?.playerId === player.id ? fill(words.statusBid, { count: view.bid.amount }) : undefined
}

function World({ view, catalog, onAction, sending, timeline, playing, busy, held }: SceneProps) {
  const pictures = usePictures(catalog)
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 3 })
  const { words } = catalog
  const { nickname, color } = useGame()
  const lettering = useLettering()
  const meId = view.me?.id ?? null
  const mySeat = view.players.findIndex(({ id }) => id === meId)
  const ids = view.players.map(({ id }) => id)
  const placed = lines(ids, meId)
  const plates = plateSettingsOf(chairsOf(ids.length, meId !== null))
  const moves = sending || held ? null : view.moves
  // A challenge is turned over disc by disc: the next one waits until the last one has been seen
  const settled = busy ? null : moves

  // The disc of the hand picked, until the mat is pressed; a pick that can no longer be laid is dropped
  const hand = view.me?.hand ?? []
  const [picked, setPicked] = useState<number | null>(null)
  const choice = moves?.place && hand.some(({ id }) => id === picked) ? picked : null
  if (choice === null && picked !== null) setPicked(null)
  const place = (disc: number) => {
    setPicked(null)
    onAction({ type: "place", disc })
  }

  const myLine = meId ? placed.get(meId)! : null
  const drag = useHandDrag()
  const dragState = useDragState()
  useDropZones(myLine && moves?.place ? [{ id: MAT_DROP, shape: boxShape(myLine.mat, myLine.seat) }] : [])
  const matLit = moves?.place ? dropLit(dragState, MAT_DROP, undefined) : undefined

  /** What pressing the mat of a player does now */
  const targetOf = (id: string): Target | null => {
    if (id === meId && choice !== null) return { label: words.yourMat, onPress: () => place(choice) }
    if (settled?.flip.includes(id)) return { label: fill(words.flipOf, { name: nickname(id) }), onPress: () => onAction({ type: "flip", owner: id }) }
    if (settled?.starter.includes(id)) return { label: fill(words.starterIs, { name: nickname(id) }), onPress: () => onAction({ type: "starter", starter: id }) }
    return null
  }

  // A round begins: every hand is taken back from its mat
  const dealing = playing && timeline.dealt
  const fromMat = (line: Line) => {
    const { x, z } = matSpot(line)
    return onTable(x, z, { y: 0.2, face: "down" })
  }

  const handDisc = ({ id, type }: Disc, screen: ScreenHandView): ZoneCard => {
    const base = { key: id, id, front: pictures.disc(mySeat, type), back: pictures.disc(mySeat, "back"), ariaLabel: discName(words, type) }
    if (!moves?.place) return { ...base, state: "base" }
    return {
      ...base,
      state: id === choice ? "selected" : "interactive",
      onPress: () => setPicked(id === choice ? null : id),
      ...drag({ key: id, local: screen.local, scale: 1, dropOn: [MAT_DROP], group: { hand: hand.map((disc) => disc.id), picked: [id] }, onDragStart: () => setPicked(id), onDrop: (target) => target === MAT_DROP && place(id) }),
    }
  }

  return (
    <>
      {view.players.map((player, seat) => {
        const line = placed.get(player.id)!
        const target = targetOf(player.id)
        const viewer = player.id === meId
        const back = pictures.disc(seat, "back")
        const up = player.stack.filter(({ type }) => type !== null).length
        const mine = new Map(viewer ? view.me!.stack.map(({ id, type }) => [id, type]) : [])
        const arriving = playing && !viewer && timeline.placed.has(player.id) ? heldFrom(line.seat, player.inHand + 1) : undefined
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.mat}
              plate={line.plate}
              settings={plates}
              status={statusOf(player, view, words)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            <Piece id={`mat-${player.id}`} model={MAT_MODEL} size={MAT.size} at={matSpot(line)} color={pictures.color(seat)} faces={pictures.mat(seat)} face={player.wins > 0 ? "bottom" : "top"} opacity={player.out ? 0.35 : 1} />
            <Zone
              layout={player.stack.map((_, at) => discPose(line, at, player.stack.length, up))}
              size={DISC}
              cards={player.stack.map(({ id, type }, at) => {
                const known = type ?? mine.get(id)
                return { key: id, id, front: known ? pictures.disc(seat, known) : back, back, shadow: false, ...(type === "skull" ? { state: "selected" as const } : {}), ...(arriving && at === player.stack.length - 1 ? { from: arriving } : {}) }
              })}
            />
            {!viewer && <HeldHand count={player.inHand} frame={line.seat} layout={(n) => heldLayout(n, line.seat)} size={DISC} back={back} {...(dealing ? { enter: fromMat(line), stagger: 0.05 } : {})} shadow={heldShadowOf()} />}
            {target ? <OpenMat line={line} {...target} /> : viewer && matLit && <MatGlow line={line} state={matLit} />}
          </group>
        )
      })}

      {/* The number of the bidding, in the colour of who named it; during the challenge, the discs turned over of the ones to find */}
      {view.bid && (
        <Counter
          key={view.stage === "challenge" ? "challenge" : "bid"}
          value={view.stage === "challenge" ? view.flipped : view.bid.amount}
          at={{ x: 0, z: MIDDLE.z }}
          height={MIDDLE.number}
          style={{ color: color(view.bid.playerId), weight: lettering.weight }}
          change={false}
          format={(value) => (view.stage === "challenge" ? `${value}/${view.bid!.amount}` : String(value))}
        />
      )}

      {/* The challenger turned their own skull over: a flower or the skull goes */}
      {settled?.discard && (
        <Zone layout={DISC_TYPES.map((_, i) => choicePose(i))} size={DISC} cards={DISC_TYPES.map((type) => ({ key: type, front: pictures.disc(mySeat, type), back: pictures.disc(mySeat, "back"), state: "interactive" as const, ariaLabel: fill(words.loseDisc, { disc: discName(words, type) }), onPress: () => onAction({ type: "discard", disc: type }) }))} />
      )}

      {myLine && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, DISC, HAND_SETTINGS, hand.findIndex(({ id }) => id === choice))} size={DISC} {...(dealing ? { enter: screen.local(fromMat(myLine)), stagger: 0.06 } : {})} cards={hand.map((disc) => handDisc(disc, screen))} />
              {moves?.pass && <HandAction view={screen} count={Math.max(1, hand.length)} card={DISC} hand={HAND_SETTINGS} settings={PASS_SETTINGS} label={words.pass} onPress={() => onAction({ type: "pass" })} />}
            </>
          )}
        </ScreenHand>
      )}
    </>
  )
}

/** The light of the table: a warm lamp over the players, with dust in it */
const LIGHT: Ambience = { ...AMBIENCES.lamp, color: "#ffe3c4", strength: 0.16, shade: 0.45, rays: 0.35, size: 38, x: 4, z: 5, motes: "dust", count: 300, glow: 1, moteSize: 1.2 }

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const { theme } = useSiteSettings()
  const picture = useMatPicture(props.catalog.motifUrl)
  const surface = useMemo(() => gameCloth(theme.surface, tableMotif(picture)), [theme.surface, picture])
  return (
    <Table camera={camera} surface={surface} vignette={TABLE_VIGNETTE} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
