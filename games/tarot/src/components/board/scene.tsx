"use client"

import { type Card, type Contract, type HandfulLevel, type PlayerView, sortHand } from "@tarot/engine"
import { askChoice } from "@pbgo/core/components/game/prompt"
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
  tableMotif,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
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
  useMatPicture,
} from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import type { Texture } from "three"
import { cardName, cardNameOf, type ClientCatalog, contractName } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { cardScaleOf, chienBox, chienPose, dealtFrom, gatheredTo, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, plateSettingsOf, timerSpot, trickBox, trickPose } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"

/** The zone of the trick, where a card of the hand is let go to play it */
const TRICK_DROP = "trick"

/** The zone of the chien, where the taker lets go of the cards they put aside */
const ASIDE_DROP = "aside"

export type TarotMove =
  | { type: "playCard"; cardId: string }
  | { type: "bid"; said: Contract | "pass" }
  | { type: "call"; cardId: string }
  | { type: "discard"; cardIds: string[] }
  | { type: "slam"; announce: boolean }
  | { type: "handful"; cardIds: string[] }

export type SceneProps = {
  view: PlayerView
  /** The faces, the back and the words of the board, from the game's Sanity project */
  catalog: ClientCatalog
  /** A player's nickname, for the words that name them */
  nameOf: (id: string) => string
  /** A player's score as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a bid, a card played. The platform puts the player in */
  onAction: (action: TarotMove) => void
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

/** The word under a player's name: what they said while the players bid, then the contract under the taker's name and, once known, "partner" under the partner's */
function statusOf(player: PlayerView["players"][number], view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  if (view.phase === "over") return undefined
  if (view.phase === "bidding") return player.said === null ? undefined : player.said === "pass" ? words.passed : contractName(words, player.said)
  if (player.id === view.takerId && view.contract) {
    const taker = fill(words.taker, { contract: contractName(words, view.contract) })
    return view.slamBy === player.id ? `${taker} · ${words.slam}` : taker
  }
  if (player.id === view.partnerId) return words.partner
  return undefined
}

/** The window of a bid: a contract higher than the one said before, or pass. Pressing an option sends it */
async function askBid(view: PlayerView, catalog: ClientCatalog): Promise<TarotMove | null> {
  const { words } = catalog
  const options = [...view.contracts.map((contract) => ({ value: contract as string, label: contractName(words, contract) })), { value: "pass", label: words.pass }]
  const answer = await askChoice<string>({ title: words.bidTitle, options, instant: true })
  return answer === null ? null : { type: "bid", said: answer as Contract | "pass" }
}

/** The window of the call, at 5: the kings the taker does not hold (the queens when they hold the four kings) */
async function askCall(view: PlayerView, catalog: ClientCatalog): Promise<TarotMove | null> {
  const { words } = catalog
  const options = (view.me?.callable ?? []).map((id) => ({ value: id, label: cardNameOf(words, id) }))
  if (options.length === 0) return null
  const answer = await askChoice<string>({ title: words.callTitle, options, instant: true })
  return answer === null ? null : { type: "call", cardId: answer }
}

/** The window of the chelem, before the first trick: the taker announces one or not. Closing it says no */
async function askSlam(catalog: ClientCatalog): Promise<TarotMove> {
  const { words } = catalog
  const answer = await askChoice<string>({ title: words.slamTitle, options: [{ value: "no", label: words.slamNo }, { value: "yes", label: words.slamYes }], instant: true })
  return { type: "slam", announce: answer === "yes" }
}

/** How many trumps each poignée shows at a table of `players` (FFT) */
const HANDFUL_COUNTS: Record<number, Record<HandfulLevel, number>> = { 3: { simple: 13, double: 15, triple: 18 }, 4: { simple: 10, double: 13, triple: 15 }, 5: { simple: 8, double: 10, triple: 13 } }

/** The trumps a poignée of `count` shows: the lowest trumps first, so that the high ones stay unseen; the excuse only when the trumps are too few, which shows them all */
export function handfulCards(hand: readonly Card[], count: number): string[] {
  // the lowest trumps first, the petit last: it stays hidden while other trumps can make up the poignée
  const trumps = hand.filter((card) => card.suit === "trump").sort((a, b) => (a.rank === 1 ? 22 : a.rank) - (b.rank === 1 ? 22 : b.rank))
  if (trumps.length >= count) return trumps.slice(0, count).map((card) => card.id)
  const excuse = hand.find((card) => card.suit === "excuse")
  return trumps.length + 1 === count && excuse ? [...trumps.map((card) => card.id), excuse.id] : []
}

/** The window of the poignée, on the viewer's first turn when their trumps reach one: the levels they may show, or nothing. Closing it shows nothing */
async function askHandful(view: PlayerView, catalog: ClientCatalog): Promise<TarotMove | null> {
  const { words } = catalog
  const counts = HANDFUL_COUNTS[view.players.length]!
  const levels = view.me?.handfuls ?? []
  const label = { simple: words.handfulSimple, double: words.handfulDouble, triple: words.handfulTriple }
  const options = [...levels.map((level) => ({ value: level as string, label: fill(label[level], { count: counts[level] }) })), { value: "none", label: words.handfulNone }]
  const answer = await askChoice<string>({ title: words.handfulTitle, options, instant: true })
  if (answer === null || answer === "none") return null
  const cardIds = handfulCards(view.me!.hand, counts[answer as HandfulLevel])
  return cardIds.length > 0 ? { type: "handful", cardIds } : null
}

function World({ view, catalog, pointsText, onAction, sending, timeline: told, playing, busy: moving, deadlineAt, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  // The lettering on the table is the kit's: the fonts the game uploaded to its Sanity settings, else the kit's own
  const lettering = useLettering()
  const { words } = catalog
  const faces = useFaces(catalog)
  const back = faces.back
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
  const named = (card: Pick<Card, "suit" | "rank">) => cardName(words, card)

  // The bid and the call: on the viewer's turn their window opens by itself, once a turn; the chien is lit and opens it again when it was closed
  const myStep = !!meId && view.activePlayerId === meId && !sending && !beforeDeal
  const bidding = myStep && view.phase === "bidding"
  const calling = myStep && view.phase === "calling"
  const discarding = myStep && view.phase === "discarding"
  const slamming = myStep && view.phase === "slam"
  const showing = myStep && view.phase === "playing" && (view.me?.handfuls.length ?? 0) > 0
  const askKey = bidding || calling || slamming || showing ? `${view.phase}:${view.round}:${view.dealerId}:${view.contract}:${showing}` : null
  const asked = useRef<string | null>(null)
  const ask = () => {
    const move = calling ? askCall(view, catalog) : slamming ? askSlam(catalog) : showing ? askHandful(view, catalog) : askBid(view, catalog)
    void move.then((sent) => sent && onAction(sent))
  }
  useEffect(() => {
    if (askKey === null || asked.current === askKey) return
    asked.current = askKey
    ask()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it opens the window once for each bid or call, when that turn comes
  }, [askKey])

  // The cards the taker picks to put aside: a click picks a card or puts it back, and the chien takes them once there are as many as it held
  const [aside, setAside] = useState<string[]>([])
  const asideCount = view.chien.count
  const discardable = new Set(view.me?.discardable ?? [])
  if (!discarding && aside.length > 0) setAside([])
  const putAside = () => {
    if (aside.length !== asideCount) return
    onAction({ type: "discard", cardIds: aside })
    setAside([])
  }

  // The card the viewer has picked to play: a click on a card of the hand never plays it, it picks it (it rises a little), and a click on the trick plays it; or the card is dragged onto the trick
  const [picked, setPicked] = useState<string | null>(null)
  const hand = beforeDeal ? [] : sortHand(view.me?.hand ?? [])
  const playable = new Set(view.me?.playable ?? [])
  if (picked !== null && (!myTurn || !playable.has(picked))) setPicked(null)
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

  // The trick in the middle, a line in the order it was played
  const trick = view.trick.map((played, order) => {
    const front = faces.face(played.card.id)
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
      card: { key: `gathered-${played.card.id}`, id: played.card.id, front: faces.face(played.card.id), back, from: trickPose(order, players, played.card.id, chairs) } satisfies ZoneCard,
    }))
  })

  // The chien in the middle: face down while the players bid (lit on the viewer's bid or call, a press opens its window again), face up to the others while the taker takes it
  const chienCards = view.chien.cards
  const shownChien = view.phase === "discarding" && chienCards && view.takerId !== meId ? chienCards : null
  const middle: { pose: Pose; card: ZoneCard }[] = beforeDeal
    ? []
    : shownChien
      ? shownChien.map((card, k) => ({ pose: chienPose(k, shownChien.length, chairs, "up"), card: { key: `chien-${card.id}`, id: card.id, front: faces.face(card.id), back, onPress: () => zoom(card.id, faces.face(card.id)), ariaLabel: named(card) } satisfies ZoneCard }))
      : view.phase === "bidding" || view.phase === "calling"
        ? Array.from({ length: view.chien.count }, (_, k) => ({
            pose: chienPose(k, view.chien.count, chairs, "down"),
            card: { key: `chien-${k}`, id: `chien-${k}`, front: back, back, ...(bidding || calling ? { state: "interactive" as const, onPress: ask, ariaLabel: calling ? words.callTitle : words.bidTitle } : {}) } satisfies ZoneCard,
          }))
        : []

  // The viewer's hand: on their turn, the cards that can be played (the others dark when the aid is on: `useUnplayable`) and the one picked
  const [hovered, setHovered] = useState<string | null>(null)
  const raised = hand.findIndex((card) => card.id === hovered)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  const area = trickBox(players, chairs)
  const asideArea = chienBox(asideCount || 6, chairs)
  useDropZones(myTurn ? [{ id: TRICK_DROP, shape: boxShape(area) }] : discarding ? [{ id: ASIDE_DROP, shape: boxShape(asideArea) }] : [])
  const handCard = (card: Card, screen: ScreenHandView): ZoneCard => {
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front: faces.face(card.id), back, onHover }
    if (discarding) {
      if (!discardable.has(card.id)) return { ...base, state: "disabled", ariaLabel: named(card) }
      const chosen = aside.includes(card.id)
      return {
        ...base,
        state: chosen ? "selected" : "interactive",
        onPress: () => setAside((now) => (now.includes(card.id) ? now.filter((id) => id !== card.id) : now.length < asideCount ? [...now, card.id] : now)),
        ariaLabel: fill(words.pickNamed, { card: named(card) }),
      }
    }
    if (!myTurn) return { ...base, ariaLabel: named(card) }
    const state: CardState = shown(!playable.has(card.id) ? "disabled" : picked === card.id ? "selected" : "interactive")
    if (state === "disabled") return { ...base, state }
    return {
      ...base,
      state,
      onPress: () => setPicked((now) => (now === card.id ? null : card.id)),
      ariaLabel: fill(words.playNamed, { card: named(card) }),
      ...drag({
        key: card.id,
        local: screen.local,
        scale,
        dropOn: [TRICK_DROP],
        group: { hand: hand.map((each) => each.id), picked: picked ? [picked] : [] },
        onDragStart: () => setPicked(card.id),
        onDrop: () => {
          if (playable.has(card.id)) play(card.id)
          else setPicked(null)
        },
      }),
    }
  }

  // The trick is where the card picked is played: lit while a card is picked, brighter under the pointer and while a card is dragged over it
  const [trickTouch, setTrickTouch] = useState<Touch>(NO_TOUCH)
  const trickReady = myTurn && picked !== null
  const trickLit = dropLit(dragState, TRICK_DROP, trickReady ? effectiveState("interactive", trickTouch) : undefined)
  const trickArea = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: area })
  // The chien takes the cards picked once there are as many as it held
  const [asideTouch, setAsideTouch] = useState<Touch>(NO_TOUCH)
  const asideReady = discarding && aside.length === asideCount
  const asideLit = asideReady ? effectiveState("interactive", asideTouch) : discarding ? dropLit(dragState, ASIDE_DROP, undefined) : undefined
  const asideHotspot = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: asideArea })
  const timer = timerSpot(players, chairs)

  return (
    <>
      {/* Every player is one line along the axis of their seat, turned as their name is: the plate (the avatar, the name, the team's points and what they bid), and the hand. The others' hands are small fans of backs that stand */}
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const holding = player.cardCount
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              plate={line.plate}
              settings={plates}
              line={pointsText(player.total)}
              status={statusOf(player, view, words)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {player.id !== meId && <HeldHand count={beforeDeal ? 0 : holding} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.03 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held on the screen near its middle, three quarters of each card above the bottom edge */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.04 } : {})} cards={hand.map((card) => handCard(card, screen))} />}
        </ScreenHand>
      )}

      {/* Where the card picked is played: the trick, wide, lit while it can take the card */}
      {trickLit && <ZoneGlow size={{ width: trickArea.width, depth: trickArea.depth }} frame={trickArea.at} state={trickLit} />}
      {trickReady && <Hotspot {...trickArea} ariaLabel={words.playHere} onPress={() => picked && play(picked)} onTouch={setTrickTouch} />}

      {/* Where the taker puts aside the cards they picked: the place of the chien, lit once there are as many as it held */}
      {asideLit && <ZoneGlow size={{ width: asideHotspot.width, depth: asideHotspot.depth }} frame={asideHotspot.at} state={asideLit} />}
      {asideReady && <Hotspot {...asideHotspot} ariaLabel={words.discardHere} onPress={putAside} onTouch={setAsideTouch} />}

      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      <Zone layout={gathered.map(({ pose }) => pose)} size={CARD_SIZE} cards={gathered.map(({ card }) => card)} />
      <Zone layout={middle.map(({ pose }) => pose)} size={CARD_SIZE} cards={middle.map(({ card }) => card)} />

      {/* The clock of the step, for a game with the option `turnSeconds`: the game says how long a step lasts (the view), the platform when it ends (`deadlineAt`) */}
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={{ x: timer.x, z: timer.z }} size={timer.size} shadow={false} />}

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** The light of the table: its own place, discreet, so that the cards stay what is read */
const TABLE_LIGHT = lightOf({ place: "window", strength: 0.35 })


export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`), made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table: the colour of the game's settings and the kit's fabric, with its motif (small squares in a check) laid over it at a low opacity (`gameCloth(colour, motif, fabric)`), its own light and the vignette of
  // every table
  const { theme } = useSiteSettings()
  const motif = useMatPicture(props.catalog.motifUrl)
  const surface = useMemo(() => gameCloth(theme.surface, tableMotif(motif)), [motif, theme.surface])
  return (
    <Table round={props.view.round} camera={camera} ambience={TABLE_LIGHT} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
