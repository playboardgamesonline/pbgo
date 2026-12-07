"use client"

import { COLORS, type Face, type HandCard, type PlayerView, TOP_VALUE } from "@hanabi/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  FELT_MAT,
  CardLook,
  CARD_MOTION,
  CARD_BODY,
  ActionLabel,
  type CardState,
  centreOf,
  effectiveState,
  Hotspot,
  hotspotOf,
  LightPool,
  NO_TOUCH,
  Picture,
  Piece,
  Pile,
  pieceModel,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  shifted,
  Stamp,
  type SurfaceProps,
  Table,
  type TableBox,
  type Touch,
  TableOverlay,
  type OverlayAnchor,
  pointInFrame,
  useLettering,
  useSettings,
  useViewport,
  Zone,
  type ZoneCard,
  plateScale,
} from "@pbgo/table"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { Color as Tint } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { closeZoom, closeZoomUnless, toggleZoom } from "@pbgo/core/lib/lens"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import { usePointed } from "./film"
import {
  burstPlace,
  CARD,
  chairsOf,
  dealtFrom,
  deckPlace,
  discardBox,
  discardPoses,
  fireworkPoses,
  fireworksBox,
  HAND_SETTINGS,
  handPoses,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  MIDDLE,
  middleCard,
  mistakesPlace,
  SCREEN_SHIFT,
  NOTES_GAP,
  tokenSpot,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { type Art, CARD_SIZE, notesPlan, useArt } from "./textures"
import { ClueBar } from "../game/bars"
import { chooseTold, type ClientAction, clueAction, NO_PICK, type Offer, type Pick, pointedBy, pressOwnCard, pressTeammate } from "./turn"

/** How thick a blue token is, in world units: a disc of the kit (`pieceModel`) as wide as the tokens of the middle, so that the tokens of a stack lie on one another */
const TOKEN_THICKNESS = pieceModel("disc").height * MIDDLE.left.token

/** How far the pool of light of the table reaches, in world units: past it the table is its plain edge colour */
const POOL_RADIUS = 20

/** How far the table and its pool of light are taken toward black from the colours of the settings: the owner's call for every table, dark, with no grain */
const DARKER = 0.35

/** A colour of the settings taken toward black by a share */
const darker = (color: string, share: number) => `#${new Tint(color).multiplyScalar(1 - share).getHexString()}`

/** The felt of the table: the kit's (`FELT_MAT`), made deeper and longer in the fibre, since on a table this dark the kit's own barely shows, its light in the cloth's own hue (`hue`) so that the table keeps its colour */
const HANABI_FELT: SurfaceProps["layers"] = [{ kind: "felt", strength: 1, fibre: 22, density: 1.2, hue: true }]

/** The table: the edge colour of the settings taken toward black, under the felt of the platform's tables, and a pool of light of the settings' surface colour round the middle, where the cards lie */
const surfaceOf = (theme: { surface: string; surfaceDark: string }): SurfaceProps => ({ ...FELT_MAT, layers: HANABI_FELT, color: darker(theme.surfaceDark, DARKER), light: { center: darker(theme.surface, DARKER * 0.6), radius: POOL_RADIUS } })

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
    if (hand.playerId === view.me) return offer.hand ? [] : hand.cards.map((card) => card.id)
    if (offer.clue?.player === hand.playerId || offer.teammates.includes(hand.playerId)) return []
    return hand.cards.filter((card) => !pointed.has(card.id)).map((card) => card.id)
  })
  const fireworks = offer.play ? [] : view.fireworks.flatMap((firework) => firework.cards.slice(-1).map((face) => face.id))
  const discard = offer.discard ? [] : view.discard.slice(-1).map((face) => face.id)
  return [...hands, ...fireworks, ...discard]
}

function World({ view, catalog, pick, offer, onPick, onAction, timeline, playing, held: onStartScreen }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace, and the viewer's hand, held on the screen, is the kit's Hand folder
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 3 })
  const { theme } = useSiteSettings()
  const { nickname } = useGame()
  // The lettering on the table is the kit's (`useLettering`): the display font the game uploaded to its Sanity project, else the kit's own, for the plates, the counts and the values of the notes
  const lettering = useLettering()
  const art = useArt(catalog, { night: theme.background, ink: theme.foreground, font: lettering.display })
  const { words } = catalog
  const meId = view.me
  const ids = view.hands.map((hand) => hand.playerId)
  // The line of every player, along the axis of their seat: the plate and the hand, in the frame of the seat
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  // The cards a piece of information of the last move points at, for the time it takes to see them
  const pointed = usePointed(timeline.v, playing ? timeline.pointed : [])
  // The opening deal: the cards come in from the draw pile one after the other, one to each player in turn, once the start screen has gone; none lies on the table while it is up
  const dealing = playing && timeline.opening && !onStartScreen
  const size = view.hands[0]?.cards.length ?? 0
  const dealt = dealtFrom()
  /** Where a card of a hand comes in from, and when: the opening deal (round after round, a card to each player in turn: the first card dealt ends at the right of a hand) or a card drawn with the last move. Nothing for a card that was already there */
  const entranceOf = (card: number, seat: number, index: number): Pose | undefined => {
    if (dealing) return { ...dealt, delay: ((size - 1 - index) * ids.length + seat) * PACE_SETTINGS.deal }
    const at = playing ? timeline.drawn.get(card) : undefined
    return at === undefined ? undefined : { ...dealt, delay: at }
  }

  // a card zoomed to be read is laid back when the board goes
  useEffect(() => () => closeZoom(), [])
  /** A card that does nothing when pressed is zoomed by a click, to be read with its notes (`Lens` of the screen), and laid back by another */
  const zoom = (id: number, face: Face | null, notes: ReturnType<Art["notes"]>, at: "top" | "bottom") =>
    toggleZoom({ id, face: (face ? art.face(face) : art.back).image as HTMLCanvasElement, notes: notes ? { canvas: notes.texture.image as HTMLCanvasElement, at, height: notes.height } : null })

  // What the viewer does to the areas that take a press (the hands of the teammates, the fireworks, the discard pile): the cards under an area are lit from it
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const touched = (key: string) => touches[key] ?? NO_TOUCH
  const touch = (key: string) => (next: Touch) => setTouches((now) => ({ ...now, [key]: next }))

  const picked = pick.kind === "card" ? pick.card : null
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
    const notes = art.notes(notesPlan(card.notes))
    const at = "top"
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
    return { ...base, onPress: () => zoom(card.id, card.face, notes, at) }
  }

  /** A card of the viewer's hand: the back (the face once the game is over), the notes across its upper part, picked or pointed at, lit on the viewer's turn, and picked by a press at any moment of a game that runs, to be moved, shifted, played or discarded */
  const ownCard = (card: HandCard, seat: number, index: number, toFrame: (pose: Pose) => Pose): ZoneCard => {
    const notes = art.notes(notesPlan(card.notes))
    const at = "top"
    const from = entranceOf(card.id, seat, index)
    const base: ZoneCard = {
      key: card.id,
      id: card.id,
      front: card.face ? art.face(card.face) : art.back,
      back: art.back,
      children: <Notes notes={notes} />,
      ...(from ? { from: toFrame(from) } : {}),
    }
    if (!offer.hand) return { ...base, onPress: () => zoom(card.id, card.face, notes, at) }
    const state: CardState | undefined = card.id === picked || pointed.has(card.id) ? "selected" : offer.myTurn ? "interactive" : undefined
    return {
      ...base,
      ...(state ? { state } : {}),
      onPress: () => {
        closeZoom()
        onPick(pressOwnCard(pick, card.id))
      },
      ariaLabel: fill(words.yourCard, { number: index + 1 }),
    }
  }

  /** The slots of the viewer's hand on the screen: the kit's, the card picked brought forward over its neighbours, a card shifted out of line standing above the others */
  const ownLayout = (cards: readonly HandCard[], screen: ScreenHandView): Pose[] => {
    const raised = cards.findIndex((card) => card.id === picked)
    const slots = screenHandLayout(cards.length, screen, CARD_SIZE, HAND_SETTINGS, raised)
    return slots.map((slot, i) => (cards[i]?.shifted ? shifted(slot, { y: CARD.height * slot.scale * SCREEN_SHIFT }) : slot))
  }

  // The fireworks, a column for each colour in the order of the colours, and what lies on them: lit while a card picked can be played on them
  const playLit = offer.play ? effectiveState("interactive", touched("play")) : undefined
  const fireworkCards: ZoneCard[] = []
  const fireworkSlots: Pose[] = []
  view.fireworks.forEach((firework, column) => {
    const slots = fireworkPoses(column, firework.cards.length)
    firework.cards.forEach((face, i) => {
      fireworkSlots.push(slots[i]!)
      // the card on top of its firework is the one that is seen, and the one a click zooms: the cards under it lie hidden
      const top = i === firework.cards.length - 1
      fireworkCards.push({
        key: face.id,
        id: face.id,
        front: art.face(face.type),
        back: art.back,
        ...(playLit ? { state: playLit } : top ? { onPress: () => zoom(face.id, face.type, null, "bottom") } : {}),
      })
    })
  })

  // The discard pile, the cards stacked on one another in the order they were discarded, the last one on top. Lit while a card picked can be discarded
  const discardLit = offer.discard ? effectiveState("interactive", touched("discard")) : undefined
  const discarded = view.discard
  const lastDiscarded = discarded.at(-1)?.id
  const discardCards: ZoneCard[] = discarded.map((face) => ({
    key: face.id,
    id: face.id,
    front: art.face(face.type),
    back: art.back,
    ...(discardLit ? { state: discardLit } : face.id === lastDiscarded ? { onPress: () => zoom(face.id, face.type, null, "top") } : {}),
  }))

  // a card zoomed that can now be pressed for something else, or that left its place, is laid back
  const alive = zoomableIds(view, offer, pointed).join(",")
  useEffect(() => closeZoomUnless(new Set(alive ? alive.split(",").map(Number) : [])), [alive])

  const middle = middleCard()
  const mistakes = mistakesPlace()
  const playArea = fireworksBox()
  const discardArea = discardBox()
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
            <PlayerSeat id={hand.playerId} frame={line.seat} above={line.hand} font={lettering.display} nameStyle={{ weight: lettering.weight }} />
            {!viewer && (
              <Zone
                frame={line.seat}
                layout={handPoses(hand.cards.length, chairs, hand.cards.map((card) => card.shifted), line.seat)}
                size={CARD_SIZE}
                cards={onStartScreen ? [] : hand.cards.map((card, index) => otherCard(card, hand.playerId, seat, index, hand.cards))}
              />
            )}
            {!viewer && offer.clue?.player === hand.playerId && (
              <TableOverlay {...clueAnchor(line)} name="clue">
                <ClueBar
                  catalog={catalog}
                  player={nickname(hand.playerId)}
                  hand={hand.cards}
                  told={offer.clue.told}
                  disabled={false}
                  onTell={(told) => onPick(chooseTold(pick, told))}
                  onGive={() => {
                    if (!offer.clue?.told) return
                    onAction(clueAction(hand.playerId, offer.clue.told))
                    onPick(NO_PICK)
                  }}
                />
              </TableOverlay>
            )}
            {!viewer && offer.teammates.includes(hand.playerId) && <TeammateArea line={line} label={fill(words.teammate, { player: nickname(hand.playerId) })} onPress={() => onPick(pressTeammate(pick, hand.playerId))} onTouch={touch(`player:${hand.playerId}`)} />}
          </group>
        )
      })}

      {/* The viewer's hand, held at the bottom left of the screen: the backs of their cards with what the table was told about each, which they read and never the faces */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => {
            const seat = ids.indexOf(meId)
            const cards = onStartScreen ? [] : (view.hands[seat]?.cards ?? [])
            return <Zone layout={ownLayout(cards, screen)} size={CARD_SIZE} cards={cards.map((card, index) => ownCard(card, seat, index, screen.local))} />
          }}
        </ScreenHand>
      )}

      {/* The fireworks */}
      <Zone layout={fireworkSlots} size={CARD_SIZE} cards={fireworkCards} />
      {playLit &&
        view.fireworks.map((firework, column) =>
          firework.cards.length === 0 ? <LightPool key={`pool-${firework.color}`} size={{ width: middle.width, height: middle.height }} state={playLit} position={[fireworkPoses(column, 1)[0]!.position.x, 0.04, fireworkPoses(column, 1)[0]!.position.z]} /> : null,
        )}
      {offer.play && (
        <>
          <Hotspot {...areaOf(playArea)} ariaLabel={words.play} onPress={playCard} onTouch={touch("play")} />
          <ActionLabel at={{ ...centreOf(playArea), y: 0.06 }} over={{ width: playArea.maxX - playArea.minX, depth: playArea.maxZ - playArea.minZ }} label={words.play} onPress={playCard} touch={touched("play")} onTouch={touch("play")} />
        </>
      )}

      {/* The burst of each firework that holds its 5, laid above its column: thumped down when the last move completed it */}
      {view.fireworks.map((firework) => {
        const texture = art.burst(firework.color)
        if (firework.cards.length < TOP_VALUE || !texture) return null
        const place = burstPlace(COLORS.indexOf(firework.color))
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
      <Zone layout={discardPoses(discarded.length)} size={CARD_SIZE} cards={discardCards} />
      {discardLit && discarded.length === 0 && <LightPool size={{ width: middle.width, height: middle.height }} state={discardLit} position={[centreOf(discardArea).x, 0.04, centreOf(discardArea).z]} />}
      {offer.discard && (
        <>
          <Hotspot {...areaOf(discardArea)} ariaLabel={words.discard} onPress={discardCard} onTouch={touch("discard")} />
          <ActionLabel at={{ ...centreOf(discardArea), y: 0.06 }} over={{ width: discardArea.maxX - discardArea.minX, depth: discardArea.maxZ - discardArea.minZ }} label={words.discard} onPress={discardCard} touch={touched("discard")} onTouch={touch("discard")} />
        </>
      )}

      {/* The draw pile: only its size is known, so it is a count, face down, which the pile writes under itself */}
      <Pile frame={deckPlace()} count={view.deck} size={CARD_SIZE} back={art.back} scale={MIDDLE.cardScale} limit={14} />

      {/* The eight blue tokens under the Error tiles: the ones in the lid in a stack, the ones taken out of it lying turned over here and there on its right; a token given glides from the top of the stack to its place, and back */}
      {Array.from({ length: 8 }, (_, i) => {
        const spot = tokenSpot(i, view.clues, TOKEN_THICKNESS)
        return (
          <Piece
            key={`clue-${i}`}
            id={`clue-${i}`}
            model="disc"
            at={{ x: spot.x, z: spot.z, yaw: spot.yaw }}
            y={spot.y}
            size={MIDDLE.left.token}
            color={theme.background}
            shadow={false}
            {...(art.clueToken ? { faces: { top: art.clueToken } } : {})}
            face={spot.inLid ? "top" : "bottom"}
          />
        )
      })}

      {/* The Error tiles, in the state of the mistakes made: a mistake of the last move turns them once its card has gone to the discard pile */}
      <MistakeTiles art={art} mistakes={view.mistakes} turning={turning} at={timeline.mistakeAt ?? 0} place={mistakes} />

    </>
  )
}

/** How far from a teammate's cards or plate the choices of a piece of information for them stand, in world units */
const CLUE_REACH = { beside: 0.35, inward: 0.6 }

/**
 * Where the choices of a piece of information for a teammate are pinned, so that they stand next to the player they are about. A hand that lies across the screen (the player across the table) has them beside it, at its end on the right of
 * the screen, where the table is free; a hand that runs up the screen (a player at a side) has them on the middle's side of the plate, in line with the cards, their edge nearest the player pinned there
 */
function clueAnchor(line: Line): { at: { x: number; z: number; y: number }; anchor: OverlayAnchor } {
  const middle = (line.hand.minZ + line.hand.maxZ) / 2
  const start = pointInFrame(line.seat, { x: line.hand.minX, z: middle })
  const end = pointInFrame(line.seat, { x: line.hand.maxX, z: middle })
  if (Math.abs(end.x - start.x) > Math.abs(end.z - start.z)) {
    const right = end.x > start.x ? line.hand.maxX + CLUE_REACH.beside : line.hand.minX - CLUE_REACH.beside
    return { at: { ...pointInFrame(line.seat, { x: right, z: middle }), y: 0.05 }, anchor: "left" }
  }
  const at = pointInFrame(line.seat, { x: (line.hand.minX + line.hand.maxX) / 2, z: line.plateBox.minZ - CLUE_REACH.inward })
  return { at: { ...at, y: 0.05 }, anchor: start.x > 0 ? "right" : "left" }
}

/** The area that a press counts in to choose a teammate for a piece of information: over their cards and their plate, in the frame of their seat */
function TeammateArea({ line, label, onPress, onTouch }: { line: Line; label: string; onPress: () => void; onTouch: (touch: Touch) => void }) {
  return <Hotspot {...hotspotOf({ frame: line.seat, box: line.press })} ariaLabel={label} onPress={onPress} onTouch={onTouch} />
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
  const { theme } = useSiteSettings()
  const players = props.view.hands.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the debug panel edits
  // this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of five, the fullest: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  // A card or a teammate picked is let go by a press on the empty table
  const letGo = props.pick.kind !== "none" ? () => props.onPick(NO_PICK) : undefined
  const surface = useMemo(() => surfaceOf(theme), [theme])
  return (
    <Table camera={camera} plates={plates} photo={PHOTO} surface={surface} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
