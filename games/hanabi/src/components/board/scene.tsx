"use client"

import { type BonusTile, CLUE_NOTES, type Color, COLORS, type HandCard, handSize, type PlayerView, TOP_VALUE } from "@hanabi/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useAid } from "@pbgo/core/lib/aids-store"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  CardFocus,
  CardLook,
  type CardLookProps,
  CARD_MOTION,
  CARD_BODY,
  ActionLabel,
  type CardState,
  centreOf,
  dropLit,
  rectShape,
  useDragState,
  useDropZones,
  useHandDrag,
  effectiveState,
  Hotspot,
  hotspotOf,
  LightPool,
  NO_TOUCH,
  Picture,
  Piece,
  Pile,
  PieceSlot,
  PlayerSeat,
  type Pose,
  Stack,
  Stamp,
  Table,
  type TableBox,
  type Touch,
  TableOverlay,
  type OverlayAnchor,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  plateScale, gameCloth, inFrame, Model, TABLE_VIGNETTE, useMatPicture, DiscardPeek, usePeek, type TableCelebration, useEye } from "@pbgo/table"
import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { usePointed } from "./film"
import {
  burstPlace,
  CARD,
  chairsOf,
  dealtFrom,
  bonusPlace,
  deckPlace,
  discardBox,
  discardPoses,
  fireworkPoses,
  fireworksBox,
  handPoses,
  HAND_MAX,
  LAYOUT_FIELDS,
  ownHandDrops,
  LAYOUT_SETTINGS,
  holderPose,
  type SeatSpot,
  clueSpot,
  type Line,
  lines,
  MIDDLE,
  middleCard,
  mistakesPlace,
  NOTES_GAP,
  tokenSpot,
  seenHand,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { type Art, CARD_SIZE, notesPlan, useArt } from "./textures"
import { ClueBar } from "../game/bars"
import { arrangedHand, chooseTold, type ClientAction, clueAction, handDropAction, type HandPlace, NO_PICK, type Offer, type Pick, pointedBy, pressOwnCard, pressTeammate } from "./turn"

/** What falls on the winners at the end of the game: fireworks, in the five colours of its fireworks (the owner's pick) */
const CELEBRATION: TableCelebration = { kind: "fireworks", colors: ["#e40137", "#1aabe3", "#28b886", "#f9f06b", "#ffffff"] }

export type SceneProps = {
  view: PlayerView
  /** The pictures, the colours and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** What the viewer has picked (`turn.ts`), which the screen around the table holds too, since the ticker and the row at the foot of the screen read it */
  pick: Pick
  /** What the board offers for it */
  offer: Offer
  onPick: (pick: Pick) => void
  /** What the viewer sends: a card played or discarded. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** When each thing of the last move happens (`timelineOf`): the cards drawn, the cards a piece of information points at, the bursts, the Error tiles */
  timeline: Timeline
  /** The last move is one the board watched come: it plays it out. A table that is opened, or reloaded, is drawn as it is and plays nothing */
  playing: boolean
  /** The start screen is up: the camera's entrance and the opening wait for it to go (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}


/** Hanabi's light hugs its cards closer than the kit's (the owner, 2026-12-14: the soft haze round the cards was not nice). A look of the light, not of its motion: everything that moves is the kit's */
const HANABI_LIGHT: CardLookProps["states"] = { bloomSpread: 0.04 }

/** The notes of a card, what a piece of information pointed it out as, in the card's own frame (its middle, x to the right, y up): over its top edge, in the plane of the card, so that they read with it whichever way it stands */
function Notes({ notes }: { notes: ReturnType<Art["notes"]> }) {
  if (!notes) return null
  const height = CARD.height * notes.height
  // the card's face is its x and y; a picture lies flat in x and z, so it is turned a quarter about x, its z then running down the face
  const z = -(CARD.height / 2 + CARD.height * NOTES_GAP + height / 2)
  return (
    <group rotation-x={Math.PI / 2}>
      <Picture texture={notes.texture} width={CARD.width} aspect={CARD.width / height} at={{ z }} lift={0.004} />
    </group>
  )
}

/** The box of a place of the middle as a `Hotspot` takes it */
const areaOf = (box: TableBox) => hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box })

/** The cards a click zooms now: the ones of the table that have nothing else to do (a hand that cannot be told anything, the top card of each firework while no card can be played on them, the top card of the discard pile while no card can be discarded, the viewer's own once the game is over); a card zoomed that is no longer one of them is laid back */
function zoomableIds(view: PlayerView, offer: Offer, pointed: ReadonlySet<number>): number[] {
  const hands = view.hands.flatMap((hand) => {
    if (hand.playerId === view.me) return []
    if (offer.clue?.player === hand.playerId || offer.teammates.includes(hand.playerId)) return []
    return hand.cards.filter((card) => !pointed.has(card.id)).map((card) => card.id)
  })
  const fireworks = offer.play ? [] : view.fireworks.flatMap((firework) => firework.cards.slice(-1).map((face) => face.id))
  const discard = offer.discard ? [] : view.discard.slice(-1).map((face) => face.id)
  return [...hands, ...fireworks, ...discard]
}

/** The zones a card of the viewer's hand is let go on: the fireworks, to play it, and the discard pile */
const PLAY_DROP = "play"
const DISCARD_DROP = "discard"
/** The zones of the places of the viewer's row: `hand:<slot>` in line, `out:<slot>` out of line */
const handDropId = (drop: { position: number; shifted: boolean }) => `${drop.shifted ? "out" : "hand"}:${drop.position}`
const HAND_DROP_IDS = Array.from({ length: HAND_MAX }, (_, position) => [handDropId({ position, shifted: false }), handDropId({ position, shifted: true })]).flat()
/** The place of the row a zone names, or null for another zone */
function placeOfDrop(id: string | number | null): HandPlace | null {
  if (typeof id !== "string") return null
  const [kind, slot] = id.split(":")
  if ((kind !== "hand" && kind !== "out") || slot === undefined) return null
  return { position: Number(slot), shifted: kind === "out" }
}

function World({ view, catalog, pick, offer, onPick, onAction, timeline, playing, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  const { theme } = useSiteSettings()
  const { nickname } = useGame()
  // The lettering on the table is the kit's (`useLettering`): the display font the game uploaded to its Sanity project, else the kit's own, for the plates, the counts and the values of the notes
  const lettering = useLettering()
  const art = useArt(catalog, { ink: theme.foreground, font: lettering.display })
  const { words } = catalog
  const meId = view.me
  // The notes of the cards are an aid (`clue-notes`): the table may switch them off for everyone, and a player for themselves (the game's menu, their settings), whose cards then carry none
  const notesOn = useAid(CLUE_NOTES)
  const ids = view.hands.map((hand) => hand.playerId)
  // The line of every player, along the axis of their seat: the plate and the hand, in the frame of the seat
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  // The cards a piece of information of the last move points at, for the time it takes to see them
  const pointed = usePointed(timeline.v, playing ? timeline.pointed : [])
  // The opening deal: the cards come in from the draw pile one after the other, one to each player in turn, once the start screen has gone; none lies on the table while it is up
  const dealing = playing && timeline.opening && !onStartScreen
  const size = view.hands[0]?.cards.length ?? 0
  // A column of the middle for each firework of the table: five, six or seven with the expansions of Grands Feux, the middle centred on them
  const columns = view.fireworks.length
  const dealt = dealtFrom(columns)
  /** Where a card of a hand comes in from, and when: the opening deal (round after round, a card to each player in turn: the first card dealt ends at the right of a hand) or a card drawn with the last move. Nothing for a card that was already there */
  const entranceOf = (card: number, seat: number, index: number): Pose | undefined => {
    if (dealing) return { ...dealt, delay: ((size - 1 - index) * ids.length + seat) * PACE_SETTINGS.deal }
    const at = playing ? timeline.drawn.get(card) : undefined
    return at === undefined ? undefined : { ...dealt, delay: at }
  }

  /**
   * A card of the table that does nothing when pressed (a teammate's card, the top of a firework, the last card discarded) is held up by a click, in 3D in the middle of the screen over a darkened table, to be read (`CardFocus` of the kit, as Courtisans
   * holds its missions), and laid back by another. A card of the viewer's own hand is never held up (the owner, 2026-12-14)
   */
  const [focus, setFocus] = useState<{ id: number; front: Texture } | null>(null)
  const zoom = (id: number, front: Texture) => setFocus((now) => (now?.id === id ? null : { id, front }))
  /** A card of the table while it is held up: it keeps its slot under another key, not drawn, so that the card with its id flies from there and back */
  const held = (card: ZoneCard): ZoneCard => (focus !== null && focus.id === card.id ? { ...card, key: `held-${focus.id}`, id: undefined, hidden: true } : card)

  // What the viewer does to the areas that take a press (the hands of the teammates, the fireworks, the discard pile): the cards under an area are lit from it
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const touched = (key: string) => touches[key] ?? NO_TOUCH
  const touch = (key: string) => (next: Touch) => setTouches((now) => ({ ...now, [key]: next }))

  const picked = pick.kind === "card" ? pick.card : null
  // On the viewer's turn a card of their hand can also be dragged onto the fireworks to play it, or onto the discard pile: it is picked as it is picked up, so the two places light up as after a pick, and fully under the pointer
  const drag = useHandDrag()
  const dragState = useDragState()
  const playArea = fireworksBox(columns)
  const discardArea = discardBox(columns)
  const shapeOf = (box: TableBox) => rectShape((box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2, box.maxX - box.minX, box.maxZ - box.minZ)
  const turnDrops = offer.myTurn ? [PLAY_DROP, ...(view.can.discard ? [DISCARD_DROP] : [])] : []
  // At any moment of a game that runs a card of the viewer's hand can be dragged to another place of their row, or out of line and back (p. 7): where the camera sees each card of the row stand, and above it
  const eye = useEye()
  const ownLine = meId ? placed.get(meId) : undefined
  const ownHand = meId ? (view.hands.find((hand) => hand.playerId === meId)?.cards ?? []) : []
  const handDrops = ownLine && offer.hand ? ownHandDrops(ownHand.length, chairs, ownLine.seat, eye) : []
  const drops = [...(handDrops.length > 0 ? HAND_DROP_IDS.slice(0, ownHand.length * 2) : []), ...turnDrops]
  useDropZones([
    ...turnDrops.map((id) => ({ id, shape: shapeOf(id === PLAY_DROP ? playArea : discardArea) })),
    ...handDrops.map((drop) => ({ id: handDropId(drop), shape: drop.shape })),
  ])
  // The row as it will be: while a card is held over a place of it, and until the answer to the move it was let go for comes (or a few seconds, for a move refused)
  const handKey = ownHand.map((card) => `${card.id}${card.shifted ? "^" : ""}`).join()
  const [pending, setPending] = useState<{ card: number; place: HandPlace; was: string } | null>(null)
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setPending(null), 4000)
    return () => clearTimeout(timer)
  }, [pending])
  const over = dragState.dragging ? placeOfDrop(dragState.over) : null
  const arranged =
    over && picked !== null ? arrangedHand(ownHand, picked, over) : pending && pending.was === handKey ? arrangedHand(ownHand, pending.card, pending.place) : ownHand
  const dropInHand = (card: number, place: HandPlace) => {
    const action = handDropAction(view, card, place)
    if (!action) return
    setPending({ card, place, was: handKey })
    onAction(action)
  }
  const playCard = () => {
    if (picked === null) return
    onAction({ type: "play", card: picked })
    onPick(NO_PICK)
  }
  const discardCard = () => {
    if (picked === null) return
    onAction({ type: "discard", card: picked })
    onPick(NO_PICK)
  }

  /** A card of another player's hand as the table draws it: its face (a back for a spectator), its notes across its lower part, the light of a hand that can be told something, and the zoom of a click when it has nothing else to do */
  const otherCard = (card: HandCard, player: string, seat: number, index: number, hand: readonly HandCard[]): ZoneCard => {
    const notes = art.notes(notesPlan(notesOn ? card.notes : null))
    let state: CardState | undefined
    // what the viewer is about to tell, then what the last move told (for the time it takes to see it), then a hand that can be told something
    if (offer.clue?.player === player) state = offer.clue.told ? (pointedBy(hand, offer.clue.told).includes(card.id) ? "selected" : "disabled") : "selected"
    else if (pointed.has(card.id)) state = "selected"
    else if (offer.teammates.includes(player)) state = effectiveState("interactive", touched(`player:${player}`))
    const from = entranceOf(card.id, seat, index)
    const base: ZoneCard = {
      key: card.id,
      id: card.id,
      front: card.face ? art.face(card.face) : art.back,
      back: art.back,
      children: <Notes notes={notes} />,
      ...(from ? { from } : {}),
    }
    if (state) return { ...base, state }
    return held({ ...base, onPress: () => zoom(card.id, base.front) })
  }

  /** A card of the viewer's hand: the back (the face once the game is over), the notes across its upper part, picked or pointed at, lit on the viewer's turn, and picked by a press at any moment of a game that runs, to be moved, shifted, played or discarded */
  const ownCard = (card: HandCard, seat: number, index: number): ZoneCard => {
    const notes = art.notes(notesPlan(notesOn ? card.notes : null))
    const from = entranceOf(card.id, seat, index)
    const base: ZoneCard = {
      key: card.id,
      id: card.id,
      front: card.face ? art.face(card.face) : art.back,
      back: art.back,
      children: <Notes notes={notes} />,
      ...(from ? { from } : {}),
    }
    if (!offer.hand) return base
    const state: CardState | undefined = card.id === picked || pointed.has(card.id) ? "selected" : offer.myTurn ? "interactive" : undefined
    return {
      ...base,
      ...(state ? { state } : {}),
      onPress: () => onPick(pressOwnCard(pick, card.id)),
      ariaLabel: fill(words.yourCard, { number: index + 1 }),
      ...drag({
        key: card.id,
        // the zone of the hand places its cards on the table already (`inFrame` of its frame): a pose of the table is the card's own, with no frame to bring it into
        scale: MIDDLE.cardScale,
        dropOn: drops,
        onDragStart: () => picked !== card.id && onPick({ kind: "card", card: card.id }),
        onDrop: (target) => {
          onPick(NO_PICK)
          const place = placeOfDrop(target)
          if (place) dropInHand(card.id, place)
          else onAction({ type: target === PLAY_DROP ? "play" : "discard", card: card.id })
        },
      }),
    }
  }

  // The fireworks, a column for each colour in the order of the colours, and what lies on them: lit while a card picked can be played on them
  const playLit = dropLit(dragState, PLAY_DROP, offer.play ? effectiveState("interactive", touched("play")) : undefined)
  const fireworkCards: ZoneCard[] = []
  const fireworkSlots: Pose[] = []
  view.fireworks.forEach((firework, column) => {
    const slots = fireworkPoses(column, firework.cards.length, columns)
    firework.cards.forEach((face, i) => {
      fireworkSlots.push(slots[i]!)
      // the card on top of its firework is the one that is seen, and the one a click zooms: the cards under it lie hidden
      const top = i === firework.cards.length - 1
      const front = art.face(face.type)
      fireworkCards.push(held({ key: face.id, id: face.id, front, back: art.back, ...(playLit ? { state: playLit } : top ? { onPress: () => zoom(face.id, front) } : {}) }))
    })
  })

  // The discard pile, the cards stacked on one another in the order they were discarded, the last one on top. Lit while a card picked can be discarded
  const discardLit = dropLit(dragState, DISCARD_DROP, offer.discard ? effectiveState("interactive", touched("discard")) : undefined)
  const discarded = view.discard
  const lastDiscarded = discarded.at(-1)?.id
  // The pointer on the discard pile opens a small window over it with what it holds, the top first (the aid `discard-view`)
  const peek = usePeek()
  const discardCards: ZoneCard[] = discarded.map((face) => {
    const front = art.face(face.type)
    const top = face.id === lastDiscarded ? { onHover: peek.onHover } : {}
    return held({ key: face.id, id: face.id, front, back: art.back, ...top, ...(discardLit ? { state: discardLit } : face.id === lastDiscarded ? { onPress: () => zoom(face.id, front) } : {}) })
  })
  // each face with its picture, sorted as a player sorts them: by colour, in the order of the fireworks, then from 1 to 5
  const peekCards = discarded.map((face) => {
    const [color, value] = face.type.split("-") as [Color, string]
    return { label: `${catalog.suits[color].name} ${value}`, image: catalog.faces[face.type], color: catalog.suits[color].color, order: COLORS.indexOf(color) * 10 + Number(value) }
  })

  // a card held up that can now be pressed for something else, or that left its place, is laid back
  if (focus && !zoomableIds(view, offer, pointed).includes(focus.id)) setFocus(null)

  const middle = middleCard()
  const mistakes = mistakesPlace()
  // the Error tiles: as they stand now, and while a mistake of the last move has not turned them yet, as they stood before it
  const turning = playing && timeline.mistakeAt !== null && view.mistakes > 0

  return (
    <>
      {/* The players: the plate of each, standing on the middle's side of their cards, and the hand of every other player, held up with its faces turned to the viewer and what the table was told about each card over it */}
      {view.hands.map((hand, seat) => {
        const line = placed.get(hand.playerId)
        if (!line) return null
        const viewer = hand.playerId === meId
        return (
          <group key={hand.playerId}>
            <PlayerSeat id={hand.playerId} frame={line.seat} below={line.viewer ? line.over : undefined} plate={line.viewer ? undefined : line.plate} font={lettering.display} nameStyle={{ weight: lettering.weight }} />
            {!viewer && catalog.holder && <HandHolder url={catalog.holder} chairs={chairs} cards={handSize(ids.length)} seat={line.seat} />}
            {!viewer && (
              <Zone
                frame={line.seat}
                layout={handPoses(hand.cards.length, chairs, hand.cards.map((card) => card.shifted), line.seat)}
                size={CARD_SIZE}
                cards={onStartScreen ? [] : hand.cards.map((card, index) => otherCard(card, hand.playerId, seat, index, hand.cards))}
              />
            )}
            {!viewer && offer.clue?.player === hand.playerId && (
              <TableOverlay {...clueOverlay(line)} name="clue">
                <ClueBar
                  catalog={catalog}
                  player={nickname(hand.playerId)}
                  colors={view.clueColors}
                  only={offer.clue.only}
                  told={offer.clue.told}
                  onTell={(told) => onPick(chooseTold(pick, told))}
                  onGive={() => {
                    if (!offer.clue?.told) return
                    onAction(clueAction(hand.playerId, offer.clue.told, offer.clue.free))
                    onPick(NO_PICK)
                  }}
                />
              </TableOverlay>
            )}
            {!viewer && offer.teammates.includes(hand.playerId) && <TeammateArea line={line} chairs={chairs} label={fill(words.teammate, { player: nickname(hand.playerId) })} onPress={() => onPick(pressTeammate(pick, hand.playerId))} onTouch={touch(`player:${hand.playerId}`)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held up in its stand in front of them as every other hand is, its back to them with what the table was told about each card over it, which they read and never the faces (the owner, 2026-12-16) */}
      {meId &&
        (() => {
          const line = placed.get(meId)
          if (!line) return null
          const seat = ids.indexOf(meId)
          const cards = onStartScreen ? [] : arranged
          return (
            <group>
              {catalog.holder && <HandHolder url={catalog.holder} chairs={chairs} cards={handSize(ids.length)} seat={line.seat} own />}
              <Zone frame={line.seat} layout={handPoses(cards.length, chairs, cards.map((card) => card.shifted), line.seat, true)} size={CARD_SIZE} cards={cards.map((card, index) => ownCard(card, seat, index))} />
            </group>
          )
        })()}

      {/* The fireworks */}
      <Zone layout={fireworkSlots} size={CARD_SIZE} cards={fireworkCards} />
      {playLit &&
        view.fireworks.map((firework, column) =>
          firework.cards.length === 0 ? <LightPool key={`pool-${firework.color}`} size={{ width: middle.width, height: middle.height }} state={playLit} position={[fireworkPoses(column, 1, columns)[0]!.position.x, 0.04, fireworkPoses(column, 1, columns)[0]!.position.z]} /> : null,
        )}
      {offer.play && (
        <>
          <Hotspot {...areaOf(playArea)} ariaLabel={words.play} onPress={playCard} onTouch={touch("play")} />
          <ActionLabel at={{ ...centreOf(playArea), y: 0.06 }} over={{ width: playArea.maxX - playArea.minX, depth: playArea.maxZ - playArea.minZ }} label={words.play} onPress={playCard} touch={touched("play")} onTouch={touch("play")} />
        </>
      )}

      {/* The burst of each firework that holds its 5, laid above its column: thumped down when the last move completed it */}
      {view.fireworks.map((firework, column) => {
        const texture = art.burst(firework.color)
        if (firework.cards.length < TOP_VALUE || !texture) return null
        const place = burstPlace(column, columns)
        const at = playing ? timeline.bursts.get(firework.color) : undefined
        return (
          <group key={`burst-${firework.color}`} position={[place.x, 0.03, place.z]}>
            <Stamp entering={at !== undefined} delay={at ?? 0}>
              <Picture texture={texture} width={place.width} />
            </Stamp>
          </group>
        )
      })}

      {/* The discard pile */}
      <Zone layout={discardPoses(discarded.length, columns)} size={CARD_SIZE} cards={discardCards} />
      <DiscardPeek at={centreOf(discardArea)} open={peek.open} cards={peekCards} />
      {discardLit && discarded.length === 0 && <LightPool size={{ width: middle.width, height: middle.height }} state={discardLit} position={[centreOf(discardArea).x, 0.04, centreOf(discardArea).z]} />}
      {offer.discard && (
        <>
          <Hotspot {...areaOf(discardArea)} ariaLabel={words.discard} onPress={discardCard} onTouch={touch("discard")} />
          <ActionLabel at={{ ...centreOf(discardArea), y: 0.06 }} over={{ width: discardArea.maxX - discardArea.minX, depth: discardArea.maxZ - discardArea.minZ }} label={words.discard} onPress={discardCard} touch={touched("discard")} onTouch={touch("discard")} />
        </>
      )}

      {/* The draw pile: only its size is known, so it is a count, face down, which the pile writes under itself */}
      <Pile frame={deckPlace(columns)} count={view.deck} size={CARD_SIZE} back={art.back} scale={MIDDLE.cardScale} limit={14} />

      {/* The eight blue tokens in a row under the piles, each on its slot: a token given leaves its slot empty, the last of the row first, and comes back to it when a token is won back */}
      {Array.from({ length: 8 }, (_, i) => {
        const spot = tokenSpot(i, view.clues)
        return (
          <Fragment key={`clue-${i}`}>
            <PieceSlot at={spot} size={MIDDLE.lower.token} />
            {spot.there && (
              <Piece id={`clue-${i}`} model="disc" at={{ x: spot.x, z: spot.z }} size={MIDDLE.lower.token} color={theme.background} shadow={false} {...(art.clueToken ? { faces: { top: art.clueToken } } : {})} />
            )}
          </Fragment>
        )
      })}

      {/* The bonus tiles of 5 Flamboyants: the ones left face down in a stack, the ones turned face up in a row beside it, the last on the right */}
      {view.tiles && <BonusTiles art={art} tiles={view.tiles} place={bonusPlace(columns)} color={HOLDER_COLOR} />}

      {/* The Error tiles, in the state of the mistakes made: a mistake of the last move turns them once its card has gone to the discard pile */}
      <MistakeTiles art={art} mistakes={view.mistakes} turning={turning} at={timeline.mistakeAt ?? 0} place={mistakes} />

      {/* A card of the table held up to be read */}
      <CardFocus card={focus ? { id: focus.id, front: focus.front, back: art.back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
    </>
  )
}

/** The panel of a piece of information for a teammate, hung in front of their hand (`clueSpot`) */
function clueOverlay(line: Line): { at: { x: number; z: number; y: number }; anchor: OverlayAnchor } {
  const spot = clueSpot(line)
  return { at: { x: spot.x, z: spot.z, y: 0.05 }, anchor: spot.anchor }
}

/**
 * The area that a press counts in to choose a teammate for a piece of information: over their cards and their plate, in the frame of their seat, and over their hand where the camera sees it stand (`seenHand`): a hand at a seat at the
 * side of the table is seen leaning outward, past the box its poses make on the table
 */
function TeammateArea({ line, chairs, label, onPress, onTouch }: { line: Line; chairs: number; label: string; onPress: () => void; onTouch: (touch: Touch) => void }) {
  const eye = useEye()
  return <Hotspot {...hotspotOf({ frame: line.seat, box: line.press }, seenHand(line, chairs, eye))} ariaLabel={label} onPress={onPress} onTouch={onTouch} />
}

/** The side of a bonus tile on the table, square: a little more than half a card of the middle wide */
const TILE_SHARE = 0.6

/** The bonus tiles of 5 Flamboyants: the stack of the tiles left, face down, and each tile turned, face up beside it in the order they were turned, its picture from Sanity (the tile's colour alone while Sanity has none) */
function BonusTiles({ art, tiles, place, color }: { art: Art; tiles: { left: number; spent: readonly BonusTile[] }; place: { x: number; z: number }; color: string }) {
  const size = middleCard().width * TILE_SHARE
  const gap = size * 0.15
  return (
    <>
      <Stack id="bonus-tiles" count={tiles.left} model="square" size={size} at={{ x: place.x, z: place.z }} color={color} shadow={false} />
      {tiles.spent.map((tile, i) => {
        const face = art.tile(tile)
        return <Piece key={`tile-${i}`} id={`bonus-tiles:${tiles.left + tiles.spent.length - 1 - i}`} model="square" size={size} at={{ x: place.x + (i + 1) * (size + gap), z: place.z }} color={color} shadow={false} {...(face ? { faces: { top: face } } : {})} />
      })}
    </>
  )
}

/** The Error tiles as a picture lying on the table: the band of the owner's picture for the mistakes made; a mistake of the last move lands the new band on the old one with a thump */
function MistakeTiles({ art, mistakes, turning, at, place }: { art: Art; mistakes: number; turning: boolean; at: number; place: ReturnType<typeof mistakesPlace> }) {
  const now = art.mistakes(mistakes)
  if (!now) return <LightPool size={{ width: place.width, height: place.depth }} state="base" position={[place.x, 0.02, place.z]} />
  const before = turning ? art.mistakes(mistakes - 1) : null
  return (
    <group position={[place.x, 0.02, place.z]}>
      {before && <Picture texture={before} width={place.width} order={3} />}
      <Stamp key={mistakes} entering={turning} delay={at}>
        <Picture texture={now} width={place.width} lift={0.004} />
      </Stamp>
    </group>
  )
}

/** The table whose plates give the size of the plates of every table: five players, the fullest table of the game */
const PLATES_AS_AT = 5

export function Scene(props: SceneProps) {
  const players = props.view.hands.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const columns = props.view.fireworks.length
  const camera = useMemo(() => cameraFor(players, viewport, seated, columns), [players, viewport, seated, columns])
  // A plate has on the screen the size it has at a table of five, the fullest: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated, columns)), [camera, players, viewport, seated, columns])
  // A card or a teammate picked is let go by a press on the empty table
  const letGo = props.pick.kind !== "none" ? () => props.onPick(NO_PICK) : undefined
  // The table: a night blue, with a burst of the game strewn at random sizes, faint
  // the red firework of the game, a whole round burst (the blue one is half a round), read as its two tones and laid in shades of blue (the owner, 2026-12-14)
  const burst = useMatPicture(props.catalog.suits.red.firework)
  const surface = useMemo(() => gameCloth("#0a1838", burst && { kind: "motif", picture: burst, line: "#5f8fe0", ink: "light", levels: [10, 200], across: 5, scale: 0.7, opacity: 0.14, scatter: { jitter: 0.5, sizes: [0.4, 1], gaps: 0.35 } }), [burst])
  return (
    <Table celebration={CELEBRATION} camera={camera} plates={plates} photo={PHOTO} surface={surface} vignette={TABLE_VIGNETTE} lights held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook states={HANABI_LIGHT} body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}

/** The colour of the stands: the model's black lost in the night blue of the table, so a slate that reads on it, lit by the table's lights (the owner, 2026-12-14: the stand is not seen) */
const HOLDER_COLOR = "#34415f"

/** The stand a hand is held up in, another player's or the viewer's own (`own`): the game's own model, under the feet of their cards */
function HandHolder({ url, chairs, cards, seat, own = false }: { url: string; chairs: number; cards: number; seat: SeatSpot; own?: boolean }) {
  const pose = useMemo(() => {
    const local = holderPose(chairs, seat, cards, own)
    return { ...inFrame(seat, local), size: local.size }
  }, [chairs, cards, seat, own])
  return <Model url={url} size={pose.size} color={HOLDER_COLOR} position={[pose.position.x, pose.position.y, pose.position.z]} quaternion={pose.quaternion} />
}

