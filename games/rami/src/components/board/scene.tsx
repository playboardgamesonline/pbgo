"use client"

import { type Card, extended, jokerFor, type Meld, partitionMelds, type PlayerView } from "@rami/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  chairsOf,
  effectiveState,
  gameCloth,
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
  Table,
  TABLE_VIGNETTE,
  Timer,
  type Touch,
  useLettering,
  useSettings,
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
import {
  dealtFrom,
  discardPose,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  lines,
  meldArea,
  meldLayout,
  MIDDLE,
  pileBox,
  plateSettingsOf,
  stockPose,
  timerSpot,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"

export type RamiMove =
  | { type: "draw"; from: "stock" | "discard" }
  | { type: "meld"; groups: string[][] }
  | { type: "layOff"; cardId: string; meld: number; joker?: boolean }
  | { type: "discard"; cardId: string }

export type SceneProps = {
  view: PlayerView
  /** The faces, the back and the words of the board, from the game's Sanity project */
  catalog: ClientCatalog
  /** A player's nickname, for the words that name them */
  nameOf: (id: string) => string
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a draw, melds, a card laid off or discarded. The platform puts the player in */
  onAction: (action: RamiMove) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`playing` of `useMoveClock`), and it is still playing out (`busy`) */
  playing: boolean
  busy: boolean
  /** Where the clock of the turn ends, on the page's own clock (`deadlineAt` of the board props), null when none runs */
  deadlineAt: number | null
  /** The start screen is up: the camera's entrance and the opening deal wait for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** What a card of the hand picked does on a meld of the table: it takes the place of a joker that stands for it (the joker comes to the hand), else it is added at an end */
function layOffOf(meld: Meld, card: Card, index: number): RamiMove {
  // a card that fits nowhere is still sent as an addition: the engine says why it is refused, in the player's language
  if (jokerFor(meld, card) >= 0 && !extended(meld, card)) return { type: "layOff", cardId: card.id, meld: index, joker: true }
  return { type: "layOff", cardId: card.id, meld: index }
}

function World({ view, catalog, pointsText, onAction, sending, timeline: told, playing, deadlineAt, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const lettering = useLettering()
  const { words } = catalog
  const faces = useFaces(catalog)
  const back = faces.back
  const face = (card: Card) => faces.face(card.face)
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const placed = lines(ids, meId)
  const chairs = chairsOf(view.players.length, meId !== null)
  const plates = plateSettingsOf(chairs)
  // What the last move did, while it is one this board watched come: a table that was opened or reloaded is drawn as it is
  const timeline = playing ? told : null
  const dealing = !!timeline?.dealt
  const beforeDeal = dealing && !!onStartScreen
  const entering = dealing && !onStartScreen ? dealtFrom(chairs) : undefined
  const myTurn = view.phase === "playing" && !!meId && view.activePlayerId === meId && !sending && !beforeDeal
  const drawing = myTurn && view.turnStep === "draw"
  const playingTurn = myTurn && view.turnStep === "play"
  const named = (card: Pick<Card, "suit" | "rank">) => cardName(words, card)

  // The cards the viewer has picked in their hand: one to lay off on a meld or to discard, three or more to lay as new melds. They are let go when the turn ends or a card leaves the hand
  const hand = beforeDeal ? [] : (view.me?.hand ?? [])
  const [picked, setPicked] = useState<string[]>([])
  const held = new Set(hand.map((card) => card.id))
  if (picked.length > 0 && (!playingTurn || picked.some((id) => !held.has(id)))) setPicked([])
  const toggle = (id: string) => setPicked((now) => (now.includes(id) ? now.filter((each) => each !== id) : [...now, id]))
  const pickedCards = hand.filter((card) => picked.includes(card.id))
  const one = pickedCards.length === 1 ? pickedCards[0]! : null
  const send = (move: RamiMove) => {
    setPicked([])
    onAction(move)
  }
  const layMelds = () => {
    const groups = partitionMelds(pickedCards)
    // cards that make no melds together are still sent as one: the engine says why they are refused
    send({ type: "meld", groups: groups ? groups.map((group) => group.map((card) => card.id)) : [pickedCards.map((card) => card.id)] })
  }

  // A card lying on the table is held up in 3D by a click, to be read, and laid back by another
  const [focus, setFocus] = useState<{ id: string; front: Texture } | null>(null)
  const zoom = (id: string, front: Texture) => setFocus((now) => (now?.id === id ? null : { id, front }))

  // Where a card that came onto the table with the last move comes from: the left end of the hand of the player who played it (the viewer's own come out of the hand on the screen, which the card remembers)
  const fromHand = (by: string, delay: number): Pose | undefined => {
    if (by === meId) return undefined
    const line = placed.get(by)
    if (!line) return undefined
    const holding = view.players.find((player) => player.id === by)?.cardCount ?? 0
    return { ...heldFrom(line.seat, holding + 1, chairs), delay }
  }
  const originOf = (id: string): Pose | undefined => {
    const arrival = timeline?.entrances.get(id)
    return arrival ? fromHand(arrival.by, arrival.delay) : undefined
  }

  // The stock, face down: its top card lit on the viewer's draw, a press draws it
  const stockShown = beforeDeal ? 0 : Math.min(MIDDLE.shown, view.stockCount)
  const stock: { pose: Pose; card: ZoneCard }[] = Array.from({ length: stockShown }, (_, k) => {
    const top = k === stockShown - 1
    return {
      pose: stockPose(k, chairs),
      card: {
        key: `stock-${k}`,
        id: `stock-${k}`,
        front: back,
        back,
        ...(top && drawing ? { state: "interactive" as const, onPress: () => send({ type: "draw", from: "stock" }), ariaLabel: words.drawStock } : {}),
      },
    }
  })

  // The discard pile: its top card face up, a few backs' worth of cards under it. On the viewer's draw the top card is lit and taken by a press; with one card picked, a press discards it
  const [discardTouch, setDiscardTouch] = useState<Touch>(NO_TOUCH)
  const top = beforeDeal ? null : view.discardTop
  const under = beforeDeal ? 0 : Math.min(MIDDLE.shown, view.discardCount) - 1
  const discardReady = playingTurn && one !== null
  const discard: { pose: Pose; card: ZoneCard }[] = [
    ...Array.from({ length: Math.max(0, under) }, (_, k) => ({ pose: discardPose(k, chairs, false), card: { key: `discard-under-${k}`, id: `discard-under-${k}`, front: back, back } satisfies ZoneCard })),
    ...(top
      ? [
          {
            pose: discardPose(Math.max(0, under), chairs, true),
            card: {
              key: top.id,
              id: top.id,
              front: face(top),
              back,
              ...(originOf(top.id) ? { from: originOf(top.id)! } : {}),
              ...(focus?.id === top.id ? { hidden: true } : {}),
              ...(drawing
                ? { state: "interactive" as const, onPress: () => send({ type: "draw", from: "discard" }), ariaLabel: fill(words.drawDiscard, { card: named(top) }) }
                : discardReady
                  ? { onPress: () => send({ type: "discard", cardId: one.id }) }
                  : { onPress: () => zoom(top.id, face(top)), ariaLabel: named(top) }),
            } satisfies ZoneCard,
          },
        ]
      : []),
  ]
  const discardArea = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: pileBox(MIDDLE.discardZ, chairs) })
  const discardLit = discardReady ? effectiveState("interactive", discardTouch) : undefined

  // The melds of the table, in rows. With one card picked (once the viewer opened), every meld can take it: a press lays it off there
  const layout = meldLayout(
    view.melds.map((meld) => meld.cards.length),
    chairs,
  )
  const canLayOff = playingTurn && one !== null && !!view.me?.opened
  const melds = view.melds.flatMap((meld, m) => {
    const arrival = timeline?.laid.get(m)
    return meld.cards.map((placed, k) => {
      const card = placed.card
      const from = originOf(card.id) ?? (arrival ? fromHand(arrival.by, arrival.delay) : undefined)
      const zone: ZoneCard = {
        key: card.id,
        id: card.id,
        front: face(card),
        back,
        ...(from ? { from } : {}),
        ...(focus?.id === card.id ? { hidden: true } : {}),
        ...(canLayOff
          ? { state: "interactive" as const, onPress: () => send(layOffOf(meld, one, m)), ...(k === 0 ? { ariaLabel: words.layOffHere } : {}) }
          : { onPress: () => zoom(card.id, face(card)), ...(k === 0 ? { ariaLabel: named(card) } : {}) }),
      }
      return { pose: layout.poses[m]![k]!, card: zone }
    })
  })

  // The area of the melds is where three cards picked or more are laid as new melds: lit while they can be, brighter under the pointer
  const [meldTouch, setMeldTouch] = useState<Touch>(NO_TOUCH)
  const meldReady = playingTurn && pickedCards.length >= 3
  const meldSpot = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: meldArea() })
  const meldLit = meldReady ? effectiveState("interactive", meldTouch) : undefined

  // The viewer's hand: on their turn, after the draw, every card can be picked; the ones picked rise
  const [hovered, setHovered] = useState<string | null>(null)
  const raised = hand.findIndex((card) => card.id === hovered)
  const handCard = (card: Card): ZoneCard => {
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front: face(card), back, onHover }
    if (!playingTurn) return { ...base, ariaLabel: named(card) }
    const state: CardState = picked.includes(card.id) ? "selected" : "interactive"
    return { ...base, state, onPress: () => toggle(card.id), ariaLabel: fill(words.pickNamed, { card: named(card) }) }
  }
  const timer = timerSpot(chairs)

  return (
    <>
      {/* Every player is one line along the axis of their seat: the plate (the avatar, the name, their total of penalties, whether they opened) and the hand. The others' hands are small fans of backs that stand */}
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
              line={pointsText(player.total)}
              status={view.phase === "playing" && player.opened ? words.opened : undefined}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {player.id !== meId && (
              <HeldHand count={beforeDeal ? 0 : player.cardCount} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.02 } : {})} shadow={heldShadowOf(chairs)} />
            )}
          </group>
        )
      })}

      {/* The viewer's hand, held on the screen near its middle */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.03 } : {})} cards={hand.map(handCard)} />}
        </ScreenHand>
      )}

      {/* Where three cards picked or more are laid: the area of the melds, lit while they can be laid */}
      {meldLit && <ZoneGlow size={{ width: meldSpot.width, depth: meldSpot.depth }} frame={meldSpot.at} state={meldLit} />}
      {meldReady && <Hotspot {...meldSpot} ariaLabel={words.meldHere} onPress={layMelds} onTouch={setMeldTouch} />}

      {/* Where the one card picked is discarded: the discard pile, lit while it can take it */}
      {discardLit && <ZoneGlow size={{ width: discardArea.width, depth: discardArea.depth }} frame={discardArea.at} state={discardLit} />}
      {discardReady && one && <Hotspot {...discardArea} ariaLabel={words.discardHere} onPress={() => send({ type: "discard", cardId: one.id })} onTouch={setDiscardTouch} />}

      <Zone layout={stock.map(({ pose }) => pose)} size={CARD_SIZE} cards={stock.map(({ card }) => card)} />
      <Zone layout={discard.map(({ pose }) => pose)} size={CARD_SIZE} cards={discard.map(({ card }) => card)} />
      <Zone layout={melds.map(({ pose }) => pose)} size={CARD_SIZE} cards={melds.map(({ card }) => card)} />

      {/* The clock of the turn, for a game with the option `turnSeconds` */}
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={{ x: timer.x, z: timer.z }} size={timer.size} shadow={false} />}

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** The light of the table: its own place, discreet, so that the cards stay what is read */
const TABLE_LIGHT = lightOf({ place: "palms", strength: 0.35 })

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
