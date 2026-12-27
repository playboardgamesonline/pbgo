"use client"

import { type Face, GUESS_HINTS, type PlayerView, type PublicSeat } from "@love-letter/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useAid } from "@pbgo/core/lib/aids-store"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { isMissing } from "@pbgo/core/lib/missing"
import {
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  centreOf,
  chairsOf,
  dropLit,
  effectiveState,
  FloorButton,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  inFrame,
  LightPool,
  NO_TOUCH,
  onTable,
  OrderBadge,
  Pile,
  plateScale,
  PlayerSeat,
  pointInFrame,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type Spot,
  Model,
  Stack,
  Table,
  type TableBox,
  type TableCelebration,
  type Touch,
  useDragState,
  useDropZones,
  useEye,
  useHandDrag,
  useLettering,
  useMatPicture,
  useSettings,
  useUnplayable,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { tableLight } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { matOf } from "./mat"
import { areaPoses, asidePoses, CARD, cardScaleOf, columnPoses, dealPlace, dealtFrom, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, type Line, lines, middlePlaces, playBox, revealedPoses, seenHand } from "./layout"
import { type Arrival, PACE_FIELDS, PACE_SETTINGS, type Reveal } from "./pacing"
import { columnCounts, tableCards } from "./middle"
import { type Holds, RevealView } from "./sequence"
import { CARD_SIZE, useFaces } from "./textures"
import { nameable } from "./guess-hints"
import { GuessRow } from "./guess-row"
import { useMedallions } from "./medallions"
import { type Choice, type ClientAction, lensIds, NO_CHOICE, pickPlayer, pressCard, pressDeck, pressGuess, pressMiddle, pressPlayer, type Press, type Step, stepOf } from "./turn"

/** The light of the table (`TABLE_LOOKS` of the kit) */
const LIGHT = tableLight("love-letter")

/** How far the pool of light of the table reaches, in world units: past it the table is its plain edge colour */
const POOL_RADIUS = 15

/** What falls on the winners at the end of the game: petals, in the colours of its cards (the owner's pick) */
const CELEBRATION: TableCelebration = { kind: "petals", colors: ["#a04d58", "#823c45", "#e5c38b", "#eece95", "#f08ab8"] }

export type SceneProps = {
  view: PlayerView
  /** The faces, the names and the card texts of the characters, the back of the cards and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** What the viewer sends: a card played (with the player it picks and the character it names), the card kept after a Chancellor, the deal of the next round. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  busy: boolean
  /** What the viewer has picked and what the board offers for it (`turn.ts`), which the screen around the table holds too, since the ticker says what to do for it: the table draws the cards in the state that fits and the screen's `onChoice` holds what is pressed */
  choice: Choice
  step: Step
  onChoice: (choice: Choice) => void
  /** Where each card that came in with the last move comes in from, and when, from the log (`timelineOf`) */
  entrances: ReadonlyMap<number, Arrival>
  /** When each player who drew a card with the last move drew it: the hand of another player gets a back then, which comes in from the deck */
  drawn: ReadonlyMap<string, number>
  /** What the last move shows to be read, while it is on the table: the faces in the middle, for the time it takes to read them */
  reveal: Reveal | null
  /** What the table still draws as it was while the last move is read (`useHolds`): the crown on the player who played, the players knocked out still in */
  holds: Holds
  /** The cards of the hands come in from the deck: the opening deal and every deal after it, and every card drawn once a move has been played, but not the cards of a table that was just opened in the middle of a game, which are where they lie */
  deal: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The word under a player's name: out of the round, or a winner of the round that has just been counted, or protected by a Handmaid. A player who is none of them has none. */
function statusOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"], still: boolean): string | undefined {
  if (still) return undefined
  if (player.out) return words.out
  if (view.phase.kind === "between" && view.phase.winners.includes(player.id)) return words.roundWinner
  if (player.shielded) return words.shielded
  return undefined
}

/** The favor tokens of a player: how wide one is, how thick beside its width (the model's own), and how far the next one lies to the right of the one it rests on, so that each can be counted */
const TOKEN = { size: 0.46, thick: 0.16, step: 0.17, most: 8 }

/** The favor tokens of a player, at the right of the plate, in the `PLATE_TRAILING` the layout keeps for them: the token of the box, one half over the other, the way they are laid down. A player who has none has nothing there: the tokens are the count */
function Tokens({ id, count, model, color }: { id: string; count: number; model: string | null; color: string }) {
  if (!model) return <Stack id={`tokens-${id}`} count={count} cap={TOKEN.most} model="disc" size={0.32} at={{ x: 0.42, z: 0 }} color={color} />
  const height = TOKEN.size * TOKEN.thick
  return Array.from({ length: Math.min(count, TOKEN.most) }, (_, i) => (
    <Model key={i} url={model} ownLight size={[TOKEN.size, height, TOKEN.size]} position={[0.2 + TOKEN.size / 2 + i * TOKEN.step, i * height, 0]} />
  ))
}

function World({ view, catalog, onAction, busy, choice, step, onChoice, entrances, drawn, reveal, holds, deal, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout. The cards the others hold are a small fan of backs that stands, and the viewer's own are held on the screen: the kit's Held hands and Hand folders
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const { theme } = useSiteSettings()
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, as the publisher's cards set them: the accent font (Enchanted Land) for the names on the faces, the body font (Minion Pro) for
  // the card texts, and the display font (EB Garamond, bold) for the names of the players, the buttons and the counts; else the kit's own
  const lettering = useLettering()
  // Where the eye of the table's camera stands: the areas that choose a player take their hand where the camera sees it
  const eye = useEye()
  const faces = useFaces(catalog, { nameFont: lettering.accent, textFont: lettering.body, ink: theme.surfaceDark })
  const { words, names } = catalog
  // the value medallions of the faces, cut out of the pictures, for a Guard's guess and its question
  const medallions = useMedallions(catalog.faces)
  const { nickname } = useGame()
  // The values a Guard cannot name are greyed: an aid (`guess-hints`) the table may switch off for everyone and a player for themselves
  const guessHints = useAid(GUESS_HINTS)
  const meId = view.me?.id ?? null
  const ids = view.players.map((player) => player.id)
  // The line of every player, along the axis of their seat: the plate, the play area and the hand, in the frame of the seat
  const placed = lines(ids, meId)

  const [hovered, setHovered] = useState<number | null>(null)
  /** A card that does nothing when pressed is held up by a click, in 3D in the middle of the screen over a darkened table, to be read (`CardFocus` of the kit), and laid back by another */
  const [focus, setFocus] = useState<Face | null>(null)
  const zoom = (face: Face) => setFocus((now) => (now?.id === face.id ? null : face))
  const closeZoom = () => setFocus(null)
  /** What the viewer pressed: a card held or put back, or a move sent. A move waits for the answer to the last one */
  const apply = (press: Press | null) => {
    if (!press || busy) return
    if (press.kind === "choose") onChoice(press.choice)
    else onAction(press.action)
  }
  // the chairs of the table, and the size every card of its surface has
  const chairs = chairsOf(view.players.length, view.me !== null)
  const cardScale = cardScaleOf(chairs)
  const dealt = dealtFrom(chairs)
  /** Where a card that came in with the last move comes in from, in the world: above the deck, or out of the hand of the player who played it (the left end of the hand they held, as the viewer sees it). The viewer's own cards come out of the hand held on the screen, which the card remembers */
  const originOf = (by: string, from: Arrival["from"] = "hand"): Pose | undefined => {
    if (from === "deck") return dealt
    const line = placed.get(by)
    if (!line || by === meId) return undefined
    return heldFrom(line.seat, (view.players.find((player) => player.id === by)?.cards ?? 0) + 1, chairs)
  }
  // where the faces of a reveal come out of: an opponent's hand, or where the viewer's own hand would be on the table, at the foot of their line
  const handOf = (id: string): Pose => {
    const line = placed.get(id)!
    return id === meId ? inFrame(line.seat, onTable(0, 0, { y: 0.4, scale: cardScale })) : heldFrom(line.seat, Math.max(1, view.players.find((player) => player.id === id)?.cards ?? 1), chairs)
  }
  // where a Guard's question is asked of a player: over the card of another player's hand, which stands, or over the viewer's own place on the table
  const askedOf = (id: string): { card: Pose; stands: boolean } => {
    const line = placed.get(id)!
    return id === meId ? { card: handOf(id), stands: false } : { card: inFrame(line.seat, heldLayout(1, line.seat, chairs)[0]!), stands: true }
  }
  // the cards of the hands come in from the deck once the table is dealing; none lies on the table while the start screen is up, so that the opening deal is seen
  const entering = deal && !onStartScreen ? dealt : undefined
  // The cards that can be zoomed that are on the table now: the one zoomed is laid back when its card is no longer there
  const alive = useMemo(() => lensIds(view, !!reveal), [view, reveal])
  if (focus && !alive.has(focus.id)) setFocus(null)


  // The players the picked card can choose are pressed by their cards: an invisible area over each (`Hotspot`) says how it is touched, and their cards are in the state `interactive`, `hover` and `pressed`; a Guard's chosen player is `selected`, the others stay to change one's mind
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const choosable = !busy && (step.kind === "target" || step.kind === "name") ? step.targets : []
  const stateOf = (id: string): CardState | undefined => {
    if (!choosable.includes(id)) return undefined
    if (step.kind === "name" && step.target === id) return "selected"
    return effectiveState("interactive", touches[id] ?? NO_TOUCH)
  }

  /** A card of the view as the table draws it: its face, the back it lies on, and, when it has no state of its own (nothing to do with it), the zoom of a click that holds it up to be read. A card of the hand held on the screen comes in from the deck in the frame of the screen (`toFrame`) */
  const cardOf = (face: Face, extra: Partial<ZoneCard> = {}, toFrame?: (pose: Pose) => Pose): ZoneCard => {
    const arrival = entrances.get(face.id)
    const origin = arrival ? originOf(arrival.by, arrival.from) : undefined
    return {
      key: face.id,
      id: face.id,
      front: faces.face(face.type),
      back: faces.back,
      ...(origin && arrival ? { from: { ...(toFrame ? toFrame(origin) : origin), delay: arrival.delay } } : {}),
      ...(extra.state ? {} : { onPress: () => zoom(face) }),
      ...extra,
      // the card held up leaves its zone for the middle of the screen: its slot stays, empty, under another key, so that the card with its id flies there and back
      ...(focus?.id === face.id ? { key: `held-${face.id}`, id: undefined, hidden: true } : {}),
    }
  }

  // The cards of the round are in the middle or in front of their players (`tableCards`); a card picked stays in the hand until it is played
  const table = tableCards(view)
  // a Baron the viewer played stays in their hand while its comparison is read, then joins the middle (`holds.played`)
  const mine = view.players.find((player) => player.id === meId)
  const keptBack = holds.played !== null && mine?.area.some((face) => face.id === holds.played) ? (table.middle.find((face) => face.id === holds.played) ?? null) : null
  const middle = keptBack ? table.middle.filter((face) => face.id !== keptBack.id) : table.middle
  const front = table.front
  const hand = keptBack ? [...(view.me?.hand ?? []), keptBack] : (view.me?.hand ?? [])
  const held = hand
  // the card under the pointer is brought forward in the hand, and the card picked to play (or, after a Chancellor, each card picked to go back under the deck) rises a little, its power shown above the hand
  const raised = hand.findIndex((face) => face.id === hovered)
  const chosenIds =
    step.kind === "pick" ? (step.selected ? [step.selected.id] : []) : step.kind === "target" || step.kind === "name" ? [step.card.id] : step.kind === "keep" || step.kind === "order" ? step.bottom.map((face) => face.id) : []
  const shown = useUnplayable()
  const lifted = hand.flatMap((face, i) => (chosenIds.includes(face.id) ? [i] : []))
  /** How a card of the viewer's hand stands: it can be pressed while there is something to do with it, picked when it is held, and dark when the Countess rule forbids it; the table draws the rest */
  const handState = (face: Face): CardState => {
    if (busy) return "base"
    switch (step.kind) {
      case "pick":
        return face.id === step.selected?.id ? "selected" : view.me?.playable.includes(face.id) ? "interactive" : "disabled"
      case "target":
      case "name":
        return face.id === step.card.id ? "selected" : view.me?.playable.includes(face.id) ? "interactive" : "disabled"
      case "keep":
      case "order":
        return step.bottom.some((under) => under.id === face.id) ? "selected" : "interactive"
      default:
        return "base"
    }
  }
  /** What a screen reader says of a card of the hand: what pressing it does, and its name */
  const handName = (face: Face) => {
    if (step.kind === "pick" || step.kind === "target" || step.kind === "name") return `${words.play} · ${names[face.type]}`
    return names[face.type]
  }
  // A card that can be played can also be dragged: picked up, it is picked, and the places it may go light up as after a pick; let go on one, it is played as a press there plays it. A card that picks nobody goes to the middle (a Spy, a Handmaid that
  // protects: the viewer's own place in front of them), a card that picks a player goes onto the player, whose cards are the zone (a Guard then asks for the name, as after a press on the player)
  const drag = useHandDrag()
  const dragState = useDragState()
  const turnStep = !busy && (step.kind === "pick" || step.kind === "target" || step.kind === "name")
  /** Where a card of the hand may be let go: the step it would open once picked says it */
  const landingOf = (face: Face): string[] => {
    if (!turnStep || !view.me?.playable.includes(face.id)) return []
    const next = stepOf(view, { card: face.id })
    if (next.kind === "pick" && next.selected) return [next.selected.type === "spy" || next.selected.type === "handmaid" ? FRONT_DROP : MIDDLE_DROP]
    if (next.kind === "target" || next.kind === "name") return next.targets.map(playerDrop)
    return []
  }
  const dropped = (target: string | number) => {
    if (step.kind === "pick") return apply(pressMiddle(step))
    const id = String(target).slice(playerDrop("").length)
    if (step.kind === "target") apply(pressPlayer(step, id))
    else if (step.kind === "name" && step.target !== id) apply(pickPlayer(step, id))
  }
  // a card of the hand with nothing to do (not the viewer's turn) has no state and no press; one that can be played is picked by the click
  const handCards = (cards: readonly Face[], toFrame: (pose: Pose) => Pose): ZoneCard[] =>
    (onStartScreen ? [] : cards).map((face) => {
      const state = shown(handState(face))
      const onHover = (over: boolean) => setHovered((current) => (over ? face.id : current === face.id ? null : current))
      // a card of the hand is never held up (the owner, 2026-12-14): out of the viewer's turn a click does nothing
      if (state === "base") return { ...cardOf(face, {}, toFrame), onPress: undefined, onHover, hint: { title: names[face.type], text: catalog.texts[face.type] } }
      // after a Chancellor, each card picked to go back shows its place in the order, 1 then 2, above it
      const place = step.kind === "keep" || step.kind === "order" ? step.bottom.findIndex((under) => under.id === face.id) : -1
      return {
        ...cardOf(face, { state }, toFrame),
        ...(place >= 0 ? { children: <OrderBadge n={place + 1} size={CARD_SIZE} /> } : {}),
        // the power of the card, shown above the hand while it is under the pointer or picked (`hint` of the kit), from its text in Sanity
        hint: { title: names[face.type], text: catalog.texts[face.type] },
        onPress: () => {
          closeZoom()
          apply(pressCard(view, choice, face))
        },
        ariaLabel: handName(face),
        onHover,
        ...drag({
          key: face.id,
          local: toFrame,
          scale: cardScale,
          dropOn: landingOf(face),
          onDragStart: () => {
            closeZoom()
            if (choice.card !== face.id) apply(pressCard(view, choice, face))
          },
          onDrop: dropped,
        }),
      }
    })

  /**
   * The area that a press counts in to choose a player: their cards (their hand and what lies in front of them), not their plate nor the room around, in the frame of their seat (the owner's call, 2026-12-05: a player is chosen by their card). The hand that stands
   * is taken where the camera sees it too (`seenHand`, from the table's eye), so that a fan at a seat at the side of the table, seen leaning outward, is under the pointer wherever it shows
   */
  const hotspot = (id: string, line: Line, cards: number) => (
    <Hotspot
      key={`press-${id}`}
      {...hotspotOf({ frame: line.seat, box: line.cards }, [seenHand(line, cards, chairs, eye)])}
      ariaLabel={fill(words.targetPlayer, { target: nickname(id) })}
      {...(step.kind === "target" ? { onPress: () => apply(pressPlayer(step, id)) } : step.kind === "name" ? { onPress: () => apply(pickPlayer(step, id)) } : {})}
      onTouch={(touch) => setTouches((now) => ({ ...now, [id]: touch }))}
    />
  )

  const { deck } = middlePlaces(chairs)
  // Where a card that picks nobody is played: a wide place in the middle of the table round every card that lies there, where the cards that are done with lie, lit while such a card is picked and pressed to play it. After a Chancellor, the deck is lit once the cards that go back under it are picked, and pressed to put them there
  const middleArea = playBox(columnCounts(middle), chairs)
  // A Spy, and a Handmaid that protects, stay in front of the player who plays them (the rules: a Spy counts at the end of the round, a Handmaid shows the protection): picked, the place lit is the slot in front of the viewer where it will lie, not the middle
  const myLine = meId ? placed.get(meId) : undefined
  const staysInFront = step.kind === "pick" && step.selected !== null && (step.selected.type === "spy" || step.selected.type === "handmaid") && myLine !== undefined
  const playZone: { frame: Spot; box: TableBox } = staysInFront ? { frame: myLine.seat, box: frontSlot(myLine) } : { frame: WORLD, box: middleArea }
  const deckArea = { minX: deck.x - (CARD.width * cardScale) / 2 - 0.15, maxX: deck.x + (CARD.width * cardScale) / 2 + 0.15, minZ: deck.z - (CARD.height * cardScale) / 2 - 0.15, maxZ: deck.z + (CARD.height * cardScale) / 2 + 0.15 }
  useDropZones(
    turnStep && meId
      ? [
          { id: MIDDLE_DROP, shape: boxShape(middleArea) },
          ...(myLine ? [{ id: FRONT_DROP, shape: boxShape(frontSlot(myLine), myLine.seat) }] : []),
          ...view.players.flatMap((player) => {
            const line = placed.get(player.id)
            return line ? [{ id: playerDrop(player.id), shape: boxShape(line.cards, line.seat) }] : []
          }),
        ]
      : [],
  )
  const onMiddle = !busy && step.kind === "pick" && step.selected !== null
  const onDeck = !busy && step.kind === "order"
  const dealing = dealPlace()
  // The cards set aside when the round was dealt, in one column on the left of the deck: the card face down, which nobody knows and which a Prince takes when the deck is empty, and at two players the three face up under it. The slots of the cards face up are the same
  // with or without the card face down, so that none moves when it goes
  const aside = asidePoses(view.faceUp.length, chairs)
  const asideDown = view.aside > 0
  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const lit = dropLit(dragState, playerDrop(player.id), stateOf(player.id))
        const areaZ = (line.play.minZ + line.play.maxZ) / 2
        // what stays in front of the player: a Spy, a Handmaid that protects; everything else they played is in the middle
        const inFront = front.get(player.id) ?? []
        // the hand of an opponent: a few backs, only counted, or their cards face up once a round that ended on a comparison laid them down
        // a player that the move knocks out is drawn still in until they lay their hand down (`holds`): their card held, no word Out
        const still = holds.still.has(player.id)
        const flat = !viewer && !still && player.hand !== null
        const middle = pointInFrame(line.seat, centreOf(line.play))
        return (
          <group key={player.id}>
            {/* The plate stands on the middle's side of the cards, in the frame of the seat, turned as the name reads: the avatar and the name, the status and the favor tokens beside the name */}
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.cards}
              status={statusOf(player, view, words, still)}
              {...(holds.crown !== null ? { active: player.id === holds.crown } : {})}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight, ...(lit === "selected" ? { glow: theme.accent } : {}) }}
              lineStyle={{ weight: lettering.weight }}
              trailing={<Tokens id={player.id} count={player.tokens} model={catalog.tokenModel} color={theme.accent} />}
            />
            {/* What stays in front of the player, face up, in a row on the axis of their seat: the Spies they played, the Handmaid that protects them. The other cards they played are in the middle */}
            <Zone
              frame={line.seat}
              layout={areaPoses(inFront.length, line.area, areaZ)}
              size={CARD_SIZE}
              cards={inFront.map((face) => cardOf(face, lit ? { state: lit } : {}))}
            />
            {/* An opponent's hand: a small fan of backs that stands, with a round shadow under it. The viewer's own is held on the screen */}
            {!viewer &&
              (flat ? (
                <Zone frame={line.seat} layout={revealedPoses(player.hand!.length, line)} size={CARD_SIZE} cards={player.hand!.map((face) => cardOf(face))} />
              ) : (
                <HeldHand
                  count={onStartScreen ? 0 : still ? Math.max(1, player.cards) : player.cards}
                  frame={line.seat}
                  layout={(n) => heldLayout(n, line.seat, chairs)}
                  size={CARD_SIZE}
                  back={faces.back}
                  {...(entering ? { enter: { ...entering, delay: drawn.get(player.id) ?? 0 } } : {})}
                  shadow={heldShadowOf(chairs)}
                  {...(lit ? { state: lit } : {})}
                />
              ))}
            {/* A player with no card to light (the viewer, for a Prince) is chosen too: a pool of light lies where their cards would. The others are chosen by their cards, which the table lights */}
            {lit && inFront.length === 0 && (player.cards === 0 || viewer) && (
              <LightPool size={{ width: CARD.width * line.area.scale, height: CARD.height * line.area.scale }} state={lit} position={[middle.x, 0.013, middle.z]} yaw={line.seat.yaw} />
            )}
            {/* A player that the card picked can choose is ringed by a clean light round their cards, as bright as the pointer on them says: a protected player is not choosable, so has none */}
            {lit && <ZoneGlow {...glowOf(line)} state={lit} />}
            {choosable.includes(player.id) && hotspot(player.id, line, viewer ? 0 : player.cards)}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen: one card between turns, two on their turn (the card drawn last), three while a Chancellor is read */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS} picks>
          {(screen) => <Zone layout={screenHandLayout(held.length, screen, CARD_SIZE, HAND_SETTINGS, raised, lifted)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering) } : {})} cards={handCards(held, screen.local)} />}
        </ScreenHand>
      )}

      {/* The cards that are done with: every card played or discarded this round that does not stay in front of its player, in columns, one for each value that has a card, from the lowest value to the highest, the copies of a value cascading down their column, so that what is gone is read at a glance */}
      <Zone layout={columnPoses(columnCounts(middle), chairs)} size={CARD_SIZE} cards={middle.map((face) => cardOf(face))} />

      {/* The deck: only its size is known, so it is a count, face down, which the pile writes under itself */}
      <Pile frame={{ x: deck.x, z: deck.z }} count={view.deck.size} size={CARD_SIZE} back={faces.back} scale={cardScale} limit={14} />

      {/* The cards set aside, in one column on the left of the deck, the size of every card of the table: the one face down, which is out of the game and nobody knows, and at two players the three face up under it, which everybody reads. They come out of the deck one after the other
          as the round is dealt (each round has its own, so that they come out again), and none lies on the table while the start screen is up, so that the opening deal is seen */}
      {!onStartScreen && (asideDown || view.faceUp.length > 0) && (
        <Zone
          layout={asideDown ? [aside.down, ...aside.up] : aside.up}
          size={CARD_SIZE}
          {...(entering ? { enter: entering } : {})}
          cards={[
            ...(asideDown ? [{ key: `aside-${view.round}`, front: faces.back, back: faces.back }] : []),
            ...view.faceUp.map((face) => cardOf(face, { key: `up-${view.round}-${face.id}` })),
          ]}
        />
      )}

      {onMiddle && <PressZone id="middle" {...playZone} label={words.play} touch={touches.middle} dropped={dragState.dragging && (dragState.over === MIDDLE_DROP || dragState.over === FRONT_DROP)} onTouch={(touch) => setTouches((now) => ({ ...now, middle: touch }))} onPress={() => apply(pressMiddle(step))} />}
      {onDeck && <PressZone id="deck" box={deckArea} label={step.kind === "order" ? `${words.keep} · ${names[step.kept.type]}` : words.putBack} touch={touches.deck} onTouch={(touch) => setTouches((now) => ({ ...now, deck: touch }))} onPress={() => apply(pressDeck(step))} />}

      {/* A round that ended with no clock is dealt by the player who takes the first turn */}
      {step.kind === "deal" && <FloorButton at={dealing} width={dealing.width} depth={dealing.depth} tone="primary" label={words.deal} disabled={busy} onPress={() => apply({ kind: "send", action: { type: "deal" } })} />}

      {/* Once a Guard's player is chosen, the nine values it can name lie beside that player's cards, each the medallion of its face: pressing one plays the Guard */}
      {step.kind === "name" && step.target && placed.has(step.target) && (
        <GuessRow
          seat={placed.get(step.target)!.seat}
          card={centreOf(placed.get(step.target)!.cards)}
          cardScale={cardScale}
          medallions={medallions}
          open={nameable(view, guessHints)}
          labelOf={(type) => `${isMissing(words.guess) ? words.play : words.guess} · ${names[type]}`}
          disabled={busy}
          onGuess={(type) => apply(pressGuess(step, type))}
        />
      )}

      {/* What the last move shows to be read: a Guard's guess, a Priest's look, a Baron's comparison, a King's trade, in the middle of the table for the time it takes to read it */}
      {reveal && (
        <RevealView reveal={reveal} faces={faces} originOf={handOf} askedOf={askedOf} cardScale={cardScale} medallions={medallions} meId={meId} />
      )}

      {/* A card of the table held up to be read, in 3D, over the darkened table */}
      <CardFocus card={focus ? { id: focus.id, front: faces.face(focus.type), back: faces.back } : null} size={CARD_SIZE} onClose={closeZoom} />
    </>
  )
}

/** The space in front of a player where the cards that stay lie, in the frame of their seat: the whole of their play area, a little grown, so that it reads as theirs and a card is seen to land in it */
function frontSlot(line: Line): TableBox {
  const pad = CARD.width * line.area.scale * 0.3
  return { minX: line.play.minX - pad, maxX: line.play.maxX + pad, minZ: line.play.minZ - pad, maxZ: line.play.maxZ + pad }
}

/** How far the light round a choosable player's cards reaches past them, in world units */
const TARGET_GLOW_PAD = 0.18

/** The light round a choosable player's cards: their box, a little grown, in the frame of their seat */
function glowOf(line: Line) {
  const area = hotspotOf({ frame: line.seat, box: { minX: line.cards.minX - TARGET_GLOW_PAD, maxX: line.cards.maxX + TARGET_GLOW_PAD, minZ: line.cards.minZ - TARGET_GLOW_PAD, maxZ: line.cards.maxZ + TARGET_GLOW_PAD } })
  return { size: { width: area.width, depth: area.depth }, frame: area.at }
}

/** The zones a card of the hand is let go on: the middle, the viewer's own place in front of them, and each player that a card picks */
const MIDDLE_DROP = "middle"
const FRONT_DROP = "front"
const playerDrop = (id: string) => `player:${id}`

/** The world's own frame: the middle of the table lies in it */
const WORLD = { x: 0, z: 0, yaw: 0 }

/** A zone of the middle of the table that a press plays into (the middle, where a card picked is laid; the deck, where the cards a Chancellor puts back go): its clean light, as bright as the pointer on it says, and the invisible area that takes the press */
function PressZone({ id, frame = WORLD, box, label, touch, dropped = false, onTouch, onPress }: { id: string; frame?: Spot; box: TableBox; label: string; touch: Touch | undefined; dropped?: boolean; onTouch: (touch: Touch) => void; onPress: () => void }) {
  const area = hotspotOf({ frame, box })
  return (
    <group key={id}>
      <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={dropped ? "hover" : effectiveState("interactive", touch ?? NO_TOUCH)} />
      <Hotspot {...area} ariaLabel={label} onPress={onPress} onTouch={onTouch} />
    </group>
  )
}

/** The table whose plates give the size of the plates of every table: six players */
const PLATES_AS_AT = 6

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of six: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  // A card picked that picks a player waits for that player: a press on the empty table puts it back, as pressing it again or pressing another card does
  const letGo = (props.step.kind === "target" || props.step.kind === "name") && !props.busy ? () => props.onChoice(NO_CHOICE) : undefined
  // The mat is data, the kit lays it (`matOf`): a flat wine velvet with the leaf of the card back embroidered in gold here and there, in the colours of the settings, and the pool of light the cards lie on, `surface` in the middle falling away to `surfaceDark`
  const back = useMatPicture(props.catalog.backUrl)
  const mat = useMemo(() => matOf({ surface: theme.surface, surfaceDark: theme.surfaceDark, accent: theme.accent }, POOL_RADIUS, back), [theme.surface, theme.surfaceDark, theme.accent, back])
  return (
    <Table round={props.view.round} celebration={CELEBRATION} camera={camera} plates={plates} ambience={LIGHT} surface={mat} vignette={null} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}

