"use client"

import { type Card, type PlayerView, sortHand } from "@hearts/engine"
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
  inFrame,
  NO_TOUCH,
  onTable,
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
import { useDeferredValue, useMemo, useState } from "react"
import { Color, type Texture } from "three"
import { cardName, type ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { cardScaleOf, dealtFrom, gatheredTo, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, type Line, lines, plateSettingsOf, timerSpot, trickBox, trickPose } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"

/** The zone of the trick, where a card of the hand is let go to play it */
const TRICK_DROP = "trick"

/** How many cards a player gives before the first trick */
const PASS_SIZE = 3

export type HeartsMove = { type: "playCard"; cardId: string } | { type: "passCards"; cardIds: string[] }

export type SceneProps = {
  view: PlayerView
  /** The faces, the back and the words of the board, from the game's Sanity project */
  catalog: ClientCatalog
  /** A player's nickname, for the words that name them */
  nameOf: (id: string) => string
  /** A player's score as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a card played, the cards given. The platform puts the player in */
  onAction: (action: HeartsMove) => void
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

/** The player who receives the viewer's cards this round: the next one (left), the one before (right), the one across (four players) */
export function receiverOf(ids: readonly string[], meId: string, direction: PlayerView["direction"]): string | null {
  const me = ids.indexOf(meId)
  if (me < 0 || direction === "hold") return null
  const n = ids.length
  const steps = direction === "left" ? 1 : direction === "right" ? n - 1 : n / 2
  return ids[(me + steps) % n] ?? null
}

/** Two choices of cards are the same, whatever their order */
const same = (a: readonly string[] | null, b: readonly string[]) => a !== null && a.length === b.length && a.every((id) => b.includes(id))

/** The word under a player's name: whether they have given their cards while the others choose, then the points they took this round */
function statusOf(player: PlayerView["players"][number], view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  if (view.phase === "over") return undefined
  if (view.phase === "passing") return player.hasPassed ? words.hasPassed : undefined
  return player.roundPoints > 0 ? fill(words.roundPoints, { points: player.roundPoints }) : undefined
}

/** Where the cards a player gives lie while the others choose: in front of their plate, toward the middle, a small fan */
function givenPose(line: Line, k: number, chairs: number, face: "up" | "down"): Pose {
  return inFrame(line.seat, onTable((k - 1) * 0.42, line.plateBox.minZ - 0.75, { y: 0.02 + k * 0.01, face, lean: `given:${k}`, scale: cardScaleOf(chairs) * 0.62 }))
}

function World({ view, catalog, nameOf, pointsText, onAction, sending, timeline: told, playing, busy: moving, deadlineAt, held: onStartScreen }: SceneProps) {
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

  // The pass: the viewer picks three cards of their hand, then presses the player who receives them. Until the last player has chosen, the cards given can be taken back (a press on one) and others chosen
  const passed = view.me?.passed ?? null
  const passing = view.phase === "passing" && !!meId && view.direction !== "hold"
  const receiver = passing && meId ? receiverOf(ids, meId, view.direction) : null
  const [chosen, setChosen] = useState<string[]>(passed ?? [])
  const [chosenRound, setChosenRound] = useState(view.round)
  if (chosenRound !== view.round) {
    setChosenRound(view.round)
    setChosen(passed ?? [])
  }
  const given = passing && same(passed, chosen)
  const toggle = (id: string) => setChosen((now) => (now.includes(id) ? now.filter((each) => each !== id) : now.length < PASS_SIZE ? [...now, id] : now))
  const canGive = passing && !sending && chosen.length === PASS_SIZE && !given && receiver !== null

  // The card the viewer has picked to play: a click on a card of the hand never plays it, it picks it (it rises a little), and a click on the trick plays it; or the card is dragged onto the trick
  const [picked, setPicked] = useState<string | null>(null)
  const held = beforeDeal ? [] : sortHand(view.me?.hand ?? [])
  const hand = given ? held.filter((card) => !chosen.includes(card.id)) : held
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

  // The cards given while the others choose: the viewer's face up in front of them (a press takes one back), the others' face down in front of theirs
  const givenCards = view.phase === "passing"
    ? view.players.flatMap((player) => {
        const line = placed.get(player.id)
        if (!line) return []
        if (player.id === meId) {
          if (!given) return []
          return chosen.map((id, k) => {
            const card = held.find((each) => each.id === id)
            return { pose: givenPose(line, k, chairs, "up"), card: { key: id, id, front: faces.face(id), back, state: sending ? "base" : "interactive", ...(sending ? {} : { onPress: () => toggle(id), ariaLabel: card ? named(card) : id }) } satisfies ZoneCard }
          })
        }
        if (!player.hasPassed) return []
        return [0, 1, 2].map((k) => ({ pose: givenPose(line, k, chairs, "down"), card: { key: `given-${player.id}-${k}`, id: `given-${player.id}-${k}`, front: back, back } satisfies ZoneCard }))
      })
    : []

  // The viewer's hand: while passing, the cards that can be chosen and the ones chosen; on their turn, the cards that can be played (the others dark when the aid is on: `useUnplayable`) and the one picked
  const [hovered, setHovered] = useState<string | null>(null)
  const raised = hand.findIndex((card) => card.id === hovered)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  const area = trickBox(players, chairs)
  useDropZones(myTurn ? [{ id: TRICK_DROP, shape: boxShape(area) }] : [])
  const handCard = (card: Card, screen: ScreenHandView): ZoneCard => {
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front: faces.face(card.id), back, onHover }
    if (passing && !given && !sending) {
      const isChosen = chosen.includes(card.id)
      if (!isChosen && chosen.length >= PASS_SIZE) return { ...base, ariaLabel: named(card) }
      return { ...base, state: isChosen ? "selected" : "interactive", onPress: () => toggle(card.id), ariaLabel: fill(words.playNamed, { card: named(card) }) }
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
        onDrop: () => play(card.id),
      }),
    }
  }

  // The trick is where the card picked is played: lit while a card is picked, brighter under the pointer and while a card is dragged over it
  const [trickTouch, setTrickTouch] = useState<Touch>(NO_TOUCH)
  const trickReady = myTurn && picked !== null
  const trickLit = dropLit(dragState, TRICK_DROP, trickReady ? effectiveState("interactive", trickTouch) : undefined)
  const trickArea = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: area })
  // The player who receives the cards is where the three cards chosen are given: their line lit once three are chosen
  const [giveTouch, setGiveTouch] = useState<Touch>(NO_TOUCH)
  const receiverLine = receiver ? placed.get(receiver) : undefined
  const giveArea = receiverLine ? hotspotOf({ frame: receiverLine.seat, box: receiverLine.press }) : null
  const timer = timerSpot(players, chairs)

  return (
    <>
      {/* Every player is one line along the axis of their seat, turned as their name is: the plate (the avatar, the name, the points and the round's points), and the hand. The others' hands are small fans of backs that stand */}
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const holding = view.phase === "passing" && player.hasPassed ? player.cardCount - PASS_SIZE : player.cardCount
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              plate={line.plate}
              settings={plates}
              line={pointsText(player.points)}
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

      {/* Who receives the three cards chosen: their line, lit once the three are chosen */}
      {canGive && giveArea && <ZoneGlow size={{ width: giveArea.width, depth: giveArea.depth }} frame={giveArea.at} state={effectiveState("interactive", giveTouch)} />}
      {canGive && giveArea && receiver && <Hotspot {...giveArea} ariaLabel={fill(words.passTo, { player: nameOf(receiver) })} onPress={() => onAction({ type: "passCards", cardIds: chosen })} onTouch={setGiveTouch} />}

      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      <Zone layout={gathered.map(({ pose }) => pose)} size={CARD_SIZE} cards={gathered.map(({ card }) => card)} />
      <Zone layout={givenCards.map(({ pose }) => pose)} size={CARD_SIZE} cards={givenCards.map(({ card }) => card)} />

      {/* The clock of the step, for a game with the option `turnSeconds`: the game says how long a step lasts (the view), the platform when it ends (`deadlineAt`) */}
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={{ x: timer.x, z: timer.z }} size={timer.size} shadow={false} />}

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** The light of the table: its own place, discreet, so that the cards stay what is read */
const TABLE_LIGHT = lightOf({ place: "blinds", strength: 0.35 })

/** The line of the motif: the table's colour, a little toward the colour of the text, so that the motif is seen only up close */
const motifLine = (surface: string, foreground: string) => `#${new Color(surface).lerp(new Color(foreground), 0.16).getHexString()}`

/** The rosette in the middle of the back of the cards (BdRGames' back, 500 × 727), strewn in even rows, its dark lines as the ink */
const rosetteOf = (picture: HTMLImageElement, line: string) => ({
  kind: "motif" as const,
  picture,
  line,
  ink: "dark" as const,
  levels: [90, 210] as const,
  crop: [170 / 500, 284 / 727, 160 / 500, 160 / 727] as const,
  across: 4,
  rows: 4,
  scale: 0.32,
  opacity: 0.14,
})

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`), made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table: the colour of the game's settings and the kit's fabric, with the rosette of the back of its cards strewn over it tone on tone (`gameCloth(colour, motif, fabric)`), its own light and the vignette of
  // every table
  const { theme } = useSiteSettings()
  const back = useMatPicture(props.catalog.backUrl)
  const surface = useMemo(() => gameCloth(theme.surface, back && rosetteOf(back, motifLine(theme.surface, theme.foreground))), [back, theme.surface, theme.foreground])
  return (
    <Table round={props.view.round} camera={camera} ambience={TABLE_LIGHT} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
