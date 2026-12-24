"use client"

import { CARDS, type CardKey, type Face, type PlayerView, type PublicPlay, type PublicSeat, SPECIAL_KEYS, type SpecialKey, SUITS } from "@skull-king/engine"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  Card,
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  dropLit,
  rectShape,
  useDragState,
  useDropZones,
  useHandDrag,
  ZoneGlow,
  effectiveState,
  HAND_ACTION_SETTINGS,
  HandAction,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  joinBoxes,
  LightPool,
  NO_TOUCH,
  onTable,
  Picture,
  Pile,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  Seat,
  Table,
  TableText,
  type Touch,
  useLettering,
  useSequence,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard, gameCloth, TABLE_VIGNETTE, useMatPicture, useUnplayable, sortHand, type TableCelebration } from "@pbgo/table"
import { tableLight } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { signed } from "../../lib/history"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  bandOf,
  bidCard,
  type BidKind,
  bidPose,
  bidRowPose,
  bonusPoses,
  CARD,
  cardScaleOf,
  chairIds,
  dealtFrom,
  GHOST,
  ghostFrom,
  ghostPileSpot,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  leadSpot,
  type Line,
  lines,
  plateSettingsOf,
  trickBox,
  trickPose,
  nextTrickPose,
  tricksPoses,
} from "./layout"
import { type Arrival, type Gather, PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, type Faces, useFaces } from "./textures"
import { bandOfBid, type BidCard, bidCardsOf, cardName, type Choice, type ClientAction, handState, NO_CHOICE, type Press, pressBid, pressDeclaration, pressHand, type Step } from "./turn"

/** The two buttons that say what the Tigress is played as: a little wider than the kit's, with larger words, since what they say is the whole choice */
const DECLARATION_SETTINGS = { ...HAND_ACTION_SETTINGS, width: 0.74, label: 0.12 }
/** The same on a phone, whose hand is held small: buttons a finger finds, with words that are read */
const DECLARATION_PHONE_SETTINGS = { ...HAND_ACTION_SETTINGS, width: 0.92, depth: 0.29, label: 0.15 }
/** The short side of a window, in pixels, under which it is a phone's */
const PHONE = 500

/** The light of the table (`TABLE_LOOKS` of the kit) */
const LIGHT = tableLight("skull-king")


/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) and not the folder's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** A bid card face down lies crosswise, a quarter turn round, so that the crowned skull of its back reads upright, as in the booklet's picture (p. 6) */
const BID_DOWN_YAW = Math.PI / 2

/** No card waits for its turn to come in: the cards of a table that was just opened are where they lie */
const NO_ENTRANCES: ReadonlyMap<number, Arrival> = new Map()

/** What falls on the winners at the end of the game: coins, in the golds of its art (the owner's pick) */
const CELEBRATION: TableCelebration = { kind: "coins", colors: ["#e2a434", "#eec43d", "#f6dd62", "#ca9140", "#ad713b"] }

export type SceneProps = {
  view: PlayerView
  /** The faces and the backs of the cards, the bid cards, the suits, the names of the special faces and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** What the viewer sends: a bid, a card, the deal. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the board offers now and what the viewer has picked (`turn.ts`), which the screen around the table holds too, since the ticker says what to do for it */
  step: Step
  choice: Choice
  onChoice: (choice: Choice) => void
  /** The card picked before the viewer's turn, by its id, and the press that picks it or puts it back */
  ahead: number | null
  onAhead: (card: number) => void
  /** What the last move did and when, from the log (`timelineOf`): the cards that came into the trick, the bid cards that came to a seat, the tricks gathered, the round dealt, and the card that won the trick lying in the middle */
  timeline: Timeline
  /** The last move is one this board watched come (`playing` of `useMoveClock`), and it is still playing out (`busy`): a table that was opened or reloaded is drawn as it is, and nothing flies */
  playing: boolean
  busy: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`), and so do the cards of the opening deal */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The order of the suits in the viewer's hand, then of the special faces after them, the weakest first: the Escapes, the Tigress, the Mermaids, the Pirates and the Skull King */
const SPECIAL_ORDER: readonly string[] = ["escape", "tigress", "mermaid-alyra", "mermaid-sirena", ...SPECIAL_KEYS.filter((key) => key.startsWith("pirate-")), "skull-king"]

/** The viewer's hand as they hold it: suit by suit in the order of the booklet, each by its numbers, then the special cards, the weakest first. The engine keeps a hand in the order it was dealt; the board sorts it as it likes */
export function sortedHand(hand: readonly Face[]): Face[] {
  const rank = (face: Face) => {
    const card = CARDS[face.type]
    return card.kind === "suited" ? SUITS.indexOf(card.suit) * 100 + card.number : 1000 + SPECIAL_ORDER.indexOf(face.type)
  }
  // The kit's rule of a sorted hand (`sortHand`): by the keys, then by id
  return sortHand(hand, rank)
}

/** The word under a player's name, after their points: once the bids are shown, the tricks they took over their bid (`taken`, the ones that have landed in their row); once the round is scored, the points it gave them */
function statusOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"], taken: number): string | undefined {
  // once the round is scored the plate writes its points itself, before the total (`roundPointsOf`)
  if (view.phase.kind === "between" || view.phase.kind === "over") return undefined
  return player.bid === null ? undefined : fill(words.tricksStatus, { tricks: taken, count: player.bid })
}

/** What the round that was just scored gave a player, for their plate: between two rounds and once the game is over */
function roundPointsOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"]): { roundPoints?: number; roundPointsText?: string } {
  if (view.phase.kind !== "between" && view.phase.kind !== "over") return {}
  const points = view.sheet.at(-1)?.points[view.players.findIndex((other) => other.id === player.id)]
  return points === undefined ? {} : { roundPoints: points, roundPointsText: fill(words.roundPoints, { points: signed(points) }) }
}

/** The face of a bid card for the bid it shows: the one that prints 0 to 4, or the one that prints 5 to 9 */
const bidFaceOf = (faces: Faces, bid: number | null) => ((bid ?? 0) >= 5 ? faces.bidHigh : faces.bidLow)

/** The pool of light over the band of a number of a bid card, laid on the card's own face (its children are drawn in its frame: x across it, y up it), which travels and turns with it */
function BandLight({ band, state }: { band: number; state: CardState }) {
  const { z, depth } = bandOf(band, CARD.height)
  return (
    <group position={[0, -z, 0.002]} rotation-x={Math.PI / 2}>
      <LightPool size={{ width: CARD.width * 0.78, height: depth * 0.92 }} state={state} position={[0, 0, 0]} />
    </group>
  )
}

/** The zone of the trick, where a card of the hand is let go to play it, and the room round the trick it takes in */
const TRICK_DROP = "trick"
const TRICK_ROOM = 0.6

function World({ view, catalog, pointsText, onAction, sending: busy, step, choice, onChoice, ahead, onAhead, timeline: told, playing, busy: moving, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const viewport = useViewport()
  const declaration = Math.min(viewport.width, viewport.height) < PHONE ? DECLARATION_PHONE_SETTINGS : DECLARATION_SETTINGS
  const lettering = useLettering()
  const { theme } = useSiteSettings()
  const seatTheme = useSeatTheme()
  const faces = useFaces(catalog)
  const { words } = catalog
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  // The line of every chair, along the axis of its seat: the plate, the play area and the hand, in the frame of the seat; at two players Graybeard's ghost has a chair of his own
  const chairs = chairIds(ids)
  const placed = lines(chairs, meId)
  const count = chairs.length + (meId ? 0 : 1)
  const plates = plateSettingsOf(count)
  // What the last move did, while it is one this board watched come: a table that was opened or reloaded is drawn as it is
  const timeline = playing ? told : null
  const entrances = timeline?.entrances ?? NO_ENTRANCES
  // the cards of the hands come in from above the middle when a round is dealt. None lies in a hand while the start screen is up before the opening deal, so that the deal is seen
  const dealing = !!timeline?.dealt
  const beforeDeal = dealing && !!onStartScreen
  const entering = dealing && !onStartScreen ? dealtFrom(count) : undefined
  const lineOfChair = (playerId: string | null) => placed.get(playerId ?? GHOST)

  /**
   * A card of the table that does nothing when pressed (a card of the trick, a bid shown, a bonus card) is held up by a click, in 3D in the middle of the screen over a darkened table, to be read (`CardFocus` of the kit, as Courtisans holds its missions),
   * and laid back by another. A card of the viewer's own hand is never held up (the owner, 2026-12-14)
   */
  const [focus, setFocus] = useState<{ id: number | string; front: Texture; back: Texture } | null>(null)
  const zoom = (id: number | string, front: Texture, back: Texture = faces.back) => setFocus((now) => (now?.id === id ? null : { id, front, back }))
  /** A card of the table while it is held up: it keeps its slot under another key, not drawn, so that the card with its id flies from there and back */
  const held = (card: ZoneCard): ZoneCard => (focus !== null && focus.id === card.id ? { ...card, key: `held-${String(focus.id)}`, id: undefined, hidden: true } : card)
  /** What the viewer pressed: a card picked or put back, or a move sent. A move waits for the answer to the last one */
  const apply = (press: Press | null) => {
    if (!press || busy) return
    setFocus(null)
    if (press.kind === "choose") onChoice(press.choice)
    else onAction(press.action)
  }
  const named = (face: Face) => cardName(face, words, catalog.suits, catalog.specials)
  // A special card tells what it does above the hand while it is looked at, in the hand or in the trick (the kit's card hint); a suited card has no power to tell
  const hintOf = (face: Face) => (CARDS[face.type].kind === "special" ? { title: catalog.specials[face.type as SpecialKey], text: catalog.effects[face.type as SpecialKey] } : null)

  /** Where a card that came into the trick with the last move comes from: the left end of the hand of the player who played it, or the top of Graybeard's pile (the viewer's own come out of the hand held on the screen, which the card remembers) */
  const originOf = (id: number): Pose | undefined => {
    const arrival = entrances.get(id)
    if (!arrival || (arrival.by !== null && arrival.by === meId)) return undefined
    const line = lineOfChair(arrival.by)
    if (!line) return undefined
    if (arrival.by === null) return { ...ghostFrom(line, count, (view.ghost?.cards ?? 0) + 1), delay: arrival.delay }
    const holding = view.players.find((player) => player.id === arrival.by)?.cards ?? 0
    return { ...heldFrom(line.seat, holding + 1, count), delay: arrival.delay }
  }
  /** A card of the trick as the table draws it, at the slot of the chair that played it: its face, and where it comes from when it came with the last move; a click zooms it */
  const trickCard = (play: PublicPlay, order: number, extra: Partial<ZoneCard> = {}): { card: ZoneCard; pose: Pose } => {
    const line = lineOfChair(play.playerId)!
    const origin = originOf(play.card.id)
    const front = faces.face(play.card.type)
    return {
      pose: trickPose(line.seat, count, order, play.card.id),
      card: held({ key: play.card.id, id: play.card.id, front, back: faces.back, ...(origin ? { from: origin } : {}), onPress: () => zoom(play.card.id, front), ariaLabel: named(play.card), hint: hintOf(play.card), ...extra }),
    }
  }
  // The trick going on, in a line in the order it was played; and the last trick won, which lies in the middle until the next card is played (reading 11), its winning card lifted and lit
  const winning = view.lastTrick && view.lastTrick.plays.some((play) => play.card.id === told.lastWinner) ? told.lastWinner : null
  const trick = [
    ...(view.lastTrick?.plays ?? []).map((play, i) => trickCard(play, i, play.card.id === winning ? { state: "selected" } : {})),
    ...view.trick.map((play, i) => trickCard(play, i)),
  ]

  // The tricks gathered with the last move: each card lies at its slot until its trick sets out, then flies, face down, to the tricks of the winner (`useSequence`, the kit's clock of a state that changes on a clock)
  const gathers = timeline && moving ? timeline.gathers : []
  const sequence = useSequence({
    active: gathers.length > 0,
    start: { set: 0 },
    final: { set: gathers.length },
    steps: gathers.map((gather, i) => [gather.at * 1000, { set: i + 1 }] as const),
    key: timeline?.v ?? 0,
  })
  const setOut = sequence.state?.set ?? gathers.length
  /** How many tricks a chair has taken this round, as the view counts them (the one that lies won in the middle included) */
  const tricksOf = (chair: string | null) => (chair === null ? (view.ghost?.tricks ?? 0) : (view.players.find((player) => player.id === chair)?.tricks ?? 0))
  /** How many tricks still lie in the middle or fly to a player: their row waits for them */
  const pendingTricks = (chair: string) => (view.lastTrick && (view.lastTrick.winner ?? GHOST) === chair ? 1 : 0) + gathers.filter((gather) => (gather.winner ?? GHOST) === chair).length
  const gatheredCards = gathers.flatMap((gather: Gather, g) => {
    const goes = g < setOut
    const winnerLine = lineOfChair(gather.winner)
    return gather.plays.map((play, order) => {
      const line = lineOfChair(play.by)!
      const at = trickPose(line.seat, count, order, play.card.id)
      const origin = originOf(play.card.id)
      // it lands at the end of the winner's row, after the tricks they show and those gathered to them before it in this move
      const before = gathers.slice(0, g).filter((other) => other.winner === gather.winner).length
      const target = goes && winnerLine ? nextTrickPose(winnerLine, count, tricksOf(gather.winner) - pendingTricks(gather.winner ?? GHOST) + before) : at
      return { pose: target, card: { key: `gathered-${play.card.id}`, id: play.card.id, front: faces.face(play.card.type), back: faces.back, ...(origin && !goes ? { from: origin } : {}) } satisfies ZoneCard }
    })
  })
  // The trick that lay in the middle when the round was dealt, and goes back to be shuffled with the rest
  const cleared = dealing && moving && !onStartScreen ? (timeline?.cleared ?? []) : []

  // The card under the pointer is brought forward in the hand, over its neighbours
  const [hovered, setHovered] = useState<number | null>(null)
  const hand = beforeDeal ? [] : sortedHand(view.me?.hand ?? [])
  const raised = hand.findIndex((face) => face.id === hovered)
  const shown = useUnplayable()
  // A card the viewer may play can also be dragged onto the trick in the middle, which lights up while it is held and fully under the pointer: let go there, it is played as a press plays it (the Tigress is picked, and asks what she is played as)
  const drag = useHandDrag()
  const dragState = useDragState()
  const trickArea = trickBox(count)
  useDropZones(meId && step.kind === "play" && !busy ? [{ id: TRICK_DROP, shape: rectShape((trickArea.minX + trickArea.maxX) / 2, (trickArea.minZ + trickArea.maxZ) / 2, trickArea.maxX - trickArea.minX + TRICK_ROOM, trickArea.maxZ - trickArea.minZ + TRICK_ROOM) }] : [])
  const trickLit = dropLit(dragState, TRICK_DROP, undefined)
  /** A card of the viewer's hand: on their turn it can be played, or is dark when the lead suit forbids it (`handState`); a press plays it, or picks the Tigress; off their turn it only lifts under the pointer */
  const handCard = (face: Face, local: (pose: Pose) => Pose): ZoneCard => {
    const state = step.kind === "play" && ahead === face.id ? "selected" : shown(handState(step, choice, face, busy))
    const front = faces.face(face.type)
    const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
    const base = { key: face.id, id: face.id, front, back: faces.back, onHover, hint: hintOf(face) }
    // Before the viewer's turn a press picks the card to play when it comes, with no light on the hand (`ready`): the one picked rises as a picked card does, and stays up on the turn until it goes by itself
    if (step.kind === "ahead" && !busy && step.cards.includes(face.id)) return { ...base, state: ahead === face.id ? "selected" : "ready", onPress: () => onAhead(face.id), ariaLabel: fill(words.playNamed, { card: named(face) }) }
    if (state === "base") return { ...base, ariaLabel: named(face) }
    if (state === "disabled") return { ...base, state }
    return {
      ...base,
      state,
      onPress: () => apply(pressHand(step, choice, face)),
      ariaLabel: fill(words.playNamed, { card: named(face) }),
      ...drag({
        key: face.id,
        local,
        scale: cardScaleOf(count),
        dropOn: [TRICK_DROP],
        // the Tigress let go on the trick is picked, never put back: what she is played as is the two buttons beside the hand
        onDrop: () => (choice.tigress === face.id ? undefined : apply(pressHand(step, choice, face))),
      }),
    }
  }

  // The bids: the viewer's bid cards across the middle while they bid, each number of them pressed to bid it; the cards leave once every bid is in
  const bidding = step.kind === "bid"
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const touchOf = (key: string) => touches[key] ?? NO_TOUCH
  const touched = (key: string) => (touch: Touch) => setTouches((now) => ({ ...now, [key]: touch }))
  const bidCards = bidding ? bidCardsOf(step.max) : []
  const mine = bidding && step.bid !== null ? bandOfBid(step.bid) : null

  // The lead suit waits for the trick before to set out: beside its cards, it would say the suit of another trick
  const lead = view.phase.kind === "play" && view.phase.led && setOut >= gathers.length ? faces.suit(view.phase.led) : null
  const spot = leadSpot(count)

  // The cards that can be held up that are on the table now: the one held up is laid back when its card is no longer there
  const alive = new Set<number | string>([
    // a card held up stays in its zone under another key, hidden
    ...trick.map(({ card }) => (card.hidden ? focus?.id : card.id) as number | string),
    ...view.players.flatMap((player) => [...(player.captured ?? []).map((face) => `bonus-${face.id}`), `bid-${player.id}`]),
  ])
  if (focus && !alive.has(focus.id)) setFocus(null)

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const shown = player.bid !== null
        const bidFrom = timeline?.bids.get(player.id)
        const holding = player.cards
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the play area, in the frame of the seat, turned as the name reads: the avatar and the name, the points, and the bid once shown or the points of the round once scored */}
            <PlayerSeat id={player.id} frame={line.seat} above={joinBoxes([line.play, line.hand])!} settings={plates} line={pointsText(player.total)} status={statusOf(player, view, words, Math.max(0, player.tricks - pendingTricks(player.id)))} {...roundPointsOf(player, view, words)} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it; how many cards it holds is all anybody sees of it. The viewer's own is held on the screen */}
            {!viewer && <HeldHand count={beforeDeal ? 0 : holding} frame={line.seat} layout={(n) => heldLayout(n, line.seat, count)} size={CARD_SIZE} back={faces.back} {...(entering ? { enter: entering, stagger: 0.05 } : {})} shadow={heldShadowOf(count)} />}
            {/* The bid card, in the play area: face down and crosswise as soon as the player has bid, a fist on the table (p. 6); face up once every bid is shown, the number bid lit on it, and face down again for a bid of ten (both cards face down, p. 6) */}
            {(player.hasBid || shown) && (
              <Card
                key={`bid-${player.id}`}
                id={`bid-${player.id}`}
                target={bidTarget(line, count, shown && (player.bid ?? 0) < 10)}
                {...(bidFrom !== undefined && !viewer ? { from: { ...heldFrom(line.seat, Math.max(1, holding), count), delay: bidFrom } } : {})}
                front={bidFaceOf(faces, player.bid)}
                back={faces.bidBack}
                size={CARD_SIZE}
                {...(shown && (player.bid ?? 0) < 10 ? { onPress: () => zoom(`bid-${player.id}`, bidFaceOf(faces, player.bid), faces.bidBack), ariaLabel: fill(words.bidStatus, { count: player.bid ?? 0 }) } : {})}
                hidden={focus?.id === `bid-${player.id}`}
              >
                {shown && player.bid !== null && player.bid < 10 && <BandLight band={player.bid % 5} state="selected" />}
              </Card>
            )}
            {/* The tricks the player took this round, a row of backs, one for each, counted by their edges (p. 7: each trick stacked apart); the one that lies won in the middle, or flies to them, joins the row once it lands */}
            <TricksRow line={line} count={count} taken={Math.max(0, player.tricks - pendingTricks(player.id))} faces={faces} owner={player.id} />
            {/* Once the round is scored, the cards of their tricks that earn a bonus, face up on them (reading 6) */}
            {player.captured && player.captured.length > 0 && (
              <Zone
                layout={bonusPoses(line, count, player.captured.length)}
                size={CARD_SIZE}
                cards={player.captured.map((face) => {
                  const front = faces.face(face.type)
                  const from = timeline?.scoredAt !== null && timeline?.scoredAt !== undefined ? { ...tricksPoses(line, count, 1)[0]!, delay: timeline.scoredAt } : undefined
                  return held({ key: `bonus-${face.id}`, id: `bonus-${face.id}`, front, back: faces.back, ...(from ? { from } : {}), onPress: () => zoom(`bonus-${face.id}`, front), ariaLabel: named(face) })
                })}
              />
            )}
          </group>
        )
      })}

      {/* Graybeard's ghost, at a table of two (p. 15): his plate, his pile face down, and the tricks he took */}
      {view.ghost && placed.get(GHOST) && <Ghost line={placed.get(GHOST)!} count={count} cards={beforeDeal ? 0 : view.ghost.cards} tricks={Math.max(0, view.ghost.tricks - pendingTricks(GHOST))} faces={faces} name={words.ghost} color={theme.foreground} seatTheme={seatTheme} plates={plates} font={lettering.display} weight={lettering.weight} entering={entering} />}

      {/* The viewer's hand, held at the bottom left of the screen, sorted by suit */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map((face) => handCard(face, screen.local))} />
              {/* The Tigress picked: what she is played as, a Pirate or an Escape (p. 10), the two buttons just right of the hand, the one action of the hand that has no object */}
              {step.kind === "play" && choice.tigress !== null && (
                <>
                  <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} settings={declaration} index={1} tone="primary" label={words.asPirate} disabled={busy} onPress={() => apply(pressDeclaration(step, choice, "pirate"))} />
                  <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} settings={declaration} index={0} tone="neutral" label={words.asEscape} disabled={busy} onPress={() => apply(pressDeclaration(step, choice, "escape"))} />
                </>
              )}
            </>
          )}
        </ScreenHand>
      )}

      {/* Where a card dragged from the hand is let go to play it: the trick, lit while a card is held and fully under the pointer */}
      {trickLit && <ZoneGlow frame={{ x: (trickArea.minX + trickArea.maxX) / 2, z: (trickArea.minZ + trickArea.maxZ) / 2 }} size={{ width: trickArea.maxX - trickArea.minX, depth: trickArea.maxZ - trickArea.minZ }} state={trickLit} />}
      {/* The trick in the middle, in a line in the order it was played, and the last trick won while it lies there */}
      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      {/* The tricks gathered with the last move, flying to their winner */}
      <Zone layout={gatheredCards.map(({ pose }) => pose)} size={CARD_SIZE} cards={gatheredCards.map(({ card }) => card)} />
      {/* The last trick of the round before, gone back to be dealt again */}
      <Zone layout={cleared.map(() => dealtFrom(count))} size={CARD_SIZE} cards={cleared.map((play) => ({ key: `cleared-${play.card.id}`, id: play.card.id, front: faces.face(play.card.type), back: faces.back }))} />

      {/* The lead suit of the trick, its pictogram at the left of its first card: what the cards that follow must be, when they can (p. 7) */}
      {lead && <Picture texture={lead} width={spot.size} at={{ x: spot.x, z: spot.z }} lift={0.012} />}

      {/* The viewer's bid cards across the middle while they bid: each number printed on them is pressed to bid it, the one bid stays lit until every bid is in (p. 6) */}
      {bidCards.map((card, k) => (
        <BidRowCard key={card.kind} card={card} k={k} kinds={bidCards.map((each) => each.kind)} chairs={count} max={step.kind === "bid" ? step.max : 0} mine={mine} faces={faces} words={words} busy={busy} touchOf={touchOf} touched={touched} onBid={(amount) => apply(pressBid(step, amount))} />
      ))}

      {/* A card of the table held up to be read */}
      <CardFocus card={focus ? { id: focus.id, front: focus.front, back: focus.back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** Where a player's bid card lies: face up in their play area once shown, else face down and crosswise */
function bidTarget(line: Line, count: number, up: boolean): Pose {
  const pose = bidPose(line, count, up)
  return up ? pose : { ...pose, quaternion: pose.quaternion.clone().multiply(crosswise) }
}

/** A quarter turn about the card's own normal: what lays a bid card crosswise */
const crosswise = (() => {
  const pose = onTable(0, 0, { yaw: BID_DOWN_YAW })
  const flat = onTable(0, 0)
  return flat.quaternion.clone().invert().multiply(pose.quaternion)
})()

/** One of the viewer's bid cards across the middle: the card, and over each number it prints that can be bid now an invisible area that bids it, lit under the pointer, the number bid lit until every bid is in */
function BidRowCard({
  card,
  k,
  kinds,
  chairs,
  max,
  mine,
  faces,
  words,
  busy,
  touchOf,
  touched,
  onBid,
}: {
  card: BidCard
  k: number
  kinds: readonly BidKind[]
  chairs: number
  max: number
  mine: { kind: BidCard["kind"]; band: number } | null
  faces: Faces
  words: ClientCatalog["words"]
  busy: boolean
  touchOf: (key: string) => Touch
  touched: (key: string) => (touch: Touch) => void
  onBid: (amount: number) => void
}) {
  const lettering = useLettering()
  const { theme } = useSiteSettings()
  const ten = card.kind === "ten"
  const pose = bidRowPose(k, kinds, chairs)
  const size = bidCard(chairs, kinds)
  const target = ten ? { ...pose, quaternion: pose.quaternion.clone().multiply(crosswise) } : pose
  const front = card.kind === "high" ? faces.bidHigh : faces.bidLow
  const bands = Array.from({ length: card.count }, (_, band) => ({ band, amount: card.first + band })).filter(({ amount }) => amount <= max)
  return (
    <>
      <Card key={`bid-row-${card.kind}`} id={`bid-row-${card.kind}`} target={target} from={{ ...dealtFrom(), delay: 0.1 * k }} front={front} back={faces.bidBack} size={CARD_SIZE} shadow>
        {!ten &&
          bands.map(({ band }) => {
            const key = `${card.kind}-${band}`
            const picked = mine?.kind === card.kind && mine.band === band
            const touch = touchOf(key)
            const lit = picked ? "selected" : touch.hovered || touch.focused || touch.pressed ? effectiveState("interactive", touch) : null
            return lit ? <BandLight key={key} band={band} state={lit} /> : null
          })}
      </Card>
      {bands.map(({ band, amount }) => {
        const key = `${card.kind}-${band}`
        const { z, depth } = ten ? { z: 0, depth: size.width } : bandOf(band, size.height)
        return (
          <Hotspot
            key={key}
            at={{ x: pose.position.x, z: pose.position.z + z, yaw: 0 }}
            width={ten ? size.height : size.width * 0.86}
            depth={depth}
            hitY={0.04}
            ariaLabel={fill(words.bidNumber, { count: amount })}
            {...(busy ? {} : { onPress: () => onBid(amount) })}
            onTouch={touched(key)}
          />
        )
      })}
      {/* The two cards face down are the booklet's bid of ten (p. 6), and print no number: the table writes it on them */}
      {ten && <TableText text={String(card.first)} style={{ color: theme.foreground, outline: theme.background, weight: lettering.weight }} height={size.width * 0.5} position={[pose.position.x, 0.1, pose.position.z]} font={lettering.display} capsCentred />}
      {ten && mine?.kind === "ten" && <LightPool size={{ width: size.height, height: size.width }} state="selected" position={[pose.position.x, 0.03, pose.position.z]} />}
      {ten && mine?.kind !== "ten" && (touchOf("ten-0").hovered || touchOf("ten-0").focused) && <LightPool size={{ width: size.height, height: size.width }} state={effectiveState("interactive", touchOf("ten-0"))} position={[pose.position.x, 0.03, pose.position.z]} />}
    </>
  )
}

/** The tricks a chair took this round: a row of backs in its play area, one for each */
function TricksRow({ line, count, taken, faces, owner }: { line: Line; count: number; taken: number; faces: Faces; owner: string }) {
  return <Zone layout={tricksPoses(line, count, taken)} size={CARD_SIZE} cards={Array.from({ length: taken }, (_, i) => ({ key: `trick-${owner}-${i}`, front: faces.back, back: faces.back }))} />
}

/** Graybeard's ghost at a table of two: his plate, which reads his name, his pile face down where a hand would be, and the tricks he took in his play area */
function Ghost({
  line,
  count,
  cards,
  tricks,
  faces,
  name,
  color,
  seatTheme,
  plates,
  font,
  weight,
  entering,
}: {
  line: Line
  count: number
  cards: number
  tricks: number
  faces: Faces
  name: string
  color: string
  seatTheme: ReturnType<typeof useSeatTheme>
  plates: ReturnType<typeof plateSettingsOf>
  font: string
  weight: number
  entering: Pose | undefined
}) {
  const scale = cardScaleOf(count)
  return (
    <group>
      <Seat nickname={name} color={color} theme={seatTheme} frame={line.seat} above={joinBoxes([line.play, line.hand])!} settings={plates} font={font} nameStyle={{ weight }} lineStyle={{ weight }} />
      <Pile frame={ghostPileSpot(line)} count={cards} size={CARD_SIZE} back={faces.back} scale={scale} limit={10} {...(entering ? { enter: entering } : {})} />
      <TricksRow line={line} count={count} taken={tricks} faces={faces} owner={GHOST} />
    </group>
  )
}

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table is the colours of the settings: `surface` in the middle of the pool of light, `surfaceDark` at its edge and beyond, with no grain: the leather of the rulebook as colours
  // The table: the dark leather of the game, the squares of a sea chart, and the compass rose of the Pirate Map cards on each crossing, tone on tone
  const chart = useMatPicture(props.catalog.faces["map-1"])
  const surface = useMemo(
    () => ({ ...gameCloth("#2a1307", [{ kind: "grid", line: "#8a5c40", cells: 4, dashes: 10, width: 2.5, opacity: 0.3 }, chart && { kind: "motif", picture: chart, line: "#5e3d2c", ink: "dark", levels: [95, 150], crop: [294 / 500, 430 / 700, 92 / 500, 92 / 700], across: 4, rows: 4, drop: 0, scale: 0.2, opacity: 0.15 }]), tile: 7.6 }),
    [chart],
  )
  // A press on the empty table puts the Tigress back
  const letGo = props.choice.tigress !== null && !props.sending ? () => props.onChoice(NO_CHOICE) : undefined
  return (
    <Table round={props.view.round} celebration={CELEBRATION} camera={camera} ambience={LIGHT} photo={PHOTO} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}

/** The keys of the faces, for the tests */
export const faceKeys = (faces: readonly Face[]): CardKey[] => faces.map((face) => face.type)
