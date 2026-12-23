"use client"

import { type Card, CARD_COLORS, type PlayerView } from "@secret-hitler/engine/template-demo"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  dropLit,
  effectiveState,
  gameCloth,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  TABLE_VIGNETTE,
  Timer,
  type Touch,
  useDragState,
  useDropZones,
  useHandDrag,
  useLettering,
  useSettings,
  useUnplayable,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useState } from "react"
import type { Texture } from "three"
import { fill, WORDS } from "../../lib/words"
import { Bids } from "./bids"
import { cameraFor, PHOTO } from "./camera"
import { cardScaleOf, chairsOf, dealtFrom, gatheredTo, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, plateSettingsOf, timerSpot, trickBox, trickPose } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { backTexture, CARD_SIZE, faceTexture } from "./textures"

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** The zone of the trick, where a card of the hand is let go to play it */
const TRICK_DROP = "trick"

export type SceneProps = {
  view: PlayerView
  /** A player's score as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a card played, a bid. The platform puts the player in */
  onAction: (action: { type: "playCard"; cardId: string } | { type: "bid"; amount: number }) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`playing` of `useMoveClock`), and it is still playing out (`busy`) */
  playing: boolean
  busy: boolean
  /** Where the clock of the step ends, on the page's own clock (`deadlineAt` of the board props), null when none runs */
  deadlineAt: number | null
  /** The start screen is up: the camera's entrance and the opening deal wait for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The viewer's hand as they hold it: by colour, then by value, the same on every render (a sorted hand is how every game deals, never an aid; a game whose cards have numeric ids uses `sortHand` of the kit) */
const sortedHand = (hand: readonly Card[]) => [...hand].sort((a, b) => CARD_COLORS.indexOf(a.color) - CARD_COLORS.indexOf(b.color) || a.value - b.value || (a.id < b.id ? -1 : 1))

/** The word under a player's name: whether they have bid while the bids are secret, then their bid and the tricks won */
function statusOf(player: PlayerView["players"][number], view: PlayerView): string | undefined {
  if (view.phase === "over" || !view.options.bids) return undefined
  if (view.phase === "bidding") return player.hasBid ? WORDS.hasBid : undefined
  return player.bid === null ? undefined : fill(WORDS.bidStatus, { bid: player.bid, won: player.pointsPerRound.at(-1) ?? 0 })
}

function World({ view, pointsText, onAction, sending, timeline: told, playing, busy: moving, deadlineAt, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  // The lettering on the table is the kit's: the fonts the game uploaded to its Sanity settings (the publisher's, read from the rulebook), else the kit's own
  const lettering = useLettering()
  const back = useMemo(() => backTexture(), [])
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const placed = lines(ids, meId)
  const players = view.players.length
  const chairs = chairsOf(players, meId !== null)
  const scale = cardScaleOf(chairs)
  const plates = plateSettingsOf(chairs)
  // What the last move did, while it is one this board watched come: a table that was opened or reloaded is drawn as it is
  const timeline = playing ? told : null
  const dealing = !!timeline?.dealt
  const beforeDeal = dealing && !!onStartScreen
  const entering = dealing && !onStartScreen ? dealtFrom(chairs) : undefined
  const myTurn = view.phase === "playing" && !!meId && view.activePlayerId === meId && !sending

  // The card the viewer has picked: a click on a card of the hand never plays it, it picks it (it rises a little), and a click on the trick plays it; or the card is dragged onto the trick
  const [picked, setPicked] = useState<string | null>(null)
  const hand = beforeDeal ? [] : sortedHand(view.me?.hand ?? [])
  if (picked !== null && (!myTurn || !hand.some((card) => card.id === picked))) setPicked(null)
  const play = (cardId: string) => {
    setPicked(null)
    onAction({ type: "playCard", cardId })
  }

  // A card lying on the table (a card of the trick) is held up in 3D by a click, to be read, and laid back by another; a card of the hand only rises
  const [focus, setFocus] = useState<{ id: string; front: Texture } | null>(null)
  const zoom = (id: string, front: Texture) => setFocus((now) => (now?.id === id ? null : { id, front }))

  // Where each card that came into the trick with the last move comes from: the left end of the hand of the player who played it (the viewer's own come out of the hand on the screen, which the card remembers)
  const originOf = (id: string): Pose | undefined => {
    const arrival = timeline?.entrances.get(id)
    if (!arrival || arrival.by === meId) return undefined
    const line = placed.get(arrival.by)
    if (!line) return undefined
    const holding = view.players.find((player) => player.id === arrival.by)?.cardCount ?? 0
    return { ...heldFrom(line.seat, holding + 1, chairs), delay: arrival.delay }
  }
  const named = (card: Card) => fill(WORDS.playNamed, { color: card.color, value: card.value })

  // The trick in the middle, a line in the order it was played
  const trick = view.trick.map((played, order) => {
    const front = faceTexture(played.card)
    const origin = originOf(played.card.id)
    const card: ZoneCard = {
      key: played.card.id,
      id: played.card.id,
      front,
      back,
      ...(origin ? { from: origin } : {}),
      ...(focus?.id === played.card.id ? { hidden: true } : {}),
      onPress: () => (picked !== null && myTurn ? play(picked) : zoom(played.card.id, front)),
    }
    return { pose: trickPose(order, players, played.card.id, chairs), card }
  })
  // The tricks won with the last move: each card lies where it was in the trick, then flies face down to its winner, where it is put aside
  const gathered = (timeline && moving ? timeline.gathers : []).flatMap((gather) => {
    const winner = placed.get(gather.winner)
    return gather.plays.map((played, order) => ({
      pose: winner ? { ...gatheredTo(winner.seat, chairs), delay: gather.at } : trickPose(order, players, played.card.id, chairs),
      card: { key: `gathered-${played.card.id}`, id: played.card.id, front: faceTexture(played.card), back, from: trickPose(order, players, played.card.id, chairs) } satisfies ZoneCard,
    }))
  })

  // The viewer's hand: the cards that can be picked on their turn, the one picked, the others dark when nothing can be played (`useUnplayable`, the kit's rule)
  const [hovered, setHovered] = useState<string | null>(null)
  const raised = hand.findIndex((card) => card.id === hovered)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  const area = trickBox(players, chairs)
  useDropZones(myTurn ? [{ id: TRICK_DROP, shape: boxShape(area) }] : [])
  const handCard = (card: Card, screen: ScreenHandView): ZoneCard => {
    const state: CardState = shown(!myTurn ? "base" : picked === card.id ? "selected" : "interactive")
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front: faceTexture(card), back, onHover }
    if (!myTurn) return { ...base, state }
    return {
      ...base,
      state,
      onPress: () => setPicked((now) => (now === card.id ? null : card.id)),
      ariaLabel: named(card),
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
  const timer = timerSpot(players, chairs)

  return (
    <>
      {/* Every player is one line along the axis of their seat, turned as their name is: the plate (the avatar, the name, the points and the bid), and the hand. The others' hands are small fans of backs that stand */}
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              plate={line.plate}
              settings={plates}
              line={pointsText(player.points)}
              status={statusOf(player, view)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {player.id !== meId && <HeldHand count={beforeDeal ? 0 : player.cardCount} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.05 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held on the screen near its middle, three quarters of each card above the bottom edge */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map((card) => handCard(card, screen))} />}
        </ScreenHand>
      )}

      {/* Where the card picked is played: the trick, wide, lit while it can take the card */}
      {trickLit && <ZoneGlow size={{ width: trickArea.width, depth: trickArea.depth }} frame={trickArea.at} state={trickLit} />}
      {trickReady && <Hotspot {...trickArea} ariaLabel={WORDS.playHere} onPress={() => picked && play(picked)} onTouch={setTrickTouch} />}

      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      <Zone layout={gathered.map(({ pose }) => pose)} size={CARD_SIZE} cards={gathered.map(({ card }) => card)} />

      {/* The bids of the simultaneous step, a row of bid cards across the middle */}
      {view.options.bids && <Bids view={view} canBid={view.phase === "bidding" && !!meId && !sending} onBid={(amount) => onAction({ type: "bid", amount })} label={(amount) => fill(WORDS.bidNamed, { count: amount })} />}

      {/* The clock of the step, for a game with the option `turnSeconds`: the game says how long a step lasts (the view), the platform when it ends (`deadlineAt`) */}
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={{ x: timer.x, z: timer.z }} size={timer.size} shadow={false} />}

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`), made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table: the colour of the game's settings (a game takes its box's colour, a little calmer) and the kit's fabric; a game lays on it a motif cut from its own art (`gameCloth(colour, motif, fabric)`), and the
  // vignette of every table
  const { theme } = useSiteSettings()
  const surface = useMemo(() => gameCloth(theme.surface), [theme.surface])
  return (
    <Table round={props.view.round} camera={camera} photo={PHOTO} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
