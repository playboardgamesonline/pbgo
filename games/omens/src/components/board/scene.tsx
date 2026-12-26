"use client"

import { type CardKey, type PlayerView, valueOf } from "@omens/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { useWords } from "@pbgo/core/components/skin-provider"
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
  FloorButton,
  gameCloth,
  HAND_ACTION_SETTINGS,
  HandAction,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  padBox,
  Picture,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type Spot,
  Table,
  TABLE_VIGNETTE,
  type TableBox,
  TableText,
  type Touch,
  useDragState,
  useDropZones,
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
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import { symbolOf } from "../../lib/teams"
import { cardWords, fill, type Words, wordsFor } from "../../lib/words"
import back from "./art/back.jpg"
import { cameraFor } from "./camera"
import { dealtFrom, discardBox, discardPoses, frontInWorld, frontPose, HAND_SETTINGS, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, LAYOUT_SETTINGS, lines, MIDDLE, plateSettingsOf, TEAM } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Shown, type Timeline } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"
import { type Choice, type ClientAction, type Goal, layCard, NO_CHOICE, type Step } from "./turn"

export type SceneProps = {
  view: PlayerView
  /** What lies on the table now: the view, or the bout that has just ended while it is read (`shownOf`) */
  shown: Shown
  onAction: (action: ClientAction) => void
  /** Nothing can be pressed: a move is on its way to the server, or the last one is still playing out */
  busy: boolean
  choice: Choice
  step: Step
  onChoice: (choice: Choice) => void
  /** Where the cards of the last move come from (`timelineOf`), while it plays out */
  origins: Timeline["origins"]
  /** The cards of the hands come in from the middle: the opening deal and every deal after it */
  deal: boolean
  /** A card shown to the viewer alone, in the middle of their screen until it is pressed or has been read */
  reveal: CardKey | null
  onRevealed: () => void
  held?: boolean
  onLoaded?: () => void
}

/** The world's own frame: the middle of the table lies in it */
const WORLD = { x: 0, z: 0, yaw: 0 }
/** The room round the cards of a zone that is lit, in world units */
const PAD = 0.14
/** How wide the two buttons beside the hand are: wide enough for "Plus faible que 15" */
const CHOICE_BUTTON = { ...HAND_ACTION_SETTINGS, width: HAND_ACTION_SETTINGS.width * 1.7 }

const goalId = (goal: Goal) => (goal.kind === "discard" ? "discard" : `${goal.kind}:${goal.id}`)

function World({ view, shown, onAction, busy, step, onChoice, origins, deal, reveal, onRevealed, held: onStartScreen }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 3 })
  const { theme } = useSiteSettings()
  const words: Words = wordsFor(useWords().locale)
  const { nickname } = useGame<PlayerView>()
  const lettering = useLettering()
  const faces = useFaces()

  const meId = view.me?.id ?? null
  const count = view.players.length
  const chairs = chairsOf(count, meId !== null)
  const placed = lines(
    view.players.map(({ id }) => id),
    meId,
  )
  const plates = plateSettingsOf(chairs)
  const dealt = useMemo(() => dealtFrom(), [])
  const entering = deal && !onStartScreen ? dealt : undefined

  const [hovered, setHovered] = useState<CardKey | null>(null)
  const [focus, setFocus] = useState<CardKey | null>(null)
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const unplayable = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()

  // A card of the table that is pressed is held up to be read, and laid back by another press or when it leaves
  const lying = new Set([...shown.fronts.values(), ...shown.discard])
  if (focus && !lying.has(focus)) setFocus(null)
  const inFocus = reveal ?? focus

  /** Where a card that came in with the last move sets out from: the hand of the player who played it. The viewer's own comes out of their hand, which the card remembers */
  const originOf = (card: CardKey): Pose | undefined => {
    const by = origins.get(card)
    const line = by && by !== meId ? placed.get(by) : undefined
    return line && heldFrom(line.seat, (shown.counts.get(by!) ?? 0) + 1, chairs)
  }
  const cardOf = (card: CardKey, extra: Partial<ZoneCard> = {}, toFrame: (pose: Pose) => Pose = (pose) => pose): ZoneCard => {
    const from = originOf(card)
    return {
      key: card,
      id: card,
      front: faces.face(card),
      back: faces.back,
      ...(from ? { from: toFrame(from) } : {}),
      ...extra,
      // the card held up leaves its slot, which stays empty under another key, so that it flies there and back
      ...(focus === card && !reveal ? { key: `held-${card}`, id: undefined, hidden: true } : {}),
    }
  }

  // The hand: a card is picked, then laid on one of its goals, by a press there or by dragging it
  const cardStep = !busy && step.kind === "card" ? step : null
  const lay = (card: CardKey, goal: Goal) => {
    const action = layCard(view, card, goal)
    if (action) onAction(action)
  }
  const handState = (card: CardKey): CardState => {
    if (!cardStep) return "base"
    if (cardStep.card === card) return "selected"
    return cardStep.playable.includes(card) ? "interactive" : "disabled"
  }
  const goals = cardStep?.goals ?? []
  const handCards = (toFrame: (pose: Pose) => Pose): ZoneCard[] =>
    (onStartScreen ? [] : shown.hand).map((card) => {
      const { name, text } = cardWords(card, words)
      const state = unplayable(handState(card))
      const onHover = (over: boolean) => setHovered((current) => (over ? card : current === card ? null : current))
      const base = { ...cardOf(card, {}, toFrame), hint: { title: `${valueOf(card)} · ${name}`, text }, onHover }
      if (state === "base") return base
      return {
        ...base,
        state,
        ariaLabel: `${valueOf(card)} · ${name}`,
        onPress: () => cardStep?.playable.includes(card) && onChoice(cardStep.card === card ? NO_CHOICE : { card, player: null }),
        ...drag({
          key: card,
          local: toFrame,
          scale: 0.6,
          dropOn: cardStep?.card === card ? goals.map(goalId) : cardStep?.playable.includes(card) ? view.players.map(({ id }) => `front:${id}`) : [],
          onDragStart: () => {
            setFocus(null)
            if (cardStep?.playable.includes(card) && cardStep.card !== card) onChoice({ card, player: null })
          },
          onDrop: (target) => {
            const goal = goals.find((one) => goalId(one) === target)
            if (goal) lay(card, goal)
          },
        }),
      }
    })

  /** What can be pressed on the table now, each with its place: the goals of the card picked, the cards that can be taken, the players that can be chosen */
  const boxes = {
    front: (id: string) => ({ frame: placed.get(id)!.seat as Spot, box: padBox(placed.get(id)!.front, [PAD, PAD, PAD, PAD]) }),
    player: (id: string) => ({ frame: placed.get(id)!.seat as Spot, box: padBox(placed.get(id)!.cards, [PAD, PAD, PAD, PAD]) }),
    discard: () => ({ frame: WORLD as Spot, box: padBox(discardBox(), [PAD, PAD, PAD, PAD]) }),
  }
  type Pad = { id: string; frame: Spot; box: TableBox; label: string; selected?: boolean; onPress: () => void }
  const pads: Pad[] = goals.map((goal) => {
    const card = cardStep!.card!
    if (goal.kind === "discard") return { id: "discard", ...boxes.discard(), label: words.discardHere, onPress: () => lay(card, goal) }
    const label = goal.kind === "player" ? fill(words.choose, { name: nickname(goal.id) }) : goal.id === meId ? words.play : fill(words.playBefore, { name: nickname(goal.id) })
    return { id: goalId(goal), ...boxes[goal.kind](goal.id), label, onPress: () => lay(card, goal) }
  })
  if (!busy && step.kind === "take") for (const id of step.players) pads.push({ id: `take:${id}`, ...boxes.front(id), label: fill(words.takeCard, { name: nickname(id) }), onPress: () => onAction({ type: "take", target: id }) })
  if (!busy && step.kind === "player")
    for (const id of step.players)
      pads.push({
        id: `pick:${id}`,
        ...boxes.player(id),
        label: fill(words.choose, { name: nickname(id) }),
        selected: step.picked === id,
        onPress: () => (step.ways ? onChoice({ card: null, player: step.picked === id ? null : id }) : onAction({ type: "absolute", target: id })),
      })
  useDropZones(cardStep ? goals.map((goal) => ({ id: goalId(goal), shape: goal.kind === "discard" ? boxShape(boxes.discard().box) : boxShape(boxes[goal.kind](goal.id).box, boxes[goal.kind](goal.id).frame) })) : [])
  const litOf = (id: string) => {
    const pad = pads.find((one) => one.id === id)
    return pad ? (dropLit(dragState, id, pad.selected ? "selected" : effectiveState("interactive", touches[id] ?? NO_TOUCH)) ?? "interactive") : undefined
  }

  const raised = hovered ? shown.hand.indexOf(hovered) : -1
  const lifted = cardStep?.card ? [shown.hand.indexOf(cardStep.card)] : []
  // what each side of the two buttons beside the hand sends: the side of the Law, or the way of the Secret once a player is picked
  const picked = !busy && step.kind === "player" && step.ways ? step.picked : null
  const buttons: { label: string; action: ClientAction }[] =
    !busy && step.kind === "law"
      ? [
          { label: words.lower, action: { type: "law", side: "lower" } },
          { label: words.higher, action: { type: "law", side: "higher" } },
        ]
      : picked
        ? [
            { label: words.show, action: { type: "secret", target: picked, way: "show" } },
            { label: words.ask, action: { type: "secret", target: picked, way: "ask" } },
          ]
        : []

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const front = shown.fronts.get(player.id)
        const fate = shown.fates.get(player.id)
        const status = fate ? (fate.wins ? words.winsBout : fill(words.discarded, { cards: fate.by.map((card) => cardWords(card, words).name).join(", ") })) : undefined
        const wins = view.standings.find(({ playerId }) => playerId === player.id)?.score ?? 0
        const taking = litOf(`take:${player.id}`)
        // while the end of a bout is read, the card that wins it is lit and the others that go are dark
        const state: CardState | undefined = fate ? (fate.wins ? "selected" : "disabled") : taking
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.cards}
              plate={line.plate}
              settings={plates}
              {...(status ? { status } : {})}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
              trailing={<Picture texture={faces.team(symbolOf(player.team, count), wins > 0)} width={TEAM.size} at={{ x: TEAM.gap + TEAM.size / 2 }} />}
            />
            <Zone frame={line.seat} layout={[frontPose(line, chairs)]} size={CARD_SIZE} cards={front ? [cardOf(front, state ? { state } : { onPress: () => setFocus((now) => (now === front ? null : front)) })] : []} />
            {!viewer && (
              <HeldHand
                count={onStartScreen ? 0 : (shown.counts.get(player.id) ?? 0)}
                frame={line.seat}
                layout={(n) => heldLayout(n, line.seat, chairs)}
                size={CARD_SIZE}
                back={faces.back}
                enter={entering ?? frontInWorld(line, chairs)}
                shadow={heldShadowOf(chairs)}
              />
            )}
          </group>
        )
      })}

      {meId && (
        <ScreenHand settings={HAND_SETTINGS} picks>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(shown.hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised, lifted)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering) } : {})} cards={handCards(screen.local)} />
              {buttons.map(({ label, action }, i) => (
                <HandAction key={label} view={screen} count={shown.hand.length} card={CARD_SIZE} hand={HAND_SETTINGS} settings={CHOICE_BUTTON} index={i} tone={i ? "primary" : "neutral"} label={label} onPress={() => onAction(action)} />
              ))}
            </>
          )}
        </ScreenHand>
      )}

      {/* The cards discarded this round, which everybody reads: one pressed is held up */}
      <Zone layout={discardPoses(shown.discard.length)} size={CARD_SIZE} cards={shown.discard.map((card) => cardOf(card, { onPress: () => setFocus((now) => (now === card ? null : card)) }))} />

      {/* The side the Law asks for, while it is in play */}
      {view.law && <TableText text={view.law === "lower" ? words.lower : words.higher} style={{ color: theme.accent, weight: lettering.weight }} height={MIDDLE.law.height} position={[0, 0.02, MIDDLE.law.z]} font={lettering.display} />}

      {pads.map(({ id, frame, box, label, onPress }) => {
        const area = hotspotOf({ frame, box })
        return (
          <group key={id}>
            <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={litOf(id)!} />
            <Hotspot {...area} ariaLabel={label} onPress={onPress} onTouch={(touch) => setTouches((now) => ({ ...now, [id]: touch }))} />
          </group>
        )
      })}

      {!busy && step.kind === "deal" && <FloorButton at={{ x: 0, z: MIDDLE.button.z }} width={MIDDLE.button.width} depth={MIDDLE.button.depth} tone="primary" label={words.deal} labelHeight={0.32} onPress={() => onAction({ type: "deal" })} />}

      <CardFocus card={inFocus ? { id: reveal ? `shown-${reveal}` : inFocus, front: faces.face(inFocus), back: faces.back } : null} size={CARD_SIZE} onClose={() => (reveal ? onRevealed() : setFocus(null))} />
    </>
  )
}

/** The world of the game is the night sky of its cards: the moon through the leaves of a garden, large and out of focus, and a few golden fireflies */
const LIGHT = lightOf({ place: "garden", strength: 0.28, shade: 0.42, size: 40, blur: 2, x: 3, z: 3, rays: 0.35, count: 14, moteSize: 1.2 })

/** The colour of the motif: the table's own purple, lighter */
const MOTIF = "#6a629f"

/** What the back of the cards has in its sky, as crops of its picture (x, y, width and height, in pixels of 500 × 861): its sun, a moon on either side, its star */
const SKY = [
  [213, 77, 74, 74],
  [146, 106, 52, 60],
  [302, 106, 52, 60],
  [101, 151, 30, 30],
] as const

/** The sky of the back strewn tone on tone, a sign to each place of a square of two by two, the star smaller than the others */
const skyOf = (picture: HTMLImageElement, line: string) =>
  SKY.map(([x, y, width, height], i) => ({
    kind: "motif" as const,
    picture,
    line,
    ink: "light" as const,
    levels: [90, 150] as const,
    crop: [x / 500, y / 861, width / 500, height / 861] as const,
    across: 3,
    rows: 4,
    drop: 0.5,
    offset: [(i % 2) / 2, Math.floor(i / 2) / 2] as const,
    scale: i === 3 ? 0.11 : 0.19,
    opacity: 0.3,
  }))

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  const picture = useMatPicture(back.src)
  const surface = useMemo(() => gameCloth(theme.surface, picture && skyOf(picture, MOTIF)), [theme.surface, picture])
  const sweep = useMemo(() => dealtFrom(), [])
  // What is picked is let go by a press on the empty table, as by a second press on it
  const letGo = !props.busy && (props.choice.card || props.choice.player) ? () => props.onChoice(NO_CHOICE) : undefined
  return (
    <Table round={props.view.round} sweepTo={sweep} camera={camera} ambience={LIGHT} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
