"use client"

import type { CardFace, PlayerView, PublicSeat } from "@flip-7/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { boxShape, Burst, CARD_BODY, CARD_MOTION, CardLook, type CardState, chairsOf, DiscardPeek, dropLit, effectiveState, FloorButton, gameCloth, Glide, Hotspot, hotspotOf, LightPool, LineAction, NO_TOUCH, onTable, Pile, pile, plateScale, PlayerSeat, PointsPop, type Pose, Shake, type SurfaceProps, Table, TABLE_ICONS, type Touch, useCount, useDragState, useDropZones, useHandDrag, useLettering, usePeek, useSettings, useViewport, type Vignette, Zone, type ZoneCard } from "@pbgo/table"
import { tableLight } from "@pbgo/table/table-lights"
import { type ReactNode, useDeferredValue, useMemo, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { madeFlip7 } from "../../lib/flip7-line"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { peekCards } from "./discard-peek"
import { CARD, cardScaleOf, cardsBox, dealtFrom, floorPlan, frameOf, heldPoses, LAYOUT_FIELDS, LAYOUT_SETTINGS, linePoses, lines, lyingBox, pilePlaces, seatSpots, stickerPlaces, stripShift, zones } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS } from "./pacing"
import { Sticker } from "./stickers"
import { CARD_SIZE, useFaces } from "./textures"

/** The light of the table (`TABLE_LOOKS` of the kit) */
const LIGHT = tableLight("flip-7")

/**
 * The table: the teal of its box, a little deeper and calmer (#197c7d: the teal frame of its cover, #0aa5a7, at 85 % of its lightness and 75 % of its saturation; the owner, 2026-12-15: "la couleur de la boîte", then "pas aussi clair et pétillant"), flat and even, with no pool of light. Over it, tone on tone, the fan of the number cards laid in scales, on the fine weave of every game's table (`gameCloth`); the window
 * darkens evenly toward its edges (the owner's choices, 2026-12-13)
 */
const TABLE_SURFACE: SurfaceProps = gameCloth("#197c7d", { kind: "fans", line: "#2a9294", across: 10, opacity: 0.24 })
const TABLE_VIGNETTE: Vignette = { strength: 0.6, reach: 0.4 }

export type SceneProps = {
  view: PlayerView
  /** The pictures of the cards, the names of the action cards and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** A player's total as the line under their name, in the visitor's language (`pointsShort` of the skin) */
  pointsText: (points: number) => string
  /** The viewer turns the next card over (they pressed the draw pile) */
  onHit: () => void
  /** The viewer banks their line */
  onStay: () => void
  /** The viewer, the dealer, deals the next round */
  onDeal: () => void
  /** The viewer gives the action card they hold to this player */
  onTarget: (playerId: string) => void
  /** Seconds that each card turned over by the last move waits before it comes in from the draw pile, by id (`timelineOf`): the three cards of a Flip Three come one after the other */
  entrances: ReadonlyMap<number, number>
  /** The last move is still playing out: the seats say what the table said before it, until it has */
  busy: boolean
  /** The start screen is up: the camera's entrance waits for it to go (`held` of the shared `Table`), and the cards of the opening deal wait with it */
  held?: boolean
  /** Called once when the table is drawn with everything it waited for (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

/** The word under a player's line when they are out of the round: bust, frozen or stayed. A player still in has none. */
const statusOf = (status: PublicSeat["status"], words: ClientCatalog["words"]) =>
  status === "busted" ? words.busted : status === "frozen" ? words.frozen : status === "stayed" ? words.stayed : undefined

/** What a line's moments play: a count for each, raised when the table sees the thing happen (the kit's `useMoment`), so that a table opened or reloaded plays none */
type Plays = { banked: number; bust: number; flip7: number; points: number; big: boolean }

/** A Flip 7 is announced over the whole screen first (the game's announcement, about 2.4 s): its points pop and its light bursts as the announcement leaves */
const AFTER_ANNOUNCEMENT = 1.6

/**
 * The moments of a player's line, the kit's: when a player stays or is frozen the points of their line pop up over it, a Flip 7 bursts in the accent of the game, and a bust shakes the line and rings dark red under it. They follow what the
 * seat says once the last move has played out (`said`), so a bust that comes with the third card of a Flip Three shakes when that card has landed.
 */
function LineMoments({ status, score, flip7, at, scale, cardsWide, accent, children }: { status: PublicSeat["status"]; score: number; flip7: boolean; at: { x: number; z: number }; scale: number; cardsWide: number; accent: string; children: ReactNode }) {
  const [seen, setSeen] = useState(status)
  const [plays, setPlays] = useState<Plays>({ banked: 0, bust: 0, flip7: 0, points: 0, big: false })
  if (status !== seen) {
    setSeen(status)
    if (status === "busted") setPlays((p) => ({ ...p, bust: p.bust + 1 }))
    else if (seen === "active" && (status === "stayed" || status === "frozen") && score > 0) setPlays((p) => ({ ...p, banked: p.banked + 1, points: score, big: flip7, flip7: flip7 ? p.flip7 + 1 : p.flip7 }))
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

/** A player's total, which counts up to its new value when a round is scored (the kit's `useCount`) */
function CountedSeat({ total, pointsText, ...props }: { total: number; pointsText: (points: number) => string } & Omit<Parameters<typeof PlayerSeat>[0], "line">) {
  const shown = useCount(total)
  return <PlayerSeat {...props} line={pointsText(shown)} />
}

/** The zone of a player that the action card is let go on */
const playerDrop = (id: string) => `player:${id}`

function World({ view, catalog, pointsText, onHit, onStay, onDeal, onTarget, entrances, busy, held }: SceneProps) {
  // The table's own folders (camera, cards, seats, lights...) are made by the shared `Table`; the game binds the knobs of its layout and of its pace
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  // The lettering on the table is the kit's (`useLettering`): the fonts the game uploaded to its Sanity project, the display font for names, buttons and counts, else the kit's own
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words } = catalog
  const meId = view.me
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const spots = useMemo(() => seatSpots(ids, meId), [key, meId])
  const placed = useMemo(() => lines(spots, meId), [spots, meId])
  // the chairs of the table, and the size every card of its surface has: the lines, the cards set aside, the piles and the action card to give
  const chairs = chairsOf(ids.length, meId !== null)
  const cardScale = cardScaleOf(chairs)
  const areas = useMemo(() => zones(placed, chairs), [placed, chairs])
  const { nickname } = useGame()
  const { theme } = useSiteSettings()
  const accent = theme.accent
  const { deck, discard } = pilePlaces()
  const phase = view.phase
  const myTurn = phase.kind === "turn" && phase.player === meId
  const choosing = phase.kind === "target" && phase.player === meId
  // the next round is dealt by the clock of the break; only a round that ended with no clock is still dealt by its dealer
  const dealing = phase.kind === "between" && !phase.clock && phase.dealer === meId
  // While the discard has no card, which is the whole first round, the draw pile and the pad lie centred on the table; when it gets its first card they make room for it and glide to their places (`stripShift`, `Glide`). They stay there for the rest of the game: a discard that a
  // reshuffle empties does not bring them back, and a table that is opened or reloaded in a later round finds them in place
  const [discardSeen, setDiscardSeen] = useState(view.discard.length > 0)
  if (!discardSeen && view.discard.length > 0) setDiscardSeen(true)
  const shift = discardSeen ? 0 : stripShift(chairs)
  const dealt = dealtFrom(chairs, shift)
  const plan = floorPlan(chairs)
  // What the visitor does to the area of each player that can get the action card (the pointer over it, the keyboard focus on it, the pointer down): the cards under it are lit from it
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  // The action card to give can also be dragged from beside the draw pile onto a player who can get it: their area is the zone, lit as for a press and fully under the pointer, and a drop there gives it to them. The card lies in the group that glides, so
  // a point of the table is moved into that group (`shift`)
  const drag = useHandDrag()
  const dragState = useDragState()
  const dropTargets = choosing && !busy ? phase.targets : []
  useDropZones(dropTargets.flatMap((id) => (areas.get(id) ? [{ id: playerDrop(id), shape: boxShape(areas.get(id)!.box, areas.get(id)!.frame) }] : [])))
  const inStrip = (pose: Pose): Pose => ({ ...pose, position: pose.position.clone().setX(pose.position.x - shift) })

  // What a seat says, the word under the name and the total, is what the table said before the last move until the move has played out: a player who busts with the third card of a Flip Three is not out before that card has landed
  const now = useMemo(() => new Map(view.players.map((player) => [player.id, { status: player.status, total: player.total }])), [view.players])
  const [settled, setSettled] = useState(now)
  if (!busy && settled !== now) setSettled(now)
  const said = busy ? settled : now

  // A card the last move turned over comes in from above the draw pile after the time the timeline gives it, so that they come one after the other. Every other card is where it was, or flies from where it lay: the table remembers
  // where a card with the same id was a moment ago. The cards of the opening deal wait for the start screen to go
  // `from` is where a card comes in from, in the frame of the group it is in: the table's for the lines, the strip's for the action card to give, which lies in the group that glides and so comes from the draw pile as it lies in that group, unshifted
  const cardsOf = (list: readonly CardFace[], state: CardState = "base", origin: typeof dealt = dealt): ZoneCard[] =>
    (held ? [] : list).map((face) => {
      const delay = entrances.get(face.id)
      // An action card tells what it does while it is looked at, or while it is the card to give (the kit's card hint); a number or a modifier says it with its figure
      const hint = face.type in catalog.effects ? { title: catalog.names[face.type]!, text: catalog.effects[face.type]! } : null
      return { key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, state, hint, from: delay === undefined ? null : { ...origin, delay } }
    })
  // The engine's discard is top first and a pile layout is bottom first
  const discarded = [...view.discard].reverse()
  // The pointer on the discard pile opens a small window over it with what it holds (the aid `discard-view`)
  const peek = usePeek()
  const discardCards = cardsOf(discarded).map((card, i, all) => (i === all.length - 1 ? { ...card, onHover: peek.onHover } : card))

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        // Everything of the player lies in the frame of their seat, which faces the middle of the table: from the middle outward, the plate, the line, the cards set aside
        const frame = frameOf(line)
        const pickable = choosing && phase.targets.includes(player.id)
        const seat = said.get(player.id) ?? now.get(player.id)!
        // In the break between two rounds, once the last move has played out, the plate reads what the round gave the player before their total
        const roundPoints = phase.kind === "between" && !busy ? (view.rounds.at(-1)?.[view.players.indexOf(player)] ?? null) : null
        // A busted player can no longer play: all their cards go grey and dark until the next round (a frozen or a stayed one has banked their points and keeps the colour of their cards; the word under the name says which)
        const out = seat.status === "busted"
        // A player who can get the action card the viewer holds has their cards in the state `interactive`, and the table raises it to `hover` and `pressed` from what the visitor does to their area
        const touch = touches[player.id] ?? NO_TOUCH
        const state: CardState = out ? "out" : (dropLit(dragState, playerDrop(player.id), pickable ? effectiveState("interactive", touch) : undefined) ?? "base")
        const area = hotspotOf(areas.get(player.id)!)
        // The BUST! stamp and the "+15 point bonus" badge lie on the table when the table says so, that is once the move has played out (`said`), and stay until the next round. A stamp is drawn only if the game document has its picture
        const { bust, bonus } = faces.stickers
        const places = stickerPlaces(line, bust?.aspect ?? 1.8, bonus?.aspect ?? 1.65)
        const bonusEarned = seat.status === "stayed" && madeFlip7(player.cards)
        return (
          <group key={player.id}>
            {/* The plate stands on the side of the line that faces the middle of the table, in the frame of the seat, turned as the cards are: the name is read over the cards by the player who sits there */}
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
            <LineMoments status={seat.status} score={player.score} flip7={madeFlip7(player.cards)} at={line.at} scale={line.scale} cardsWide={Math.max(1, player.cards.length) * CARD.width * line.scale} accent={accent}>
              {/* What lies in front of the player: every card is face up, in the frame of the seat */}
              <Zone frame={frame} layout={linePoses(player.cards.length, line)} size={CARD_SIZE} cards={cardsOf(player.cards, state)} />
              {/* The Freeze and Flip Three cards flipped during a Flip Three wait, face up, beyond the line on the side of the player, until its three cards are done */}
              <Zone frame={frame} layout={heldPoses(player.held.length, line)} size={CARD_SIZE} cards={cardsOf(player.held, state)} />
            </LineMoments>
            {/* On the viewer's turn Stay lies on the table just right of their own cards, an open hand with no word (the owner, 2026-12-25): it keeps what it is beside. It is there but dim when the viewer holds nothing to bank */}
            {myTurn && player.id === meId && (
              <LineAction frame={frame} box={lyingBox(player.cards.length, line)} icon={TABLE_ICONS.stay} ariaLabel={words.stay} disabled={!phase.canStay} onPress={onStay} />
            )}
            {/* The area of the table that is pressed to give this player the card the viewer holds: their cards with their plate, and a little room round them. It is invisible, the cards say that it can be pressed; a player with no card yet is lit by a pool of light where their cards will lie */}
            {pickable && (
              <>
                <Hotspot
                  at={area.at}
                  width={area.width}
                  depth={area.depth}
                  ariaLabel={fill(words.targetPlayer, { target: nickname(player.id) })}
                  onPress={() => onTarget(player.id)}
                  onTouch={(next) => setTouches((all) => ({ ...all, [player.id]: next }))}
                />
                {player.cards.length === 0 && player.held.length === 0 && (
                  <LightPool size={{ width: CARD_SIZE.width * line.scale, height: CARD_SIZE.height * line.scale }} state={state} position={[line.at.x, 0.012, line.at.z]} yaw={line.yaw} />
                )}
              </>
            )}
            {!held && out && bust && <Sticker picture={bust} {...places.bust} />}
            {!held && bonusEarned && bonus && <Sticker picture={bonus} {...places.bonus} />}
          </group>
        )
      })}

      {/* The draw pile, the pad of Deal and the action card to give lie in one group that glides: while the discard has no card (the first round) they lie centred on the table, shifted to the right by `stripShift`, and when it gets its first card they make room for it and glide to their places, with the word over the pile and its count */}
      <Glide at={{ x: shift, z: 0 }}>
        {/* The draw pile: on the viewer's turn pressing it, or the word over it, turns the next card over (Hit). Only its size is known, so it is a count, which the pile writes under itself */}
        <Pile
          frame={{ x: deck.x, z: deck.z }}
          count={view.deck.size}
          size={CARD_SIZE}
          back={faces.back}
          scale={cardScale}
          limit={14}
          action={myTurn ? { label: words.hit, onPress: onHit } : undefined}
        />

        {/* A round that ended with no clock is dealt by its dealer, from a pad beside the draw pile, in the tone of the action that goes on */}
        {dealing && <FloorButton at={plan.pad} width={plan.pad.width} depth={plan.pad.depth} tone="primary" label={words.deal} onPress={onDeal} />}

        {/* An action card drawn lies face up beside the draw pile, for everybody, picked for the one who holds it: what to do is the ticker's sentence, and the players who can get it have their cards lit */}
        {phase.kind === "target" && (
          <Zone frame={{ x: plan.card.x, z: plan.card.z }} layout={[onTable(0, 0, { y: 0.05, scale: plan.card.scale })]} size={CARD_SIZE} cards={cardsOf([phase.card], choosing ? "selected" : "base", dealtFrom(chairs)).map((card) => ({
              ...card,
              ...drag({ key: phase.card.id, local: inStrip, scale: plan.card.scale, dropOn: dropTargets.map(playerDrop), onDrop: (target) => onTarget(String(target).slice(playerDrop("").length)) }),
            }))}
          />
        )}
      </Glide>

      {/* The discard: every card of it keeps its id, so the cards of a line fly there when the next round is dealt */}
      <Zone
        frame={{ x: discard.x, z: discard.z }}
        // the discard grows to most of the box: its cards are laid closer as it grows, so that it never stands taller than a thin stack
        layout={pile(discarded.length, { face: "up", lean: "discard", scale: cardScale, step: Math.min(0.02, 0.4 / Math.max(1, discarded.length)) })}
        size={CARD_SIZE}
        cards={discardCards}
      />
      <DiscardPeek at={{ x: discard.x, z: discard.z }} open={peek.open} cards={peekCards(view.discard, catalog.names, catalog.faces)} />
    </>
  )
}

/** The table whose plates give the size of the plates of every table: six players */
const PLATES_AS_AT = 6

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  // The camera stands where the whole table is in the window and clear of what the platform draws over it (`fitCamera`): a window that is dragged to another size does not fit the camera at every step, it waits. The Camera folder of the
  // debug panel edits this object: it is made again when the window or the number of players changes
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // A plate has on the screen the size it has at a table of six: the camera of a smaller table stands nearer, and its plates are made that much smaller (`plateScale` of the kit)
  const plates = useMemo(() => plateScale(camera, cameraFor(Math.max(players, PLATES_AS_AT), viewport, seated)), [camera, players, viewport, seated])
  return (
    <Table round={props.view.round} camera={camera} plates={plates} ambience={LIGHT} surface={TABLE_SURFACE} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
