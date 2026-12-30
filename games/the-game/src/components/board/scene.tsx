"use client"

import { type PlayerView, PILES, playableOn, type Signal, SIGNALS, START, valueOf } from "@the-game/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { useSkin } from "@pbgo/core/components/skin-provider"
import {
  boxShape,
  Burst,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardState,
  chairsOf,
  dropLit,
  effectiveState,
  FloorButton,
  gameCloth,
  HandAction,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Picture,
  Pile,
  PlayerSeat,
  PointsPop,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Stamp,
  Table,
  TABLE_VIGNETTE,
  type Touch,
  useDragState,
  useDropZones,
  useHandDrag,
  useLettering,
  useSettings,
  useUnplayable,
  tableMotif,
  useMatPicture,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { DECK, deckPose, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, markSpot, MIDDLE, pileBox, pilePose, plateSettingsOf, startPose } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, signalFace, useFaces } from "./textures"

export type BoardAction = { type: "start" } | { type: "play"; card: number; pile: number } | { type: "endTurn" } | { type: "signal"; pile: number; signal: Signal | null }

export type SceneProps = {
  view: PlayerView
  catalog: ClientCatalog
  onAction: (action: BoardAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`useMoveClock`) */
  playing: boolean
  held?: boolean
  onLoaded?: () => void
}

/** The icon of the end of a turn: a check, on the 24 by 24 grid of the platform's icons */
const DONE = ["m5 12.5 4.5 4.5L19 7.5"]

const dropId = (pile: number) => `pile-${pile}`

/** What a press on a pile says next: leave it alone, then no big step, then nothing */
const nextSignal = (now: Signal | null): Signal | null => SIGNALS[now === null ? 0 : SIGNALS.indexOf(now) + 1] ?? null

function World({ view, catalog, onAction, sending, timeline, playing, held }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { words } = catalog
  const { playerColors } = useSkin()
  const { nickname } = useGame<PlayerView>()
  const { accent } = useSiteSettings().theme
  const lettering = useLettering()
  const { face, start, back } = useFaces(catalog)

  const meId = view.me?.id ?? null
  const ids = view.players.map(({ id }) => id)
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  const plates = plateSettingsOf(chairs)
  const free = !!meId && !sending && !held
  const myTurn = free && view.phase === "playing" && view.activePlayerId === meId
  // The others say what they ask of a pile while somebody else plays, and before the first turn
  const canMark = free && view.phase !== "over" && !myTurn && view.players.length > 1
  const colorOf = (id: string) => playerColors[ids.indexOf(id) % playerColors.length]!

  const hand = held ? [] : [...(view.me?.hand ?? [])].sort((a, b) => a - b)
  const tops = view.piles.map(({ top }, pile) => (top === null ? START[PILES[pile]!] : valueOf(top)))

  // The card the viewer has picked: a click on a card of the hand picks it, a click on a pile lays it there; or it is dragged onto the pile
  const [picked, setPicked] = useState<number | null>(null)
  if (picked !== null && (!myTurn || !hand.includes(picked))) setPicked(null)
  const fits = picked === null ? [] : playableOn(picked, tops)
  const lay = (card: number, pile: number) => {
    setPicked(null)
    onAction({ type: "play", card, pile })
  }

  const [hovered, setHovered] = useState<number | null>(null)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  useDropZones(myTurn ? PILES.map((_, pile) => ({ id: dropId(pile), shape: boxShape(pileBox(pile)) })) : [])
  const handCard = (card: number, screen: ScreenHandView): ZoneCard => {
    const goes = playableOn(card, tops)
    const state: CardState = !myTurn ? "base" : picked === card ? "selected" : shown(goes.length > 0 ? "interactive" : "disabled")
    const onHover = (over: boolean) => setHovered((current) => (over ? card : current === card ? null : current))
    const base = { key: card, id: card, front: face(card), back, state, onHover }
    if (!myTurn || goes.length === 0) return base
    return {
      ...base,
      onPress: () => setPicked((now) => (now === card ? null : card)),
      ariaLabel: fill(words.pick, { value: valueOf(card) }),
      ...drag({ key: card, local: screen.local, scale: MIDDLE.pile.scale, dropOn: goes.map(dropId), onDragStart: () => setPicked(card), onDrop: (target) => lay(card, Number(String(target).slice(-1))) }),
    }
  }

  const [touches, setTouches] = useState<Record<number, Touch>>({})
  const deck = deckPose()
  const entering = held ? undefined : deck

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        return (
          <group key={player.id}>
            <PlayerSeat id={player.id} frame={line.seat} above={line.hand} plate={line.plate} settings={plates} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            {player.id !== meId && <HeldHand count={held ? 0 : player.cardCount} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.07 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, hovered === null ? -1 : hand.indexOf(hovered))} size={CARD_SIZE} cards={hand.map((card) => handCard(card, screen))} enter={screen.local(deck)} stagger={0.09} />
              {view.me?.canEnd && <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} tone="primary" icon={DONE} label={words.endTurn} disabled={!myTurn} onPress={() => onAction({ type: "endTurn" })} />}
            </>
          )}
        </ScreenHand>
      )}

      {/* The back of a card has a way up: the top one is turned to be read by the viewer */}
      <Pile frame={DECK} count={view.deck} size={CARD_SIZE} back={back} scale={MIDDLE.pile.scale} top={{ front: back }} label={view.phase !== "start"} />

      {/* The four start cards, then the pile of each row: its top card and the one it covers, so that a card lands on another */}
      <Zone layout={PILES.map((_, pile) => startPose(pile))} size={CARD_SIZE} cards={PILES.map((way, pile): ZoneCard => ({ key: `start-${pile}`, front: start(way), back }))} />
      {view.piles.map(({ top, under }, pile) => {
        const cards = [under, top].filter((card) => card !== null)
        return (
          <Zone
            key={pile}
            layout={cards.map((card) => pilePose(pile, card, card !== top))}
            size={CARD_SIZE}
            cards={cards.map((card): ZoneCard => {
              const move = playing && card === top ? timeline.laid.get(card) : undefined
              const line = move && move.by !== meId ? placed.get(move.by) : undefined
              const count = view.players.find(({ id }) => id === move?.by)?.cardCount ?? 0
              return { key: card, id: card, front: face(card), back, ...(line ? { from: { ...heldFrom(line.seat, count + 1, chairs), delay: move!.delay } } : {}) }
            })}
          />
        )
      })}

      {/* A pile takes the card that is picked, or, while another player plays, a mark: leave it alone, no big step */}
      {PILES.map((way, pile) => {
        const area = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: pileBox(pile) })
        const touch = touches[pile] ?? NO_TOUCH
        const takes = myTurn && fits.includes(pile)
        const lit = dropLit(dragState, dropId(pile), takes ? effectiveState("interactive", touch) : undefined)
        const mine = view.players.find(({ id }) => id === meId)?.signals[pile] ?? null
        const next = nextSignal(mine)
        const asked = view.players.flatMap(({ id, signals }) => (signals[pile] ? [{ id, signal: signals[pile] }] : []))
        // The mark one may lay is shown on every pile, faint, so that a player knows they can: a phone has no pointer to find it with
        const preview = canMark && mine === null
        const marks = [...asked, ...(preview ? [{ id: meId!, signal: SIGNALS[0] as Signal, faint: true }] : [])]
        // Ten back, the one move that gives the table room: it is seen on the pile it happened to
        const jump = playing && timeline.jump?.pile === pile ? timeline.jump : null
        const middle = { x: area.at.x, z: area.at.z }
        const name = fill(way === "up" ? words.pileUp : words.pileDown, { top: tops[pile]! })
        return (
          <group key={pile}>
            <Burst play={jump ? timeline.v : 0} at={middle} size={1} color={accent} delay={jump?.at ?? 0} />
            <PointsPop play={jump ? timeline.v : 0} text={way === "up" ? "−10" : "+10"} at={middle} height={0.9} delay={jump?.at ?? 0} />
            {lit && <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={lit} />}
            {(takes || canMark) && (
              <Hotspot
                {...area}
                ariaLabel={takes ? fill(words.layOn, { pile: name }) : next === null ? fill(words.unmark, { pile: name }) : `${next === "leave" ? words.signalLeave : words.signalSmall} (${name})`}
                onPress={() => (takes ? lay(picked!, pile) : onAction({ type: "signal", pile, signal: next }))}
                onTouch={(now) => setTouches((all) => ({ ...all, [pile]: now }))}
              />
            )}
            {marks.map((mark, i) => {
              const { x, z } = markSpot(pile, i, marks.length)
              const faint = "faint" in mark
              return (
                <group key={`${mark.id}-${mark.signal}-${faint}`} position={[x, 0.06 + i * 0.002, z]} name={nickname(mark.id)}>
                  <Stamp entering={!faint}>
                    <Picture texture={signalFace(mark.signal, colorOf(mark.id))} width={MIDDLE.marks.size} order={20 + i} opacity={faint ? (touch.hovered || touch.focused ? 0.75 : 0.3) : 1} />
                  </Stamp>
                </group>
              )
            })}
          </group>
        )
      })}

      {/* Before the first turn: whoever wants to begins */}
      {free && view.phase === "start" && <FloorButton at={{ x: 0, z: MIDDLE.begin.z }} width={MIDDLE.begin.width} depth={MIDDLE.begin.depth} label={words.begin} labelHeight={0.27} onPress={() => onAction({ type: "start" })} />}
    </>
  )
}

/** The light of the table: a fire at the right of the viewer, its embers over the table */
const LIGHT = lightOf({ place: "hearth", color: "#ff9a55", strength: 0.4, shade: 0.3, x: 11, z: 8, count: 60 })

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const { theme } = useSiteSettings()
  const picture = useMatPicture(props.catalog.motif)
  const surface = useMemo(() => gameCloth(theme.surface, tableMotif(picture)), [theme.surface, picture])
  return (
    <Table camera={camera} surface={surface} vignette={TABLE_VIGNETTE} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
