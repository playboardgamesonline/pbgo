"use client"

import type { Face, HandCard, PlayerView, PublicSeat } from "@pili-pili/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { askNumber } from "@pbgo/core/components/game/prompt"
import {
  boxShape,
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardState,
  dropLit,
  effectiveState,
  gameCloth,
  useMatPicture,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  PlayerSeat,
  type SeatTally,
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
  useSequence,
  useSettings,
  useUnplayable,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { nameOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  cardScaleOf,
  chairsOf,
  dealtFrom,
  gatheredTo,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  missionPose,
  plateSettingsOf,
  shownLayout,
  timerSpot,
  trickBox,
  trickPose,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"
import { type Choice, type ClientAction, handState, hiddenJokerValue, NO_CHOICE, playReady, type Press, pressHand, pressPlayer, pressTrick, selectable, type Step, targetsOf, validChoice } from "./turn"

/** The knobs of the Held hands folder but the size of a card, which is the table's (`cardScaleOf` of the layout) */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

export type SceneProps = {
  view: PlayerView
  /** The faces and the backs of the cards and of the Mission cards, the names and effects of the missions and the words of the board, from Sanity */
  catalog: ClientCatalog
  /** What the viewer sends. The platform puts the player in */
  onAction: (action: ClientAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the viewer can do now (`turn.ts`) */
  step: Step
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is one this board watched come (`playing` of `useMoveClock`), and it is still playing out (`busy`) */
  playing: boolean
  busy: boolean
  /** Where the table's clock ends on the page's own clock: the end of the look of Three seconds and Blind while it runs */
  deadlineAt: number | null
  held?: boolean
  onLoaded?: () => void
  /** The Mission card is held up to be read, or laid back */
  onReadMission?: (reading: boolean) => void
}

/** The zone of the trick, where a card of the hand is let go to play it, and the zone of a player, whom the cards picked go to or who is chosen */
const TRICK_DROP = "trick"
const playerDrop = (id: string) => `player:${id}`

/** The word under a player's name: their bet and the tricks they won, once they bet; and between two rounds what the round gave is the plate's own (`roundPilisOf`) */
function statusOf(player: PublicSeat, view: PlayerView, words: ClientCatalog["words"]): string | undefined {
  if (view.phase.kind === "between" || view.phase.kind === "over" || player.bet === null) return undefined
  return fill(words.betStatus, { bet: player.bet, tricks: player.tricks })
}

/** The most chilis in the row under a name: the game ends after the round in which a player reaches 6, so more are only met in that last round, written after the six ("+2") */
const PILI_ROW = 6

/** What a plate shows of a player's Pilis: one chili for each under the name, in a row (`tally` of the kit), six at the most; while Sanity has no picture of the chili, the count in words */
function piliLineOf(player: PublicSeat, pili: Texture | null, words: ClientCatalog["words"]): { tally: SeatTally } | { line: string } {
  return pili ? { tally: { texture: pili, count: player.pilis, cap: PILI_ROW } } : { line: fill(words.pilis, { count: player.pilis }) }
}

/** The Pilis the round that was just scored gave a player, for their plate, before the row of all of theirs: "+2", "0", or "-1" when the Mission gave some back */
function roundPilisOf(player: PublicSeat, view: PlayerView): { roundPoints?: number } {
  if (view.phase.kind !== "between" && view.phase.kind !== "over") return {}
  const pilis = view.sheet.at(-1)?.pilis[view.players.findIndex((other) => other.id === player.id)]
  return pilis === undefined ? {} : { roundPoints: pilis }
}

function World({ view, catalog, onAction, sending, step, timeline: told, playing, busy: moving, deadlineAt, held: onStartScreen, onReadMission }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const lettering = useLettering()
  const { nickname } = useGame()
  const faces = useFaces(catalog)
  const { words } = catalog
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

  // What the viewer has picked: cards of the hand, before the place they go to is pressed. A pick that no longer fits the view is dropped
  const [picked, setPicked] = useState<Choice>(NO_CHOICE)
  const choice = validChoice(view, picked)
  if (choice !== picked) setPicked(choice)

  // A card lying on the table (the Mission card, a card of the trick) is held up in 3D by a click, to be read, and laid back by another; a card of the hand only rises
  const [focus, setFocus] = useState<{ id: number | string; front: Texture; back: Texture } | null>(null)
  const zoom = (id: number | string, front: Texture, back: Texture = faces.back) => setFocus((now) => (now?.id === id ? null : { id, front, back }))
  const hold = (card: ZoneCard): ZoneCard => (focus !== null && focus.id === card.id ? { ...card, key: `held-${String(focus.id)}`, id: undefined, hidden: true } : card)

  /** Sends an action and puts the pick back */
  const send = (action: ClientAction) => {
    setPicked(NO_CHOICE)
    onAction(action)
  }
  /** The window of the Joker's value, then the card played with it; closed, nothing is played and the Joker stays picked */
  const playJoker = async (card: number) => {
    const value = await askNumber({ title: words.jokerTitle, description: words.jokerDescription, confirm: words.play, min: 0, max: 56 })
    if (value !== null) send({ type: "play", card, value })
  }
  /** What the viewer pressed: a pick changed, a move sent, or the Joker's window. A move waits for the answer to the last one */
  const apply = (press: Press | null) => {
    if (!press || sending) return
    setFocus(null)
    if (press.kind === "choose") setPicked(press.choice)
    else if (press.kind === "joker") void playJoker(press.card)
    else send(press.action)
  }

  // Where each card that came into the trick with the last move comes from: the left end of the hand of the player who played it (the viewer's own come out of the hand on the screen, which the card remembers)
  const originOf = (id: number): Pose | undefined => {
    const arrival = timeline?.entrances.get(id)
    if (!arrival || arrival.by === meId) return undefined
    const line = placed.get(arrival.by)
    if (!line) return undefined
    const holding = view.players.find((player) => player.id === arrival.by)?.cards ?? 0
    return { ...heldFrom(line.seat, holding + 1, chairs), delay: arrival.delay }
  }
  const cardName = (face: Pick<Face, "type">) => nameOf(face.type, words)

  // The trick in the middle, a line in the order it was played; the last trick won lies there until the next card is played, its winning card lit
  const winning = view.lastTrick && view.lastTrick.plays.some((play) => play.card.id === told.lastWinner) ? told.lastWinner : null
  const lying = view.trick.length === 0 ? (view.lastTrick?.plays ?? []) : []
  const onTrick = [...lying, ...view.trick]
  // While a card is ready to be played its place is pressed (the zone under the cards), so a card lying there takes no press of its own
  const trick = onTrick.map((play, order) => {
    const front = faces.face(play.card.type)
    const origin = originOf(play.card.id)
    return {
      pose: trickPose(order, onTrick.length, players, play.card.id, chairs),
      card: hold({ key: play.card.id, id: play.card.id, front, back: faces.back, shadow: false, ...(origin ? { from: origin } : {}), ...(play.card.id === winning ? { state: "selected" as const } : {}), ...(playReady(step, choice) && !sending ? {} : { onPress: () => zoom(play.card.id, front) }), ariaLabel: play.value === undefined ? cardName(play.card) : `${cardName(play.card)} · ${play.value}` }),
    }
  })
  // The tricks gathered with the last move: each card lies where it was until its trick sets out (`useSequence`, the kit's clock of a state that changes on a clock), then flies face down to its winner, where it is put aside
  const gathers = timeline && moving ? timeline.gathers : []
  const sequence = useSequence({
    active: gathers.length > 0,
    start: { set: 0 },
    final: { set: gathers.length },
    steps: gathers.map((gather, i) => [gather.at * 1000, { set: i + 1 }] as const),
    key: timeline?.v ?? 0,
  })
  const setOut = sequence.state?.set ?? gathers.length
  const gathered = gathers.flatMap((gather, g) => {
    const winner = g < setOut ? placed.get(gather.winner) : undefined
    return gather.plays.map((play, order) => ({
      pose: winner ? gatheredTo(winner.seat, chairs) : trickPose(order, gather.plays.length, players, play.card.id, chairs),
      card: { key: `gathered-${play.card.id}`, id: play.card.id, front: faces.face(play.card.type), back: faces.back, shadow: false } satisfies ZoneCard,
    }))
  })
  // The trick that lay in the middle when the round was dealt goes back with the rest
  const cleared = dealing && moving && !onStartScreen ? (timeline?.cleared ?? []) : []

  // The viewer's hand, in the engine's order (by number, the Joker last: Blind plays a card by its place, so the order is part of the game)
  const [hovered, setHovered] = useState<number | null>(null)
  const hand: HandCard[] = beforeDeal ? [] : (view.me?.hand ?? [])
  const raised = hand.findIndex((card) => card.id === hovered)
  const shown = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()
  const targets = sending ? [] : targetsOf(step, choice)
  // the players a card of the hand may be dragged onto: the one a pass or a gift goes to
  const dropTargets = step.kind === "pass" || step.kind === "give" ? [step.to] : []
  const area = trickBox(players, chairs)
  useDropZones([...(meId && step.kind === "play" && !sending ? [{ id: TRICK_DROP, shape: boxShape(area) }] : []), ...(sending ? [] : dropTargets.flatMap((id) => (placed.get(id) ? [{ id: playerDrop(id), shape: boxShape(placed.get(id)!.press, placed.get(id)!.seat) }] : [])))])

  /** The pick with `card` in it, as a drag that picks it up makes it */
  const withCard = (card: number): Choice => (choice.cards.includes(card) ? choice : (() => {
    const press = pressHand(step, choice, card)
    return press?.kind === "choose" ? press.choice : choice
  })())
  const handCard = (card: HandCard, screen: ScreenHandView): ZoneCard => {
    const state = shown(handState(step, choice, card.id, sending))
    const front = card.type === null ? faces.back : faces.face(card.type)
    const onHover = (over: boolean) => setHovered((current) => (over ? card.id : current === card.id ? null : current))
    const base = { key: card.id, id: card.id, front, back: faces.back, onHover, ariaLabel: card.type === null ? words.play : cardName({ type: card.type }) }
    if (!selectable(step, card.id) || sending) return { ...base, state }
    return {
      ...base,
      state,
      onPress: () => apply(pressHand(step, choice, card.id)),
      ...(card.type !== null ? { ariaLabel: fill(words.playNamed, { card: cardName({ type: card.type }) }) } : {}),
      ...drag({
        key: card.id,
        local: screen.local,
        scale,
        dropOn: step.kind === "play" ? [TRICK_DROP] : dropTargets.map(playerDrop),
        group: { hand: hand.map((each) => each.id), picked: choice.cards },
        onDragStart: () => {
          if (!choice.cards.includes(card.id)) apply(pressHand(step, choice, card.id))
        },
        onDrop: (target) => {
          const next = withCard(card.id)
          if (target === TRICK_DROP) apply(pressTrick(view, step, next))
          else apply(pressPlayer(step, next, String(target).slice(playerDrop("").length)))
        },
      }),
    }
  }

  // The trick is pressed to play the card picked: lit while a card is picked, under the pointer and while a card is dragged over it
  const [trickTouch, setTrickTouch] = useState<Touch>(NO_TOUCH)
  const trickReady = !sending && playReady(step, choice)
  const trickLit: CardState | undefined = dropLit(dragState, TRICK_DROP, trickReady ? effectiveState("interactive", trickTouch) : undefined)
  const trickArea = hotspotOf({ frame: { x: 0, z: 0, yaw: 0 }, box: area })

  // The players that can be pressed: haloed round their hand and plate, brighter under the pointer
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const chosen = step.kind === "partner" ? step.picked : null
  const playerLit = (id: string): CardState | undefined => {
    const drop = dropLit(dragState, playerDrop(id), targets.includes(id) ? effectiveState("interactive", touches[id] ?? NO_TOUCH) : undefined)
    return drop ?? (chosen === id ? "selected" : undefined)
  }

  // The look of Three seconds and Blind: the hourglass beside the Mission card, while the hands may be seen
  const look = view.look?.shown && view.look.seconds ? view.look.seconds : null
  const timer = timerSpot(chairs)
  const mission = view.mission
  // The Mission card prints pictures alone: held up, its words are written beside it (`CardNote`, drawn by the game's screen)
  const reading = mission !== null && focus?.id === `mission-${view.round}`
  useEffect(() => onReadMission?.(reading), [reading, onReadMission])

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const lit = playerLit(player.id)
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              settings={plates}
              {...piliLineOf(player, faces.pili, words)}
              status={statusOf(player, view, words)}
              {...roundPilisOf(player, view)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {/* An opponent's hand: a small fan of backs, or of faces turned to the middle while the mission shows it (Forehead, Cards face up) */}
            {!viewer &&
              (player.hand ? (
                <Zone frame={line.seat} layout={shownLayout(player.hand.length, line.seat, chairs)} size={CARD_SIZE} cards={player.hand.map((face) => ({ key: face.id, id: face.id, front: faces.face(face.type), back: faces.back, shadow: false, ...(lit ? { state: lit } : {}) }))} />
              ) : (
                <HeldHand count={beforeDeal ? 0 : player.cards} frame={line.seat} layout={(n) => heldLayout(n, line.seat, chairs)} size={CARD_SIZE} back={faces.back} {...(entering ? { enter: entering, stagger: 0.05 } : {})} shadow={heldShadowOf(chairs)} {...(lit ? { state: lit } : {})} />
              ))}
            {/* A player that can be pressed: the light round their hand and plate, and the invisible area that takes the press */}
            {lit && <PlayerGlow line={line} state={lit} />}
            {targets.includes(player.id) && (
              <Hotspot
                {...hotspotOf({ frame: line.seat, box: line.press })}
                ariaLabel={fill(step.kind === "pass" || step.kind === "give" ? words.givePlayer : words.pickPlayer, { player: nickname(player.id) })}
                onPress={() => apply(pressPlayer(step, choice, player.id))}
                onTouch={(touch) => setTouches((now) => ({ ...now, [player.id]: touch }))}
              />
            )}
          </group>
        )
      })}

      {/* The viewer's hand, held on the screen; the bet is not here: it is a moment at the top of the screen (`BetMoment`, drawn by the game's screen) */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => <Zone layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering), stagger: 0.06 } : {})} cards={hand.map((card) => handCard(card, screen))} />}
        </ScreenHand>
      )}

      {/* Where the card picked is played: the trick, wide, lit while it can take the card */}
      {trickLit && <ZoneGlow size={{ width: trickArea.width, depth: trickArea.depth }} frame={trickArea.at} state={trickLit} />}
      {trickReady && <Hotspot {...trickArea} ariaLabel={words.playHere} onPress={() => apply(pressTrick(view, step, choice))} onTouch={setTrickTouch} />}

      <Zone layout={trick.map(({ pose }) => pose)} size={CARD_SIZE} cards={trick.map(({ card }) => card)} />
      <Zone layout={gathered.map(({ pose }) => pose)} size={CARD_SIZE} cards={gathered.map(({ card }) => card)} />
      <Zone layout={cleared.map(() => dealtFrom(chairs))} size={CARD_SIZE} cards={cleared.map((play) => ({ key: `cleared-${play.card.id}`, id: play.card.id, front: faces.face(play.card.type), back: faces.back, shadow: false }))} />

      {/* The Mission card of the round, face up beyond the trick: a click holds it up to be read, and what it does is told above the hand while it is looked at */}
      {mission && (
        <Zone
          layout={[missionPose(chairs)]}
          size={CARD_SIZE}
          {...(entering ? { enter: entering } : {})}
          cards={[
            hold({
              key: `mission-${mission.key}-${view.round}`,
              id: `mission-${view.round}`,
              front: faces.mission(mission.key),
              back: faces.missionBack,
              shadow: false,
              hint: { title: catalog.missions[mission.key].name, text: catalog.missions[mission.key].effect },
              ariaLabel: catalog.missions[mission.key].name,
              onPress: () => zoom(`mission-${view.round}`, faces.mission(mission.key), faces.missionBack),
            }),
          ]}
        />
      )}
      {look !== null && <Timer endsAt={deadlineAt} seconds={look} at={{ x: timer.x, z: timer.z }} size={timer.size} shadow={false} />}

      <CardFocus card={focus} size={CARD_SIZE} onClose={() => setFocus(null)} veil={reading ? 0.9 : undefined} />
    </>
  )
}

/** The clean light round a player who can be pressed: their hand and their plate */
function PlayerGlow({ line, state }: { line: Line; state: CardState }) {
  const area = hotspotOf({ frame: line.seat, box: line.press })
  return <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={state} />
}

/** The value a hidden card is played with, for the tests: should it be the Joker */
export { hiddenJokerValue }

/** The colour of the table: the charcoal of the box, lighter than the box itself, since the cards of the game have black backs and black edges, which a table as dark as the box swallows */
const PILI_TABLE = "#3a3d3e"

/** Nine of the signs printed on the back of the cards, as crops of its picture (x, y, width and height, in pixels of 150 × 233): the sun, the bird, the eye, the drop… the signs that cover the box */
const SIGNS = [
  [45, 53, 26, 24],
  [78, 155, 28, 30],
  [12, 118, 24, 25],
  [111, 121, 27, 30],
  [11, 160, 28, 30],
  [82, 17, 20, 28],
  [46, 192, 26, 28],
  [12, 15, 30, 24],
  [77, 58, 28, 18],
] as const

/** The signs of the box strewn tone on tone in even rows, each a layer of its own on its place of a square of three by three */
const signsOf = (picture: HTMLImageElement) =>
  SIGNS.map(([x, y, width, height], i) => ({
    kind: "motif" as const,
    picture,
    line: "#5a5e5f",
    ink: "light" as const,
    levels: [15, 80] as const,
    crop: [x / 150, y / 233, width / 150, height / 233] as const,
    across: 2,
    rows: 2,
    drop: 0,
    offset: [(i % 3) / 3, Math.floor(i / 3) / 3] as const,
    scale: 0.17,
    opacity: 0.22,
    scatter: { jitter: 0.03, sizes: [0.85, 1] as const, spin: 0.12, seed: 5 + i },
  }))

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const back = useMatPicture(props.catalog.backUrl)
  const surface = useMemo(() => gameCloth(PILI_TABLE, back && signsOf(back)), [back])
  return (
    <Table round={props.view.round} camera={camera} photo={PHOTO} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
