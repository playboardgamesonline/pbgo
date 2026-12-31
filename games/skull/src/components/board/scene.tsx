"use client"

import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  type Ambience,
  AMBIENCES,
  Aura,
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardState,
  chairsOf,
  choiceGlow,
  circleShape,
  CLEAN_ZONE,
  Counter,
  dropLit,
  effectiveState,
  gameCloth,
  HeldHand,
  Hotspot,
  hotspotOf,
  IconButton,
  NO_TOUCH,
  onTable,
  Piece,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Sinkhole,
  Table,
  TABLE_ICONS,
  TABLE_VIGNETTE,
  tableMotif,
  type Touch,
  useCardBlooms,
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
import type { Disc, DiscType, PlayerView } from "@skull/engine"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { discName } from "../../lib/disc-name"
import { fill, type Vocabulary } from "../../lib/words"
import { cameraFor } from "./camera"
import { DISC, discardPose, discPose, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, type Line, lines, MAT, matSpot, MIDDLE, plateSettingsOf } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { MAT_MODEL, usePictures } from "./textures"

export type BoardAction = { type: "place"; disc: number } | { type: "pass" } | { type: "flip"; owner: string } | { type: "discard"; disc: number } | { type: "starter"; starter: string }

export type SceneProps = {
  view: PlayerView
  catalog: ClientCatalog
  onAction: (action: BoardAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** The disc laid or given up by the move on its way */
  sent: number | null
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come, and it is still playing out (`useMoveClock`) */
  playing: boolean
  busy: boolean
  held?: boolean
  onLoaded?: () => void
}

const MAT_DROP = "mat"
const DISCARD_DROP = "discard"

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

/** The round place in the middle where a challenger discards the disc they lose: wider than a disc, with a cross in it. It is pressed once a disc is picked */
function DiscardZone({ lit, press }: { lit: CardState | undefined; press: Target | null }) {
  const [touch, setTouch] = useState<Touch>(NO_TOUCH)
  const blooms = useCardBlooms()
  const { color } = blooms.interactive
  const state = press ? effectiveState("interactive", touch) : lit
  const side = MIDDLE.discard
  return (
    <>
      <Aura size={{ width: side, depth: side }} frame={{ x: 0, z: MIDDLE.z }} strength={state ? choiceGlow(state) : 0.6} color={color} look={{ ...CLEAN_ZONE, radius: side / 2 }} />
      <IconButton at={{ x: 0, z: MIDDLE.z }} size={MIDDLE.cross} icon={TABLE_ICONS.pass} ariaLabel="" />
      {press && <Hotspot at={{ x: 0, z: MIDDLE.z }} width={side} depth={side} ariaLabel={press.label} onPress={press.onPress} onTouch={setTouch} />}
    </>
  )
}

const MatGlow = ({ line, state }: { line: Line; state: CardState }) => <ZoneGlow size={{ width: MAT.size, depth: MAT.size }} frame={matSpot(line)} state={state} />

/** How many of the `seconds` of the last move have passed: none as it comes, and all of them once it has played out (`waits` is false), as on a table that is opened later */
function usePassed(v: number, seconds: readonly number[], waits: boolean): number {
  const [seen, setSeen] = useState({ v: 0, passed: 0 })
  useEffect(() => {
    if (!waits) return
    const timers = seconds.map((second, i) => setTimeout(() => setSeen({ v, passed: i + 1 }), second * 1000))
    return () => timers.forEach((timer) => clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a move is timed once, when it comes: a new answer about the same move gives a new timeline and must not start it again
  }, [v, waits])
  return !waits ? seconds.length : seen.v === v ? seen.passed : 0
}

/** A challenge just won: its winner takes their discs back, then turns their mat over */
function useWon({ v, won }: Timeline, waits: boolean): { taken: boolean; turned: boolean } {
  const passed = usePassed(v, won ? [won.take, won.turn] : [], waits)
  return { taken: !!won && passed > 0, turned: !!won && passed > 1 }
}

/** A disc just lost: `none` while the skull is looked at, `back` once its player holds all their discs again, `middle` as one of them lies in the middle, `sinking` as the table swallows it, `gone` after */
const LOST_STEPS = ["none", "back", "middle", "sinking", "gone"] as const
function useLost({ v, lost }: Timeline, waits: boolean): (typeof LOST_STEPS)[number] {
  const passed = usePassed(v, lost ? [lost.back, lost.leave, lost.sink, lost.gone] : [], waits)
  // The one who chose held all their discs already, and the disc is in the middle as the move comes
  return LOST_STEPS[lost ? Math.max(passed, lost.chosen ? 2 : 0) : 0]!
}

/** A disc nobody saw, on the mat of a player who has just lost it: it has no id to tell */
const UNSEEN = -1

/** What a player last said, under their name */
function statusOf(player: PlayerView["players"][number], out: boolean, view: PlayerView, words: Vocabulary): string | undefined {
  if (out) return words.statusOut
  if (player.passed) return words.statusPassed
  return view.bid?.playerId === player.id ? fill(words.statusBid, { count: view.bid.amount }) : undefined
}

function World({ view, catalog, onAction, sending, sent, timeline, playing, busy, held }: SceneProps) {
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

  const { taken, turned } = useWon(timeline, playing && busy)
  const winner = timeline.won?.playerId ?? null

  // A challenger who lost takes all their discs back: they choose one after their own skull, and another player's takes one from them
  const loss = timeline.lost
  const lostStep = useLost(timeline, playing && busy)
  const losing = view.stage === "discard" ? (busy && playing ? null : view.activeId) : loss && lostStep !== "none" ? loss.playerId : null
  const { theme } = useSiteSettings()
  /** The player holds all their discs again before the round is over */
  const holdsAll = (id: string) => id === losing || (taken && id === winner)

  // The viewer who holds all their discs when the next round begins has nothing to take back from the mat
  const [heldRound, setHeldRound] = useState(0)
  if (meId !== null && holdsAll(meId) && heldRound !== view.round) setHeldRound(view.round)

  // The disc of the hand picked, dragged or waiting for the middle to be pressed; a pick that can no longer be laid is dropped
  const mine = view.me ? [...view.me.hand, ...view.me.stack] : []
  const lost = losing === meId && lostStep !== "back" ? (view.me?.lost ?? null) : null
  // The disc on its way to the server is where it was sent already, and comes back to the hand if the move is refused
  const leaving = mine.find(({ id }) => id === sent)
  const laying = leaving && view.stage !== "discard" ? leaving : undefined
  const dropped = view.stage === "discard" ? (leaving ?? null) : lost
  const heldDiscs = meId !== null && holdsAll(meId) ? mine.filter(({ id }) => id !== lost?.id).sort((a, b) => Number(a.type === "skull") - Number(b.type === "skull")) : (view.me?.hand ?? [])
  const hand = heldDiscs.filter(({ id }) => id !== leaving?.id)
  const discarding = !!settled?.discard
  const picking = !!moves?.place || discarding
  const [picked, setPicked] = useState<number | null>(null)
  const chosen = picking ? hand.find(({ id }) => id === picked) : undefined
  const choice = chosen?.id ?? null
  if (choice === null && picked !== null) setPicked(null)
  const place = (disc: number) => {
    setPicked(null)
    onAction({ type: "place", disc })
  }
  const discard = (disc: number) => {
    setPicked(null)
    onAction({ type: "discard", disc })
  }

  const myLine = meId ? placed.get(meId)! : null
  const drag = useHandDrag()
  const dragState = useDragState()
  useDropZones([
    ...(myLine && moves?.place ? [{ id: MAT_DROP, shape: boxShape(myLine.mat, myLine.seat) }] : []),
    ...(discarding ? [{ id: DISCARD_DROP, shape: circleShape(0, MIDDLE.z, MIDDLE.discard / 2) }] : []),
  ])
  const matLit = moves?.place ? dropLit(dragState, MAT_DROP, undefined) : undefined

  /** What pressing the mat of a player does now */
  const targetOf = (id: string): Target | null => {
    if (id === meId && moves?.place && choice !== null) return { label: words.yourMat, onPress: () => place(choice) }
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
    if (!picking) return { ...base, state: "base" }
    return {
      ...base,
      state: id === choice ? "selected" : "interactive",
      // A press lays the disc at once; the one to give up is picked first, then sent to the middle, since it never comes back
      onPress: () => (discarding ? setPicked(id === choice ? null : id) : place(id)),
      ...drag({ key: id, local: screen.local, scale: 1, dropOn: [discarding ? DISCARD_DROP : MAT_DROP], onDragStart: () => setPicked(id), onDrop: () => (discarding ? discard(id) : place(id)) }),
    }
  }

  /** The disc lost, face down in the middle: the viewer's own as they send it there, then anybody's until the table swallows it */
  const middleDisc = (): { id: number; type: DiscType | null; from?: Pose } | null => {
    if (view.stage === "discard") return dropped
    if (!loss || lostStep !== "middle") return null
    const line = placed.get(loss.playerId)!
    if (loss.last) return { id: loss.last.id ?? UNSEEN, type: loss.last.id === null ? null : "skull", from: discPose(line, 0, 1, loss.last.id === null ? 0 : 1) }
    if (dropped) return dropped
    return { id: UNSEEN, type: null, ...(playing ? { from: heldFrom(line.seat, view.players.find(({ id }) => id === loss.playerId)!.discs + 1) } : {}) }
  }
  const inMiddle = middleDisc()

  return (
    <>
      {view.players.map((player, seat) => {
        const line = placed.get(player.id)!
        const target = targetOf(player.id)
        const viewer = player.id === meId
        const back = pictures.disc(seat, "back")
        const won = player.id === winner
        // The last disc of a player lies on their mat until it leaves for the middle, and they are out once it is gone
        const goes = loss?.playerId === player.id && lostStep !== "gone" ? loss : null
        const out = player.out && !goes
        const last = goes?.last && (lostStep === "none" || lostStep === "back") ? goes.last : null
        const stack: { id: number; type: DiscType | null }[] = last ? [{ id: last.id ?? UNSEEN, type: last.id === null ? null : "skull" }] : holdsAll(player.id) ? [] : viewer && laying && !player.stack.some(({ id }) => id === laying.id) ? [...player.stack, { id: laying.id, type: null }] : player.stack
        const flowered = player.wins > (won && !turned ? 1 : 0)
        const up = stack.filter(({ type }) => type !== null).length
        const known = new Map(viewer ? mine.map(({ id, type }) => [id, type]) : [])
        const arriving = playing && !viewer && timeline.placed.has(player.id) ? heldFrom(line.seat, player.inHand + 1) : undefined
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.mat}
              plate={line.plate}
              settings={plates}
              status={statusOf(player, out, view, words)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            <Piece id={`mat-${player.id}`} model={MAT_MODEL} size={MAT.size} at={matSpot(line)} color={pictures.color(seat)} faces={pictures.mat(seat)} face={flowered ? "bottom" : "top"} opacity={out ? 0.35 : 1} />
            <Zone
              layout={stack.map((_, at) => discPose(line, at, stack.length, up))}
              size={DISC}
              cards={stack.map(({ id, type }, at) => {
                const face = type ?? known.get(id)
                return { key: id, id, front: face ? pictures.disc(seat, face) : back, back, shadow: false, ...(type === "skull" ? { state: "selected" as const } : {}), ...(arriving && at === stack.length - 1 ? { from: arriving } : {}) }
              })}
            />
            {!viewer && <HeldHand count={holdsAll(player.id) ? player.discs + (goes && !goes.last && lostStep === "back" ? 1 : 0) : player.inHand} frame={line.seat} layout={(n) => heldLayout(n, line.seat)} size={DISC} back={back} {...(dealing || holdsAll(player.id) ? { enter: fromMat(line), stagger: 0.05 } : {})} shadow={heldShadowOf()} />}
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

      {/* The challenger turned their own skull over: the disc they pick goes to the middle, face down */}
      {discarding && <DiscardZone lit={dropLit(dragState, DISCARD_DROP, undefined)} press={chosen ? { label: fill(words.loseDisc, { disc: discName(words, chosen.type) }), onPress: () => discard(chosen.id) } : null} />}
      {inMiddle && (
        <Zone
          layout={[discardPose()]}
          size={DISC}
          cards={[{ key: inMiddle.id, id: inMiddle.id, front: inMiddle.type ? pictures.disc(ids.indexOf(losing!), inMiddle.type) : pictures.disc(ids.indexOf(losing!), "back"), back: pictures.disc(ids.indexOf(losing!), "back"), ...(inMiddle.from ? { from: inMiddle.from } : {}) }]}
        />
      )}
      {/* Then the table opens under it and closes over it: it has left the game */}
      {loss && lostStep === "sinking" && <Sinkhole play={timeline.v} at={{ x: 0, z: MIDDLE.z }} picture={pictures.disc(ids.indexOf(loss.playerId), "back")} size={DISC} color={theme.surface} />}

      {myLine && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <Zone layout={screenHandLayout(hand.length, screen, DISC, HAND_SETTINGS, hand.findIndex(({ id }) => id === choice))} size={DISC} {...(dealing && heldRound !== view.round - 1 ? { enter: screen.local(fromMat(myLine)), stagger: 0.06 } : {})} cards={hand.map((disc) => handDisc(disc, screen))} />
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
