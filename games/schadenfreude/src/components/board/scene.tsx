"use client"

import { type Card, cardOf, type CardId, handSizeFor, type PlayerView, SUITS } from "@schadenfreude/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  chairsOf,
  dropLit,
  effectiveState,
  gameCloth,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Pile,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  TABLE_VIGNETTE,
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
  ZoneGlow,
} from "@pbgo/table"
import { textureOf } from "./motif"
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import type { Texture } from "three"
import type { Pictures } from "../../lib/catalog"
import { figure, fill, nameOf, signed, type Words } from "../../lib/words"
import { cameraFor } from "./camera"
import { aidPose, cardScaleOf, dealtFrom, discardPose, discardSpot, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, pilePoses, plateSettingsOf, trackBox, trickBox, trickPose } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Stage, stageAt, type Timeline } from "./pacing"
import { ScoreTrack } from "./score-track"
import { shownAt } from "./taken"
import { AID_SIZE, CARD_SIZE, useAids, useFaces } from "./textures"

/** The zone of the trick, where a card of the hand is let go to play it */
const TRICK_DROP = "trick"

export type SceneProps = {
  view: PlayerView
  words: Words
  pictures: Pictures
  onPlay: (card: CardId) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** The card picked before the viewer's turn, which is played by itself when it comes, and the press that picks one or puts it back */
  ahead: CardId | null
  onAhead: (card: CardId) => void
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`playing` of `useMoveClock`), and it is still playing out (`busy`) */
  playing: boolean
  busy: boolean
  /** The start screen is up: the camera's entrance and the opening deal wait for it to go (`held` of the shared `Table`) */
  held?: boolean
  onLoaded?: () => void
}

/** The viewer's hand as they hold it: suit by suit, each from the lowest value, then the Jesters */
const rankOf = (card: Card) => (card.suit === null ? SUITS.length : SUITS.indexOf(card.suit)) * 100 + card.value
const sortedHand = (hand: readonly Card[]) => [...hand].sort((a, b) => rankOf(a) - rankOf(b))

/** The stage of the trick that was just taken. Known in the very render that brings the move (`read`), then told by a clock */
function useStage(timeline: Timeline | null): Stage {
  const [told, setTold] = useState<{ v: number; stage: Stage }>({ v: 0, stage: "done" })
  const v = timeline?.v ?? 0
  const taking = timeline?.taking ?? null
  useEffect(() => {
    if (!taking) return
    const timers = [taking.gatherAt, taking.leaveAt].map((second) => setTimeout(() => setTold({ v, stage: stageAt(taking, second) }), second * 1000))
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a move is timed once, when it comes: the same move read again must not start its clock again
  }, [v])
  if (!taking) return "done"
  return told.v === v ? told.stage : stageAt(taking, 0)
}

/** Whether the points of the round that the last move ended are counted yet: known in the render that brings the move, then told by a clock */
function useCounted(timeline: Timeline | null): boolean {
  const [told, setTold] = useState(0)
  const v = timeline?.v ?? 0
  const at = timeline?.scoredAt ?? null
  useEffect(() => {
    if (at === null) return
    const timer = setTimeout(() => setTold(v), at * 1000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a move is timed once, when it comes: the same move read again must not start its clock again
  }, [v])
  return at === null || told === v
}

function World({ view, words, pictures, onPlay, sending, ahead, onAhead, timeline: told, playing, busy, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const lettering = useLettering()
  const { face: faceTexture, back } = useFaces(words, pictures)
  const aidTexture = useAids(pictures.aids)
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const placed = lines(ids, meId)
  const players = view.players.length
  const chairs = chairsOf(players, meId !== null)
  const scale = cardScaleOf(chairs)
  const plates = plateSettingsOf(chairs)
  const { phase } = view
  // What the last move did, while it is one this board watched come: a table that was opened or reloaded is drawn as it is
  const timeline = playing && busy ? told : null
  const stage = useStage(timeline)
  const counted = useCounted(timeline)
  // The total of each player as the table shows it, in seat order: the plates and the markers of the score track
  const totals = view.players.map((player, seat) => (counted ? player.total : (view.sheet.at(-2)?.totals[seat] ?? 0)))
  const shown = shownAt(view, stage, cardOf)
  const dealing = playing && told.dealt
  const beforeDeal = dealing && !!onStartScreen
  const entering = dealing && !onStartScreen ? dealtFrom(chairs) : undefined
  const myTurn = phase.kind === "play" && !!meId && phase.player === meId && !sending
  const canAhead = phase.kind === "play" && !!meId && phase.player !== meId && !sending && !view.trick.some((play) => play.playerId === meId)

  // The card the viewer has picked: a click on a card of the hand picks it (it rises a little), and a click on the trick plays it; or the card is dragged onto the trick
  const [picked, setPicked] = useState<CardId | null>(null)
  const hand = beforeDeal ? [] : sortedHand(view.me?.hand ?? [])
  const playable = new Set(view.me?.playable ?? [])
  if (picked !== null && (!myTurn || !playable.has(picked))) setPicked(null)
  const play = (card: CardId) => {
    setPicked(null)
    onPlay(card)
  }

  // A card lying on the table is held up in 3D by a click, to be read, and laid back by another; a card of the hand only rises
  const [focus, setFocus] = useState<{ id: string; front: Texture; aid?: boolean } | null>(null)
  const lying = (card: Card): Pick<ZoneCard, "key" | "id" | "front" | "back" | "hidden" | "ariaLabel"> & { onPress: () => void } => {
    const front = faceTexture(card)
    return { key: card.id, id: card.id, front, back, ...(focus?.id === card.id ? { hidden: true } : {}), ariaLabel: nameOf(card, words), onPress: () => setFocus((now) => (now?.id === card.id ? null : { id: card.id, front })) }
  }

  // The reference card in front of each player, in the colour of their marker: read the same way
  const aidCard = (playerId: string, seat: number): ZoneCard => {
    const id = `aid:${playerId}`
    const front = aidTexture(seat)
    return { key: id, id, front, back, ...(focus?.id === id ? { hidden: true } : {}), ariaLabel: words.aid, onPress: () => setFocus((now) => (now?.id === id ? null : { id, front, aid: true })) }
  }

  // Where each card that came into the trick with the last move comes from: the left end of the hand of the player who played it (the viewer's own come out of the hand on the screen, which the card remembers)
  const originOf = (id: CardId): Pose | undefined => {
    const arrival = timeline?.entrances.get(id)
    if (!arrival || arrival.by === meId) return undefined
    const line = placed.get(arrival.by)
    if (!line) return undefined
    const holding = view.players.find((player) => player.id === arrival.by)?.cards ?? 0
    return { ...heldFrom(line.seat, holding + 1, chairs), delay: arrival.delay }
  }

  // The trick, in the order it was played; once it is whole, the card that takes it is lit
  const trick = shown.trick.map(({ card }, order) => {
    const origin = originOf(card.id)
    const base = lying(card)
    return {
      pose: trickPose(order, players, card.id, chairs),
      card: { ...base, state: (shown.winning === card.id ? "selected" : "base") as CardState, ...(origin ? { from: origin } : {}), onPress: () => (picked !== null && myTurn ? play(picked) : base.onPress()) } satisfies ZoneCard,
    }
  })
  // The cards of the trick that nobody keeps go to the pile as their winner takes the others, and so do the pairs that cancel each other, when they leave
  const last = view.lastTrick
  const gone: Card[] =
    !timeline?.taking || !last || view.trick.length > 0 || stage === "read"
      ? []
      : [...last.plays.map((each) => each.card).filter((card) => !last.kept.includes(card.id)), ...(stage === "done" ? last.cancelled.map(cardOf) : [])]
  const pileAt = discardSpot(chairs)
  // Every card of the round is in a hand, in the trick, in front of a player or here. The cards still in the air are counted once they have landed
  const discarded = discardedOf(view, shown) - gone.length

  // The viewer's hand: the cards that can be picked on their turn, the one picked, the others dark (`useUnplayable`, the kit's rule)
  const [hovered, setHovered] = useState<string | null>(null)
  const raised = hand.findIndex((card) => card.id === hovered)
  const dark = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  const area = trickBox(players, chairs)
  useDropZones(myTurn ? [{ id: TRICK_DROP, shape: boxShape(area) }] : [])
  const handCard = (card: Card, screen: ScreenHandView): ZoneCard => {
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front: faceTexture(card), back, onHover }
    const ariaLabel = fill(words.pick, { card: nameOf(card, words) })
    if (canAhead) return { ...base, state: ahead === card.id ? "selected" : "ready", onPress: () => onAhead(card.id), ariaLabel }
    if (!myTurn) return { ...base, state: "base" }
    if (!playable.has(card.id)) return { ...base, state: dark("disabled") }
    return {
      ...base,
      state: picked === card.id || ahead === card.id ? "selected" : "interactive",
      onPress: () => setPicked((now) => (now === card.id ? null : card.id)),
      ariaLabel,
      ...drag({
        key: card.id,
        local: screen.local,
        scale,
        dropOn: [TRICK_DROP],
        group: { hand: hand.map((each) => each.id), picked: picked ? [picked] : [] },
        onDragStart: () => setPicked(card.id),
        onDrop: () => play(card.id),
      }),
    }
  }

  // The trick is where the card picked is played: lit while a card is picked, brighter under the pointer and while a card is dragged over it
  const [trickTouch, setTrickTouch] = useState<Touch>(NO_TOUCH)
  const trickReady = myTurn && picked !== null
  const trickLit = dropLit(dragState, TRICK_DROP, trickReady ? effectiveState("interactive", trickTouch) : undefined)
  const trickArea = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: area })

  /** What the plate says of a player: where they stand, and what their cards are worth now. The points of a round are counted when the markers set out */
  const plateOf = (player: PlayerView["players"][number], seat: number) => {
    const total = totals[seat]!
    const pile = shown.piles.get(player.id)!.filter((card) => !shown.leaving.has(card.id))
    const pending = pile.reduce((sum, card) => sum + card.value, 0)
    const status = phase.kind === "over" && !busy ? (total > view.target ? words.out : undefined) : pile.length > 0 ? signed(pending) : undefined
    return { line: fill(words.total, { total: figure(total), target: view.target }), status }
  }

  return (
    <>
      {/* Every player is one line along the axis of their seat, turned as their name is: the plate, the cards they collected this round, face up, with their reference card at the left, and the hand. The others' hands are small fans of backs that stand */}
      {view.players.map((player, seat) => {
        const line = placed.get(player.id)!
        const pile = beforeDeal ? [] : shown.piles.get(player.id)!
        const { line: total, status } = plateOf(player, seat)
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.pile}
              plate={line.plate}
              settings={plates}
              line={total}
              status={status}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            <Zone frame={line.seat} layout={pilePoses(pile.length, line.pile, chairs)} size={CARD_SIZE} cards={pile.map((card) => ({ ...lying(card), state: shown.leaving.has(card.id) ? "out" : "base" }))} />
            {line.aid && (
              <Zone
                frame={line.seat}
                layout={[aidPose(line.aid, chairs)]}
                size={AID_SIZE}
                cards={[aidCard(player.id, seat)]}
              />
            )}
            {player.id !== meId && <HeldHand count={beforeDeal ? 0 : player.cards} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.05 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The score track, upright at the left of the middle, with the marker of each player */}
      <ScoreTrack pictures={pictures} box={trackBox(chairs)} players={view.players} totals={totals} />

      {/* The viewer's hand, held on the screen near its middle, three quarters of each card above the bottom edge */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map((card) => handCard(card, screen))} />}
        </ScreenHand>
      )}

      {/* Where the card picked is played: the trick, wide, lit while it can take the card */}
      {trickLit && <ZoneGlow size={{ width: trickArea.width, depth: trickArea.depth }} frame={trickArea.at} state={trickLit} />}
      {trickReady && <Hotspot {...trickArea} ariaLabel={words.playHere} onPress={() => picked && play(picked)} onTouch={setTrickTouch} />}

      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />

      {/* The cards nobody keeps: a pile between the score track and the trick, face down, which nobody counts */}
      <Pile frame={{ x: pileAt.x, z: pileAt.z }} count={Math.max(0, discarded)} size={CARD_SIZE} back={back} scale={pileAt.scale} limit={8} step={0.012} label={false} />
      <Zone layout={gone.map(() => discardPose(chairs))} size={CARD_SIZE} cards={gone.map((card) => ({ key: `gone-${card.id}`, id: card.id, front: faceTexture(card), back }))} />

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back } : null} size={focus?.aid ? AID_SIZE : CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** How many cards of the round nobody holds any more: what was dealt, less the hands, the trick and what lies in front of the players */
function discardedOf(view: PlayerView, shown: ReturnType<typeof shownAt>): number {
  const dealt = view.players.length * handSizeFor(view.players.length)
  const piles = [...shown.piles.values()].reduce((sum, pile) => sum + pile.length, 0)
  return dealt - view.players.reduce((sum, player) => sum + player.cards, 0) - shown.trick.length - piles
}

/** The light of the table: the lantern of a tavern at the right of the viewer, dust in it */
const LIGHT = lightOf({ place: "ship", color: "#ffc08a", strength: 0.3, shade: 0.5, rays: 0.4, size: 34, blur: 3, x: 4, z: 4, count: 300, glow: 1, moteSize: 1.2 })

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`), made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const { theme } = useSiteSettings()
  const picture = useMatPicture(props.pictures.motif)
  const surface = useMemo(() => ({ ...gameCloth(theme.surface, textureOf(picture)), tile: 14 }), [theme.surface, picture])
  return (
    <Table round={props.view.round} camera={camera} surface={surface} vignette={TABLE_VIGNETTE} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
