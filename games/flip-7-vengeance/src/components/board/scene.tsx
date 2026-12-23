"use client"

import { type CardFace, cardType, isFlip7, type PlayerView, type PublicSeat } from "@flip-7-vengeance/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  FELT_MAT,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  CARD_STATE_SETTINGS,
  boxShape,
  type CardState,
  dropLit,
  effectiveState,
  useDragState,
  useDropZones,
  useHandDrag,
  Glide,
  HandAction,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Pile,
  pile,
  plateScale,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type Spot,
  Table,
  TABLE_ICONS,
  type TableBox,
  type Touch,
  useLettering,
  useSettings,
  useViewport,
  DiscardPeek,
  usePeek,
  Zone,
  type ZoneCard,
  ZoneGlow,
  Burst,
  PointsPop,
  Shake,
  useCount,
} from "@pbgo/table"
import { type ReactNode, useDeferredValue, useMemo, useState } from "react"
import { cardName, isModifier } from "../../lib/cards"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { peekCards } from "./discard-peek"
import {
  areaHitY,
  CARD,
  cardScaleOf,
  cardsBox,
  chairsOf,
  choiceLineBox,
  dealtFrom,
  type Face,
  frameOf,
  HAND_SETTINGS,
  heldCardPose,
  heldPoses,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  linePoses,
  lines,
  pilePlaces,
  plateBox,
  playerLightBox,
  seatSpots,
  stickerPlaces,
  stripShift,
  zones,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS } from "./pacing"
import { Sticker } from "./stickers"
import { CARD_SIZE, useFaces } from "./textures"

/** How far the pool of light of the table reaches, in world units: a little past the far seats of a table of eight. Past it the table is the plain colour it fades into */
const POOL_RADIUS = 22

export type SceneProps = {
  view: PlayerView
  /** The pictures of the cards, the names of the cards named by words and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** The viewer turns the next card over (they pressed the draw pile) */
  onHit: () => void
  /** The viewer stays (they pressed Stay, beside their hand) */
  onStay: () => void
  /** The viewer plays the card they hold on this player */
  onTarget: (playerId: string) => void
  /** The viewer takes this card with the Steal they hold, or that was played on them */
  onSteal: (card: number) => void
  /** The viewer sends this card to the discard pile with the Discard they hold */
  onDiscard: (card: number) => void
  /** The viewer swaps these two cards with the Swap they hold */
  onSwap: (cards: [number, number]) => void
  /** The first card of a Swap the viewer has picked, which the screen around the table holds too, since the ticker says what to do next; null while none is */
  swapFirst: number | null
  onSwapFirst: (card: number | null) => void
  /** Seconds that each card turned over by the last move waits before it comes in from the draw pile, by id (`timelineOf`): the four cards of a Flip Four come one after the other */
  entrances: ReadonlyMap<number, number>
  /** The last move is still playing out: the seats say what the table said before it, until it has */
  busy: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`), and the cards of the opening deal wait with it */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The light of a choice (`ZoneGlow` of the kit) round a box of the frame of a seat, in the state the choice is in */
function Glow({ frame, box, state }: { frame: Spot; box: TableBox; state: CardState }) {
  const lit = hotspotOf({ frame, box })
  return <ZoneGlow frame={lit.at} size={{ width: lit.width, depth: lit.depth }} state={state} />
}

/** The word under a player's name when they are out of the turns: bust or stayed. A player still in has none. */
const statusOf = (status: PublicSeat["status"], words: ClientCatalog["words"]) => (status === "busted" ? words.busted : status === "stayed" ? words.stayed : undefined)

/** What a line's moments play: a count for each, raised when the table sees the thing happen (the kit's moments), so that a table opened or reloaded plays none */
type Plays = { banked: number; bust: number; flip7: number; points: number; big: boolean }

/** A Flip 7 is announced over the whole screen first (the game's announcement, about 2.4 s): its points pop and its light bursts as the announcement leaves */
const AFTER_ANNOUNCEMENT = 1.6

/**
 * The moments of a player's line, the kit's, as in Flip 7's board: when a player stays the points of their line pop up over it, a Flip 7 bursts in the accent of the game, and a bust shakes the line and rings dark red under it. They follow what the
 * seat says once the last move has played out (`said`), so a bust that comes with a card of a Flip Four shakes when that card has landed.
 */
function LineMoments({ status, score, flip7, at, scale, cardsWide, accent, children }: { status: PublicSeat["status"]; score: number; flip7: boolean; at: { x: number; z: number }; scale: number; cardsWide: number; accent: string; children: ReactNode }) {
  const [seen, setSeen] = useState(status)
  const [plays, setPlays] = useState<Plays>({ banked: 0, bust: 0, flip7: 0, points: 0, big: false })
  if (status !== seen) {
    setSeen(status)
    if (status === "busted") setPlays((p) => ({ ...p, bust: p.bust + 1 }))
    else if (seen === "active" && status === "stayed" && score > 0) setPlays((p) => ({ ...p, banked: p.banked + 1, points: score, big: flip7, flip7: flip7 ? p.flip7 + 1 : p.flip7 }))
  }
  return (
    <>
      <Shake play={plays.bust}>{children}</Shake>
      <PointsPop play={plays.banked} text={`+${plays.points}`} at={at} height={(plays.big ? 1.5 : 0.95) * scale} y={0.35} delay={plays.big ? AFTER_ANNOUNCEMENT : 0} style={plays.big ? { color: accent, outline: "rgba(16, 18, 22, 0.75)", weight: 900 } : undefined} />
      <Burst play={plays.bust} at={at} size={Math.max(1.4 * scale, cardsWide * 0.5)} color="#c8323c" rays={0} />
      <Burst play={plays.flip7} at={at} size={Math.max(1.6 * scale, cardsWide * 0.55)} color={accent} delay={0.2} />
    </>
  )
}

/** A player's total, which counts up (or down) to its new value when a round is scored (the kit's `useCount`) */
function CountedSeat({ total, pointsText, ...props }: { total: number; pointsText: (points: number) => string } & Omit<Parameters<typeof PlayerSeat>[0], "line">) {
  const shown = useCount(total)
  return <PlayerSeat {...props} line={pointsText(shown)} />
}

/** The player whose line holds the card `id`, for the choice of a card (a view lists the cards a Swap, a Steal or a Discard may reach, not the line each is in) */
const ownerOf = (view: PlayerView, id: number) => view.players.find((player) => player.cards.some((card) => card.id === id))?.id ?? null

/** The card a player holds and chooses where it goes, and who holds it: an Action or Modifier card to play on a player, a Steal to take a card with, a Swap or a Discard */
const holdingOf = (phase: PlayerView["phase"]) => (phase.kind === "target" || phase.kind === "steal" || phase.kind === "swap" || phase.kind === "discard" ? phase : null)

function World({ view, catalog, pointsText, onHit, onStay, onTarget, onSteal, onDiscard, onSwap, swapFirst, onSwapFirst, entrances, busy, held }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout, of its pace and of the hand the viewer holds a card in
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 3 })
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, the display font for names, buttons and counts, else the kit's own
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words, names } = catalog
  const { nickname } = useGame()
  // The accent of the game, which a Flip 7 bursts and pops in
  const { theme } = useSiteSettings()
  const accent = theme.accent
  const meId = view.me
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const spots = useMemo(() => seatSpots(ids, meId), [key, meId])
  const placed = useMemo(() => lines(spots, meId), [spots, meId])
  // the chairs of the table, and the size every card of its surface has: the lines, the cards set aside, the piles and the card a player holds
  const chairs = chairsOf(ids.length, meId !== null)
  const cardScale = cardScaleOf(chairs)
  // the plane that takes the press of an area lies above the cards under it, which rise under the pointer in this game's look
  const areaY = areaHitY(cardScale, CARD_STATE_SETTINGS.hoverLift)
  const areas = useMemo(() => zones(placed, chairs), [placed, chairs])
  const { deck, discard } = pilePlaces()
  const phase = view.phase
  const myTurn = phase.kind === "turn" && phase.player === meId
  // What the viewer chooses now, and the card they hold for it: a player to play it on, a card to take, two cards to swap, a card to discard
  const holding = holdingOf(phase)
  const viewerHolds = holding !== null && holding.player === meId
  const targeting = viewerHolds && holding.kind === "target" ? holding : null
  // A Steal the viewer can use themselves takes a card in one press: the cards of the other lines are lit, as they are for a Steal that was played on them, and giving the Steal to another player is a press on their name. With the whole area of a
  // player to press, a press on the card one wants gave its owner the Steal
  const stealing = targeting !== null && targeting.cards.length > 0
  const picking = viewerHolds && (holding.kind !== "target" || stealing) ? holding : null
  // While the discard pile has no card the draw pile and the card between the piles lie centred on the table; when it gets its first card they glide to their places and stay there for the rest of the game (Flip 7's)
  const [discardSeen, setDiscardSeen] = useState(view.discard.length > 0)
  if (!discardSeen && view.discard.length > 0) setDiscardSeen(true)
  const shift = discardSeen ? 0 : stripShift()
  const dealt = dealtFrom(chairs, shift)
  // What the visitor does to the area of each player that can get the card the viewer holds (the pointer over it, the keyboard focus on it, the pointer down): the cards under it are lit from it
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  // The card the viewer holds that picks a player can also be dragged out of the hand onto that player: their area is the zone, lit as it is for a press, fully under the pointer, and a drop there plays it on them
  const drag = useHandDrag()
  const dragState = useDragState()
  const dropTargets = !targeting || busy ? [] : stealing && meId ? [meId] : targeting.targets
  useDropZones(dropTargets.flatMap((id) => (areas.get(id) ? [{ id: playerDrop(id), shape: boxShape(areas.get(id)!.box, areas.get(id)!.frame) }] : [])))

  // What a seat says, the word under the name and the total, and whether its line lies face down, is what the table said before the last move until the move has played out: a player who busts with the third card of a Flip Four is not out before
  // that card has landed
  const now = useMemo(() => new Map(view.players.map((player) => [player.id, { status: player.status, total: player.total }])), [view.players])
  const [settled, setSettled] = useState(now)
  if (!busy && settled !== now) setSettled(now)
  const said = busy ? settled : now

  // A card the last move turned over comes in from above the draw pile after the time the timeline gives it, so that they come one after the other. Every other card is where it was, or flies from where it lay: the table remembers where a card
  // with the same id was a moment ago. The cards of the opening deal wait for the start screen to go. `from` is where a card comes in from, in the frame of the group it is in
  const entranceOf = (face: CardFace, origin: Pose = dealt): Pose | null => {
    const delay = entrances.get(face.id)
    return delay === undefined ? null : { ...origin, delay }
  }
  const cardOf = (face: CardFace, extra: Partial<ZoneCard> = {}, origin?: Pose): ZoneCard => ({
    key: face.id,
    id: face.id,
    front: faces.face(face.type),
    back: faces.back,
    from: entranceOf(face, origin),
    // A Special Number or an Action card tells what it does above the hand while it is looked at (the kit's card hint)
    hint: face.type in catalog.effects ? { title: names[face.type]!, text: catalog.effects[face.type]! } : null,
    ...extra,
  })

  // A card of a line that the viewer can choose now: one to take with a Steal, one to discard, or one of the two of a Swap. The first card of a Swap stands picked, and the cards of its line wait, since the two must be of two different lines
  const choosable = new Set(picking?.cards ?? [])
  const firstOwner = swapFirst !== null ? ownerOf(view, swapFirst) : null
  const choiceOf = (face: CardFace, owner: string): Partial<ZoneCard> => {
    if (!picking || !choosable.has(face.id)) return {}
    const label = (word: string) => fill(word, { card: cardName(face.type, names), target: nickname(owner) })
    if (picking.kind === "steal" || picking.kind === "target") return { state: "interactive", onPress: () => onSteal(face.id), ariaLabel: label(words.stealCard) }
    if (picking.kind === "discard") return { state: "interactive", onPress: () => onDiscard(face.id), ariaLabel: label(words.discardCard) }
    if (swapFirst === face.id) return { state: "selected", onPress: () => onSwapFirst(null), ariaLabel: label(words.swapCard) }
    if (swapFirst !== null && firstOwner === owner) return {}
    return { state: "interactive", onPress: () => (swapFirst === null ? onSwapFirst(face.id) : onSwap([swapFirst, face.id])), ariaLabel: label(words.swapCard) }
  }

  // The engine's discard pile is top first and a pile layout is bottom first
  const discarded = [...view.discard].reverse()
  // The pointer on the discard pile opens a small window over it with what it holds (the aid `discard-view`)
  const peek = usePeek()
  // The card another player holds lies between the piles, face up for everybody; the viewer holds theirs at the bottom left of the screen
  const othersCard = holding && !viewerHolds ? [cardOf(holding.card, {}, dealtFrom(chairs))] : []

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        // Everything of the player lies in the frame of their seat, which faces the middle of the table: from the middle outward, the plate, the line (the Number cards, then the Modifier cards on their right), the cards set aside
        const frame = frameOf(line)
        const seat = said.get(player.id) ?? now.get(player.id)!
        // In the break between two rounds, once the last move has played out, the plate reads what the round gave the player before their total, as in Flip 7's board
        const roundPoints = view.phase.kind === "between" && !busy ? (view.rounds.at(-1)?.[view.players.indexOf(player)] ?? null) : null
        // A busted player turns their cards face down (the booklet, p. 3 of the French edition; open point 20) until the next round
        const out = seat.status === "busted"
        const face: Face = out ? "down" : "up"
        const pickable = !!targeting && targeting.targets.includes(player.id) && !(stealing && player.id === meId)
        // A player who can get the card the viewer holds has their cards in the state `interactive`, and the table raises it to `hover` and `pressed` from what the visitor does to their area
        const touch = touches[player.id] ?? NO_TOUCH
        const areaState: CardState | undefined = dropLit(dragState, playerDrop(player.id), pickable ? effectiveState("interactive", touch) : undefined)
        // A Steal the viewer can use is given to a player by their name alone, since their cards are the ones to take
        const area = hotspotOf(stealing ? { frame, box: plateBox(line) } : areas.get(player.id)!)
        const playerLit = areaState !== undefined && (!stealing || areaState !== "interactive")
        const cardsIn = (list: readonly CardFace[]) => (held ? [] : list.map((card) => cardOf(card, areaState && !stealing ? { state: areaState } : out ? {} : choiceOf(card, player.id))))
        const numbers = player.cards.filter((card) => !isModifier(card.type))
        const modifiers = player.cards.filter((card) => isModifier(card.type))
        // The BUST! stamp and the "+15 point bonus" badge lie on the table when the table says so, that is once the move has played out (`said`), and stay until the next round. A stamp is drawn only if the game document has its picture
        const { bust, bonus } = faces.stickers
        const places = stickerPlaces(line, bust?.aspect ?? 1.8, bonus?.aspect ?? 1.65)
        const bonusEarned = seat.status === "stayed" && isFlip7(player.cards.map((card) => cardType(card.type)))
        // While the viewer chooses a card of a line (to take with a Steal, to discard, to swap), a line that holds one they may choose is lit round its cards (the light of a choice, `ZoneGlow`): the cards themselves are barely lit in this game's
        // look and the ticker's sentence is for screen readers, so nothing else said which cards to press. The card under the pointer rises, and a press on it counts wherever it is on the card (`Card` of the kit takes the pointer where it lies)
        const choiceLine = !held && !out && picking !== null && [...numbers, ...modifiers].some((card) => choiceOf(card, player.id).state === "interactive")
        return (
          <group key={player.id}>
            {/* The plate stands on the side of the line that faces the middle of the table, in the frame of the seat, turned as the cards are: the name is read over the cards by the player who sits there, just above them, and it stays there
                whatever the line holds (the room the line may take places it) */}
            <CountedSeat
              id={player.id}
              frame={frame}
              above={cardsBox(line)}
              total={seat.total}
              pointsText={pointsText}
              status={statusOf(seat.status, words)}
              roundPoints={roundPoints}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {/* The line, one row: the Number cards in the order they came, then the Modifier cards in the order they came on their right, a little apart, never over another card (the owner, 2026-12-06). Every card is face up, but a busted
                line's */}
            <LineMoments status={seat.status} score={player.score} flip7={bonusEarned} at={line.at} scale={line.scale} cardsWide={Math.max(1, player.cards.length) * CARD.width * line.scale} accent={accent}>
              <Zone frame={frame} layout={linePoses(numbers.length, modifiers.length, line, face)} size={CARD_SIZE} cards={cardsIn([...numbers, ...modifiers])} />
              {/* The Action and Modifier cards a Flip Four flips wait, face up, beyond the line on the side of the player, until its four cards are done */}
              <Zone frame={frame} layout={heldPoses(player.held.length, line)} size={CARD_SIZE} cards={held ? [] : player.held.map((card) => cardOf(card, areaState && !stealing ? { state: areaState } : {}))} />
            </LineMoments>
            {/* The area of the table that is pressed to play the card the viewer holds on this player: their cards with their plate, and a little room round them. It is invisible. What shows the player the card can be played on is the light that goes
                round their plate and their cards as they lie (`ZoneGlow` of the kit: the clean light of a zone, the same in every game), lit while they can be chosen, brighter under the pointer, brightest while pressed, a player with no card yet
                too (their plate and the place of their first card): the cards themselves are barely lit in this game's look (the owner, 2026-12-06: «quand je dois cibler un joueur il faudrait une forme de highlight») */}
            {pickable && (
              <>
                <Hotspot
                  at={area.at}
                  width={area.width}
                  depth={area.depth}
                  hitY={stealing ? PLATE_HIT_Y : areaY}
                  ariaLabel={fill(words.targetPlayer, { target: nickname(player.id) })}
                  onPress={() => onTarget(player.id)}
                  onTouch={(next) => setTouches((all) => ({ ...all, [player.id]: next }))}
                />
                {/* The names of a Steal light under the pointer only: what is lit all along is the cards to take */}
                {playerLit && (
                  <Glow frame={frame} box={stealing ? plateBox(line) : playerLightBox(line, { numbers: numbers.length, modifiers: modifiers.length, held: player.held.length }, areas.get(player.id)!.box)} state={areaState} />
                )}
              </>
            )}
            {choiceLine && <Glow frame={frame} box={choiceLineBox(numbers.length, modifiers.length, line)} state="interactive" />}
            {!held && out && bust && <Sticker picture={bust} {...places.bust} />}
            {!held && bonusEarned && bonus && <Sticker picture={bonus} {...places.bonus} />}
          </group>
        )
      })}

      {/* The draw pile and the card another player holds lie in one group that glides: while the discard pile has no card they lie centred on the table, and when it gets its first card they glide to their places */}
      <Glide at={{ x: shift, z: 0 }}>
        {/* The draw pile: on the viewer's turn pressing it, or the word over it, turns the next card over (Hit). Only its size is known, so it is a count, which the pile writes under itself. An empty one is shuffled anew from the discard pile
            when a card is drawn: on the viewer's turn it stands as one card to press */}
        <Pile
          frame={{ x: deck.x, z: deck.z }}
          count={view.deck.size > 0 ? view.deck.size : myTurn && view.discard.length > 0 ? 1 : 0}
          size={CARD_SIZE}
          back={faces.back}
          scale={cardScale}
          limit={14}
          label={view.deck.size > 0}
          action={myTurn ? { label: words.hit, onPress: onHit } : undefined}
        />
        {/* The card another player holds, face up between the piles for everybody: what they do with it is the ticker's to say, and the table lights nothing for the others */}
        <Zone layout={[heldCardPose(chairs)]} size={CARD_SIZE} cards={othersCard} />
      </Glide>

      {/* The discard pile, face up: every card of it keeps its id, so the cards of a line fly there when they leave it */}
      <Zone
        frame={{ x: discard.x, z: discard.z }}
        // the discard pile grows to most of the box: its cards are laid closer as it grows, so that it never stands taller than a thin stack
        layout={pile(discarded.length, { face: "up", lean: "discard", scale: cardScale, step: Math.min(0.02, 0.4 / Math.max(1, discarded.length)) })}
        size={CARD_SIZE}
        cards={held ? [] : discarded.map((card, i) => (i === discarded.length - 1 ? { ...cardOf(card), onHover: peek.onHover } : cardOf(card)))}
      />
      <DiscardPeek at={{ x: discard.x, z: discard.z }} open={peek.open} cards={peekCards(view.discard, names, catalog.faces)} />

      {/* The viewer's hand, held at the bottom left of the screen: the card they play, when they hold one (it flies there from the draw pile, or from the cards a Flip Four set aside), and Stay just right of it on their turn, a quiet round button
          with an open hand on it and no word, no rim, no glow, as Odin's Pass is (the owner, 2026-12-06: «le bouton stay est moche il doit pas y avoir de contour»), which lies dim while they may not stay (nothing in front of them, or The Zero); the
          word `stay` is what a screen reader says */}
      {meId && (viewerHolds || myTurn) && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => {
            const hand = viewerHolds && holding ? [holding.card] : []
            return (
              <>
                <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS)} size={CARD_SIZE} cards={hand.map((card) => cardOf(card, drag({ key: card.id, local: screen.local, scale: cardScale, dropOn: dropTargets.map(playerDrop), onDrop: (target) => onTarget(String(target).slice(playerDrop("").length)) }), screen.local(dealt)))} />
                {myTurn && phase.kind === "turn" && (
                  <HandAction view={screen} count={hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} icon={TABLE_ICONS.stay} label={words.stay} disabled={!phase.canStay} onPress={onStay} />
                )}
              </>
            )
          }}
        </ScreenHand>
      )}
    </>
  )
}

/** How high the plane that takes the press of a name lies (`stealing`): on the table, since a plane as high as an area's would be seen over the edge of the cards beside the name, and take their press */
const PLATE_HIT_Y = 0.05

/** The zone of a player that the card the viewer holds is let go on */
const playerDrop = (id: string) => `player:${id}`

/** The table whose plates give the size of the plates of every table: six players, as in Flip 7's board */
const PLATES_AS_AT = 6

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the
  // debug panel edits this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of six: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  // No mat (the owner's word, 2026-12-04): the table is its edge colour, flat and endless, and the pool of light the cards lie on is the only thing on it that changes: `surface` of the game's settings in the middle, falling away to `surfaceDark`
  const surface = useMemo(() => ({ color: theme.surfaceDark, ...FELT_MAT, light: { center: theme.surface, radius: POOL_RADIUS } }), [theme.surfaceDark, theme.surface])
  return (
    <Table round={props.view.round} camera={camera} plates={plates} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
