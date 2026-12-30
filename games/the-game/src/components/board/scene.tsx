"use client"

import { handSize, type PlayerView, PILES, playableOn, START, valueOf } from "@the-game/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  AvatarGroup,
  boxShape,
  Burst,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardState,
  chairsOf,
  dropLit,
  effectiveState,
  gameCloth,
  HAND_ACTION_SETTINGS,
  HandAction,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Pile,
  PlayerSeat,
  PointsPop,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  TABLE_ICONS,
  TABLE_VIGNETTE,
  TagButton,
  type Touch,
  useDragState,
  useDropZones,
  useHandDrag,
  useLettering,
  useSettings,
  useUnplayable,
  useMatPicture,
  useViewport,
  Zone,
  type ZoneCard,
} from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { askSpot, DECK, DECK_LOOK, deckPose, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, MIDDLE, pileBox, pilePose, plateSettingsOf, startPose, wantSpot } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { RowLight } from "./rows"
import { CARD_SIZE, useFaces } from "./textures"

export type BoardAction = { type: "start" } | { type: "play"; card: number; pile: number } | { type: "endTurn" } | { type: "want"; pile: number; on: boolean }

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

/** The round button beside the hand, its words on a disc of clear white: large, and at one place whatever the hand holds */
const BUTTON = { ...HAND_ACTION_SETTINGS, depth: 0.42, gap: 0.17, margin: 0.06 }

/** The avatars over a pile, and the button that comes up over a row */
const WANT = { size: 0.58, room: 1.5 }
const ASK = { height: 0.54, room: 3 }

const dropId = (pile: number) => `pile-${pile}`

function World({ view, catalog, onAction, sending, timeline, playing, held }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { words } = catalog
  const { accent } = useSiteSettings().theme
  const lettering = useLettering()
  const { face, start, back } = useFaces(catalog)

  const meId = view.me?.id ?? null
  const ids = view.players.map(({ id }) => id)
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  const plates = plateSettingsOf(chairs)
  /** Before the first turn: whoever wants to begins */
  const starts = !held && view.phase === "start"
  const free = !!meId && !sending && !held
  const myTurn = free && view.phase === "playing" && view.activePlayerId === meId
  // The others say where they would like to play while somebody else plays, and before the first turn
  const canAsk = free && view.phase !== "over" && !myTurn && view.players.length > 1
  const wants = (id: string | null, pile: number) => view.players.find((player) => player.id === id)?.wants[pile] ?? false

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

  // The row the viewer pressed out of their turn: the button that tells the others comes up over it
  const [asking, setAsking] = useState<number | null>(null)
  if (asking !== null && !canAsk) setAsking(null)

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
      ...drag({ key: card, local: screen.local, scale: MIDDLE.scale, dropOn: goes.map(dropId), onDragStart: () => setPicked(card), onDrop: (target) => lay(card, Number(String(target).slice(-1))) }),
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

      {/* No edge in the hand: its cards are seen from the front, one a hair over the other */}
      {meId && (
        <CardLook body={CARD_BODY} motion={CARD_MOTION}>
          <ScreenHand settings={HAND_SETTINGS}>
            {(screen) => (
              <>
                <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, hovered === null ? -1 : hand.indexOf(hovered))} size={CARD_SIZE} cards={hand.map((card) => handCard(card, screen))} enter={screen.local(deck)} stagger={0.09} />
                {(starts || view.me?.canEnd) && (
                  <HandAction
                    view={screen}
                    count={handSize(ids.length, view.options.smallHands === true)}
                    card={CARD_SIZE}
                    hand={HAND_SETTINGS}
                    settings={BUTTON}
                    tone="neutral"
                    pale
                    icon={TABLE_ICONS.pass}
                    word={starts ? words.beginShort : words.endShort}
                    label={starts ? words.begin : words.endTurn}
                    disabled={starts ? !free : !myTurn}
                    onPress={() => onAction({ type: starts ? "start" : "endTurn" })}
                  />
                )}
              </>
            )}
          </ScreenHand>
        </CardLook>
      )}

      {/* The back of a card has a way up: the top one is turned to be read by the viewer */}
      <Pile frame={DECK} count={view.deck} size={CARD_SIZE} back={back} scale={MIDDLE.scale} {...DECK_LOOK} top={{ front: back }} label={view.phase !== "start"} />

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

      {/* A pile takes the card that is picked, or, while another player plays, a press that brings up the button to say one would like to play there */}
      {PILES.map((way, pile) => {
        const area = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: pileBox(pile) })
        const touch = touches[pile] ?? NO_TOUCH
        const takes = myTurn && fits.includes(pile)
        const lit = dropLit(dragState, dropId(pile), takes ? effectiveState("interactive", touch) : undefined)
        const mine = wants(meId, pile)
        const wanting = ids.filter((id) => wants(id, pile))
        // Ten back, the one move that gives the table room: it is seen on the pile it happened to
        const jump = playing && timeline.jump?.pile === pile ? timeline.jump : null
        const middle = { x: area.at.x, z: area.at.z }
        const name = fill(way === "up" ? words.pileUp : words.pileDown, { top: tops[pile]! })
        return (
          <group key={pile}>
            <Burst play={jump ? timeline.v : 0} at={middle} size={1} color={accent} delay={jump?.at ?? 0} />
            <PointsPop play={jump ? timeline.v : 0} text={way === "up" ? "−10" : "+10"} at={middle} height={0.9} delay={jump?.at ?? 0} />
            {lit && <RowLight pile={pile} lift={lit !== "interactive"} />}
            {(takes || canAsk) && (
              <Hotspot
                {...area}
                ariaLabel={fill(takes ? words.layOn : words.askPile, { pile: name })}
                onPress={() => (takes ? lay(picked!, pile) : setAsking((now) => (now === pile ? null : pile)))}
                onTouch={(now) => setTouches((all) => ({ ...all, [pile]: now }))}
              />
            )}
            {wanting.length > 0 && <AvatarGroup players={wanting} at={wantSpot(pile)} {...WANT} />}
            {asking === pile && (
              <TagButton
                at={askSpot(pile)}
                {...ASK}
                label={mine ? words.unwant : words.want}
                onPress={() => {
                  setAsking(null)
                  onAction({ type: "want", pile, on: !mine })
                }}
              />
            )}
          </group>
        )
      })}
    </>
  )
}

/** The cards of the game are black to their borders: a white edge, a pixel thin (the owner, 2026-12-30), tells one from the next in the draw pile and where they overlap */
const BODY = { ...CARD_BODY, thickness: 0.005, edge: "#f4f1ea" }

/** The light of the table: a fire's, that comes through a barred window at the left and lays its panes over the rows, with a few embers */
const LIGHT = lightOf({ place: "window", color: "#ffb066", strength: 0.75, shade: 0.34, size: 17, blur: 1, x: -0.6, z: -1.2, angle: -24, rays: 0.2, motes: "embers", count: 46, moteColor: "#ff9a4a" })

/** How much of the stains of the cards shows on the cloth: they are its matter, never brighter than a card (the owner, 2026-12-30) */
const STAINS = 0.22

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const { theme } = useSiteSettings()
  const stains = useMatPicture(props.catalog.motif)
  const surface = useMemo(() => gameCloth(theme.surface, stains && { kind: "picture", picture: stains, opacity: STAINS }), [theme.surface, stains])
  return (
    <Table camera={camera} surface={surface} vignette={TABLE_VIGNETTE} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
