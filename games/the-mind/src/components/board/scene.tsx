"use client"

import { type PlayerView, type Shown, valueOf } from "@the-mind/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { useSkin } from "@pbgo/core/components/skin-provider"
import { useMotion } from "@pbgo/core/lib/use-motion"
import {
  boxShape,
  Burst,
  CARD_BODY,
  CARD_MOTION,
  CardLook,
  type CardState,
  chairsOf,
  dropLit,
  effectiveState,
  gameCloth,
  HAND_ACTION_SETTINGS,
  HandAction,
  HELD_FAN_SETTINGS,
  HELD_HAND_FIELDS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  PlayerSeat,
  PointsPop,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  Shake,
  screenHandLayout,
  type ScreenHandView,
  Stamp,
  Table,
  TABLE_ICONS,
  TABLE_VIGNETTE,
  type TableBox,
  type Touch,
  useDragState,
  useDropZones,
  useHandDrag,
  TableText,
  useLettering,
  useSettings,
  useUnplayable,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { asidePoses, dealPose, HAND_SETTINGS, handSettings, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, levelPose, lifePoses, type Line, lines, readyPlace, MIDDLE, pileBox, pilePose, plateSettingsOf, shownPose, starPoses, starsBox, TOKENS } from "./layout"
import { LevelMoment, type LevelStep } from "./level-moment"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, raisedHand, useFaces } from "./textures"

export type BoardAction = { type: "ready" } | { type: "play"; card: number } | { type: "stop" } | { type: "star"; agree: boolean }

export type SceneProps = {
  view: PlayerView
  catalog: ClientCatalog
  onAction: (action: BoardAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`useMoveClock`) */
  playing: boolean
  /** The last move is still playing out */
  busy: boolean
  /** What is held up in front of everybody between two levels */
  moment: LevelStep | null
  held?: boolean
  onLoaded?: () => void
}

/** The dark red of what is lost, the same in every game */
const LOSS = "#c8323c"

/** A raised hand is what the table looks for during a vote: larger than the crown whose place it takes */
const RAISED = 1.7

/** The buttons beside the hand are what the game is played with: large, side by side, and always at the same place, whatever the hand holds */
const BUTTONS = { ...HAND_ACTION_SETTINGS, depth: 0.42, gap: 0.17, apart: 0.24, margin: 0.06 }
/** The small button that refuses a star, centred over the star's own */
const REFUSE = { settings: { ...BUTTONS, depth: 0.24 }, tone: "neutral" as const, beside: 2.05, index: 1.95 }
const buttons = (view: ScreenHandView) => ({ view, count: 1, card: CARD_SIZE, hand: handSettings(1, view), settings: BUTTONS, tone: "primary" as const, pale: true, icon: TABLE_ICONS.pass })

/** Two presses closer than this are one, in milliseconds */
const TWICE = 350

/** Says whether enough time went by since it last said yes */
function useSpaced(ms: number): () => boolean {
  const last = useRef(-Infinity)
  return useCallback(() => {
    const now = performance.now()
    if (now - last.current < ms) return false
    last.current = now
    return true
  }, [ms])
}

const PILE = "pile"
const FLAT = { x: 0, z: 0, yaw: 0 }

/** READY over the name of a player who is, in their colour, laid on the table and turned as their name and their cards are */
function Ready({ line, chairs, color }: { line: Line; chairs: number; color: string }) {
  const lettering = useLettering()
  const { x, z, turn, height } = readyPlace(line, chairs)
  return (
    <group position={[line.seat.x, 0, line.seat.z]} rotation-y={line.seat.yaw}>
      <group position={[x, 0.03, z]} rotation-y={turn}>
        <Stamp entering>
          <TableText text="READY" style={{ color, weight: lettering.weight, shadow: "rgba(0,0,0,0.6)|12|4" }} height={height} position={[0, 0, 0]} font={lettering.display} capsCentred />
        </Stamp>
      </group>
    </group>
  )
}

/** How long a card that was shown takes to go back to its hand, in milliseconds */
const BACK = 700

/**
 * The lowest cards that a star has everybody show (the owner, 2026-12-30): each comes out of the hand of its player and is held up over it, for all to read, until the table is ready; then it goes back to the hand, to be played in its turn. `cards` are drawn by the board:
 * what they look like and where they come from.
 */
function useShownCards(shown: readonly Shown[], still: boolean): { cards: readonly Shown[]; out: boolean } {
  const [kept, setKept] = useState(shown)
  if (shown.length > 0 && shown !== kept) setKept(shown)
  const going = shown.length === 0 && kept.length > 0
  useEffect(() => {
    if (!going) return
    const timer = setTimeout(() => setKept([]), still ? 0 : BACK)
    return () => clearTimeout(timer)
  }, [going, still])
  return { cards: shown.length > 0 ? shown : kept, out: shown.length > 0 }
}

/** Cards that say how many of something the table has: lives, stars */
const Tokens = ({ poses, name, front, back }: { poses: Pose[]; name: string; front: Texture; back: Texture }) => <Zone layout={poses} size={CARD_SIZE} cards={poses.map((_, i): ZoneCard => ({ key: `${name}-${i}`, front, back }))} />

function World({ view, catalog, onAction, sending, timeline, playing, busy, moment, held }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const reduced = useMotion() === "reduced"
  const { words } = catalog
  const faces = useFaces(catalog)
  const { back } = faces
  const { playerColors } = useSkin()
  const { nickname } = useGame<PlayerView>()
  const { accent } = useSiteSettings().theme
  const lettering = useLettering()

  const meId = view.me?.id ?? null
  const ids = view.players.map(({ id }) => id)
  const placed = lines(ids, meId)
  const chairs = chairsOf(ids.length, meId !== null)
  const plates = plateSettingsOf(chairs)
  const colorOf = (id: string) => playerColors[ids.indexOf(id) % playerColors.length]!
  const free = !!meId && !sending && !held
  const mine = view.players.find(({ id }) => id === meId)
  // The cards of a level are dealt once its card lies in its place (the owner, 2026-12-30)
  const undealt = held || moment === "land"
  const hand = undealt ? [] : (view.me?.hand ?? [])
  const playable = free && view.phase === "playing" && hand.length > 0
  const lowest = hand[0]

  // One card can ever be played, the lowest: one press on it or on the pile plays it at once, so that nothing comes between the moment and the card (the owner, 2026-12-30). It can be dragged too
  const [picked, setPicked] = useState<number | null>(null)
  if (picked !== null && (!playable || picked !== lowest)) setPicked(null)
  const spaced = useSpaced(TWICE)
  const play = () => {
    setPicked(null)
    // A press counted twice would play the next card, and cost a life
    if (!spaced()) return
    onAction({ type: "play", card: lowest! })
  }

  const [hovered, setHovered] = useState<number | null>(null)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  useDropZones(playable ? [{ id: PILE, shape: boxShape(pileBox()) }] : [])
  const handCard = (card: number, screen: ScreenHandView): ZoneCard => {
    const goes = card === lowest
    const state: CardState = !playable ? (star.out && star.cards.some((each) => each.card === card) ? "selected" : "base") : picked === card ? "selected" : shown(goes ? "interactive" : "disabled")
    const onHover = (over: boolean) => setHovered((current) => (over ? card : current === card ? null : current))
    const base = { key: card, id: card, front: faces.number(card), back, state, onHover }
    if (!playable || !goes) return base
    return {
      ...base,
      onPress: play,
      ariaLabel: fill(words.play, { value: valueOf(card) }),
      ...drag({ key: card, local: screen.local, scale: MIDDLE.pile.scale, dropOn: [PILE], onDragStart: () => setPicked(card), onDrop: play }),
    }
  }

  /** A card on the table, face up; one that came with the last move flies from the hand of its player */
  const tableCard = (card: number): ZoneCard => {
    const move = playing ? timeline.laid.get(card) : undefined
    const line = move && move.by !== meId ? placed.get(move.by) : undefined
    const count = view.players.find(({ id }) => id === move?.by)?.cardCount ?? 0
    return { key: card, id: card, front: faces.number(card), back, ...(line ? { from: { ...heldFrom(line.seat, count + 1, chairs), delay: move!.delay } } : {}) }
  }
  const pile = [view.pile.under, view.pile.top].filter((card) => card !== null)

  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const area = (name: string, box: TableBox, label: string, onPress: () => void, lit = true) => {
    const spot = hotspotOf({ frame: FLAT, box })
    const touch = touches[name] ?? NO_TOUCH
    const state = lit || touch.hovered || touch.focused ? effectiveState("interactive", touch) : undefined
    const glow = name === PILE ? dropLit(dragState, PILE, state) : state
    return (
      <>
        {glow && <ZoneGlow size={{ width: spot.width, depth: spot.depth }} frame={spot.at} state={glow} />}
        <Hotspot {...spot} ariaLabel={label} onPress={onPress} onTouch={(now) => setTouches((all) => ({ ...all, [name]: now }))} />
      </>
    )
  }

  // The viewer's own card stays in their hand, raised
  const star = useShownCards(view.shown, reduced)
  const others = held ? [] : star.cards.filter(({ playerId }) => playerId !== meId)
  const showing = (id: string) => others.some(({ playerId }) => playerId === id)

  const deal = dealPose()
  // A card that goes back to a hand once the star has shown it is not dealt: nothing is while the cards are played
  const entering = held || view.phase === "counting" || view.phase === "playing" ? undefined : deal
  // A vote for a star goes on as soon as one hand is up
  const voting = view.phase === "playing" && view.players.some(({ star }) => star)
  const vote = (agree: boolean) => onAction({ type: "star", agree })
  // What the last move cost or gave is seen once its cards have landed: the count changes, with a burst of light where it does
  const later = playing && busy
  // and the card a level gives is held up first
  const giving = view.phase === "cleared" && playing && (busy || moment === "gain" || moment === "keep" || moment === null)
  const landed = (change: number) => (playing && !busy && change !== 0 && !(change > 0 && giving) ? timeline.v : 0)
  const shownOf = (count: number, change: number) => count - (later || (giving && change > 0) ? change : 0)
  // The card of the next level lies in its place before the level begins, and a card still on its way leaves the last one there
  const cleared = view.phase === "cleared"
  const levelShown = cleared ? (moment === "laid" ? Math.min(view.levels, view.level + 1) : view.level) : moment === "land" ? view.level - 1 : view.level
  const gain = timeline.lives > 0 ? { front: faces.life, to: lifePoses(view.lives).at(-1)! } : timeline.stars > 0 ? { front: faces.star, to: starPoses(view.stars).at(-1)! } : null

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        return (
          <group key={player.id} name={nickname(player.id)}>
            <PlayerSeat id={player.id} frame={line.seat} above={line.hand} plate={line.plate} settings={{ ...plates, crownSize: plates.crownSize * RAISED }} active={(voting && player.star) || (later && timeline.voters.includes(player.id))} turnMarker={raisedHand(colorOf(player.id))} font={lettering.display} nameStyle={{ weight: lettering.weight }} lineStyle={{ weight: lettering.weight }} />
            {player.ready && (view.phase === "focus" || view.phase === "counting") && !held && <Ready line={line} chairs={chairs} color={colorOf(player.id)} />}
            {player.id !== meId && <HeldHand count={undealt ? 0 : player.cardCount - (showing(player.id) ? 1 : 0)} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={back} {...(entering ? { enter: entering, stagger: 0.07 } : {})} shadow={heldShadowOf(chairs)} />}
          </group>
        )
      })}

      <Zone
        layout={others.map(({ playerId }) => (star.out ? shownPose(placed.get(playerId)!) : heldFrom(placed.get(playerId)!.seat, 1, chairs)))}
        size={CARD_SIZE}
        cards={others.map(({ playerId, card }): ZoneCard => {
          const from = heldFrom(placed.get(playerId)!.seat, 1, chairs)
          const delay = (playing && timeline.laid.get(card)?.delay) || undefined
          return { key: card, id: card, front: faces.number(card), back, from: delay ? { ...from, delay } : from }
        })}
      />

      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, handSettings(hand.length, screen), hovered === null ? -1 : hand.indexOf(hovered))} size={CARD_SIZE} cards={hand.map((card) => handCard(card, screen))} enter={screen.local(deal)} stagger={0.09} />
              {/* The first button never moves: it says that one is ready, then plays the lowest card. The star, at its right, is a vote (raise your hand, lower it); the small one over it refuses a star that somebody asks for */}
              {free && view.phase === "focus" && moment === null && !(later && timeline.voters.length > 0) && !mine?.ready && <HandAction {...buttons(screen)} tone="neutral" word="READY" label={words.ready} onPress={() => onAction({ type: "ready" })} />}
              {playable && <HandAction {...buttons(screen)} tone="neutral" word="PLAY" label={fill(words.play, { value: valueOf(lowest!) })} onPress={play} />}
              {playable && view.stars > 0 && <HandAction {...buttons(screen)} tone="neutral" beside={1} lit={voting} picture={faces.shuriken} label={mine?.star ? words.starBack : voting ? words.starAgree : words.star} onPress={() => vote(!mine?.star)} />}
              {playable && voting && !mine?.star && !mine?.against && <HandAction {...buttons(screen)} {...REFUSE} label={words.starNo} onPress={() => vote(false)} />}
            </>
          )}
        </ScreenHand>
      )}

      {/* The level, the lives and the stars, as the cards of the box say them */}
      <Zone layout={[levelPose()]} size={CARD_SIZE} cards={[{ key: "level", front: faces.level(levelShown), back }]} />
      <Shake play={landed(Math.min(0, timeline.lives))}>
        <Tokens poses={lifePoses(shownOf(view.lives, timeline.lives))} name="life" front={faces.life} back={back} />
      </Shake>
      <Tokens poses={starPoses(shownOf(view.stars, timeline.stars))} name="star" front={faces.star} back={back} />
      {(["lives", "stars"] as const).map((of) => {
        const change = timeline[of]
        return (
          <group key={of}>
            <Burst play={landed(change)} at={TOKENS[of]} size={0.8} color={change < 0 ? LOSS : accent} {...(change < 0 ? { rays: 0 } : {})} />
            <PointsPop play={landed(change)} text={change < 0 ? "−1" : "+1"} at={TOKENS[of]} height={0.7} />
          </group>
        )
      })}

      {/* The pile: its top card and the one it covers, so that a card lands on another; and the cards out of the level without having been played */}
      <Zone layout={pile.map((card) => pilePose(card, card !== view.pile.top))} size={CARD_SIZE} cards={pile.map(tableCard)} />
      <Zone layout={asidePoses(view.aside.length)} size={CARD_SIZE} cards={view.aside.map(tableCard)} />

      {playable && area(PILE, pileBox(), fill(words.play, { value: valueOf(lowest!) }), play)}
      {playable && view.stars > 0 && area("stars", starsBox(), mine?.star ? words.starBack : voting ? words.starAgree : words.star, () => vote(!mine?.star), voting && !mine?.star)}


      <LevelMoment
        step={moment}
        size={CARD_SIZE}
        level={{ front: faces.level(Math.min(view.levels, cleared ? view.level + 1 : view.level)), back, to: levelPose() }}
        gain={gain && { ...gain, back, from: levelPose() }}
      />
    </>
  )
}

/** Its night sky seen from nearer than the kit's: large clouds, so that few are seen at once, paler, with fainter stars (the owner, 2026-12-30) */
const SKY = { strength: 0.17, color: "#4f86ff", accent: "#9a5cf0", size: 34, stars: 0.4 }

/** The light of the table: a soft glow that drifts slowly, a few stars and bubbles; it decorates, and never takes the eye (the owner, 2026-12-30) */
const LIGHT = lightOf({ place: "trance", sky: SKY })

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const { theme } = useSiteSettings()
  const surface = useMemo(() => gameCloth(theme.surface), [theme.surface])
  return (
    <Table round={props.view.level} camera={camera} surface={surface} vignette={TABLE_VIGNETTE} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
