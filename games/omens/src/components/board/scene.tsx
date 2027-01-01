"use client"

import { type CardKey, type PlayerView, valueOf } from "@omens/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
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
  OpeningPack,
  HandAction,
  handActionPlace,
  HeldHand,
  Hotspot,
  hotspotOf,
  inFrame,
  NO_TOUCH,
  padBox,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenView,
  type Spot,
  Table,
  TABLE_VIGNETTE,
  tableMotif,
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
import type { ClientCatalog } from "../../lib/catalog"
import { symbolOf } from "../../lib/teams"
import { cardWords, fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { buttonZ, cardScaleOf, dealtFrom, discardBox, discardPoses, frontInWorld, frontPose, teamPose, HAND_SETTINGS, handSettingsFor, heldFrom, heldLayout, heldShadowOf, LAYOUT_FIELDS, joinPose, LAYOUT_SETTINGS, lawZ, lines, MIDDLE, playMiddle, personBox, plateSettingsOf, RINGS } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Reveal, type Shown, type Timeline, type Travel } from "./pacing"
import { CARD_SIZE, useFaces } from "./textures"
import { type Choice, type ClientAction, type Goal, layCard, NO_CHOICE, type Step } from "./turn"

/** The hand of a player who can be chosen shines strongly (the owner, 2026-12-31), to be seen on the dark table, since no zone is drawn under it. Only the hands: a stronger light of the theme would make the crisp line of a zone fat and blurred */
const HELD_LIGHT = { interactiveBloom: 0.75, hoverBloom: 1, pressedBloom: 1, selectedBloom: 1, bloomOpacity: 1.4, bloomSpread: 0.16 }

export type SceneProps = {
  /** The pictures of the game, from its Sanity project */
  catalog: ClientCatalog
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
  /** A card that another player shows or gives the viewer, in the middle of their screen until it is pressed or has been read */
  reveal: Reveal | null
  /** The same, until the card is back in a hand: one that was only shown goes back to its player (`Travel`) */
  last: Reveal | null
  /** The cards that go from one hand to another now, and where the cards that join a hand come from (`timelineOf`) */
  travels: readonly Travel[]
  arrivals: Timeline["arrivals"]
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

/** Where the buttons beside the hand start, as a share of the window: right of the card the viewer has just played, which they are about */
const CHOICE_LEFT = 0.56

const goalId = (goal: Goal) => (goal.kind === "discard" ? "discard" : `${goal.kind}:${goal.id}`)

function World({ hand: handSettings, catalog, view, shown, onAction, busy, step, onChoice, origins, deal, reveal, last, travels, arrivals, onRevealed, held: onStartScreen }: SceneProps & { hand: typeof HAND_SETTINGS }) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 3 })
  const { theme } = useSiteSettings()
  const { words } = catalog
  const { nickname } = useGame<PlayerView>()
  const lettering = useLettering()
  const faces = useFaces(catalog)

  const meId = view.me?.id ?? null
  const count = view.players.length
  const chairs = chairsOf(count, meId !== null)
  const placed = lines(
    view.players.map(({ id }) => id),
    meId,
  )
  const plates = plateSettingsOf(chairs)
  const dealt = dealtFrom(chairs)
  const entering = deal && !onStartScreen ? dealt : undefined

  const [hovered, setHovered] = useState<CardKey | null>(null)
  const [focus, setFocus] = useState<CardKey | null>(null)
  // The player whose team card is held up to be read, as the other cards of the table
  const [aid, setAid] = useState<string | null>(null)
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const unplayable = useUnplayable()
  const drag = useHandDrag()
  const dragState = useDragState()

  // A card of the table that is pressed is held up to be read, and laid back by another press or when it leaves
  const lying = new Set(shown.fronts.values())
  if (focus && !lying.has(focus)) setFocus(null)
  const inFocus = reveal?.card ?? focus
  const teamUp = inFocus ? undefined : view.players.find(({ id }) => id === aid)
  const teamSides = (team: number) => {
    const symbol = symbolOf(team, count)
    return { front: faces.team(symbol, false), back: faces.team(symbol, true) }
  }

  // The cards on their way from one hand to another: they are in neither hand meanwhile. The one shown to the viewer is on their screen, then goes back
  const away: Travel[] = [...travels, ...(last && !last.kept && !reveal ? [{ from: meId!, to: last.by, home: last.by, card: last.card }] : [])]
  const absent = (id: string) => away.filter(({ home }) => home === id).length + (reveal && !reveal.kept && reveal.by === id ? 1 : 0)
  const countOf = (id: string) => (onStartScreen ? 0 : Math.max(0, (shown.counts.get(id) ?? 0) - absent(id)))
  /** The end of the hand of a player where a card leaves it or joins it, face down; the viewer's is their place at the table */
  const handOf = (id: string): Pose => (id === meId ? frontInWorld(placed.get(id)!, chairs) : joinPose(placed.get(id)!, shown.counts.get(id) ?? 0, chairs))
  /** Where the card that joins the hand of a player comes from: another player with the last move, else the card in front of them that comes back */
  const enterOf = (id: string): Pose => {
    const from = arrivals.get(id)
    if (!from) return frontInWorld(placed.get(id)!, chairs)
    // a card that travelled lies at its hand already
    return from.place === "front" ? frontInWorld(placed.get(from.of)!, chairs) : handOf(id)
  }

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
      ...(inFocus === card || away.some((one) => one.card === card) ? { key: `held-${card}`, id: undefined, hidden: true } : {}),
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
    player: (id: string) => ({ frame: placed.get(id)!.seat as Spot, box: padBox(personBox(placed.get(id)!, countOf(id), chairs), [PAD, PAD, PAD, PAD]) }),
    discard: () => ({ frame: WORLD as Spot, box: padBox(discardBox(chairs), [PAD, PAD, PAD, PAD]) }),
  }
  /** Whether a pad is a player themselves, their name and the cards they hold, and not a place on the table */
  const onPerson = (id: string) => id.startsWith("player:") || id.startsWith("pick:")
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

  const choiceShift = (screen: ScreenView) => {
    const { x, width } = handActionPlace(0, shown.hand.length, screen, CARD_SIZE, handSettings, CHOICE_BUTTON)
    return Math.max(0, screen.halfWidth * (2 * CHOICE_LEFT - 1) - (x - width / 2))
  }

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const viewer = player.id === meId
        const front = shown.fronts.get(player.id)
        const fate = shown.fates.get(player.id)
        const status = fate ? (fate.wins ? words.winsBout : fill(words.discarded, { cards: fate.by.map((card) => cardWords(card, words).name).join(", ") })) : undefined
        const won = shown.laurels.has(player.team)
        const taking = litOf(`take:${player.id}`)
        // a player who can be chosen is lit by the cards they hold, never by their name nor a zone on the table (the owner, 2026-12-31); the name is lit only where there is no card to light
        const chosen = litOf(`player:${player.id}`) ?? litOf(`pick:${player.id}`)
        // while the end of a bout is read, the card that wins it is lit and the others that go are dark
        const state: CardState | undefined = fate ? (fate.wins ? "selected" : "disabled") : taking
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              plate={line.plate}
              settings={plates}
              {...(status ? { status } : {})}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight, ...(chosen && countOf(player.id) < 1 ? { bloom: theme.accent } : {}) }}
              lineStyle={{ weight: lettering.weight }}
            />
            <Zone frame={line.seat} layout={[frontPose(line, chairs)]} size={CARD_SIZE} cards={front ? [cardOf(front, state ? { state } : { onPress: () => setFocus((now) => (now === front ? null : front)) })] : []} />
            {/* The card of their team, which turns over on its laurels at the first round the team wins (the owner, 2027-01-01) */}
            <Zone frame={line.seat} layout={[teamPose(line, chairs, won)]} size={CARD_SIZE} remember={false} cards={[{ key: "team", ...teamSides(player.team), hidden: teamUp?.id === player.id, onPress: () => setAid(player.id) }]} />
            {!viewer && (
              <CardLook states={HELD_LIGHT} body={CARD_BODY} motion={CARD_MOTION}>
                <HeldHand
                  count={countOf(player.id)}
                  frame={line.seat}
                  layout={(n) => heldLayout(n, line.seat, chairs)}
                  size={CARD_SIZE}
                  back={faces.back}
                  enter={entering ?? enterOf(player.id)}
                  stagger={entering ? undefined : 0}
                  shadow={heldShadowOf(chairs)}
                  {...(chosen ? { state: chosen } : {})}
                />
              </CardLook>
            )}
          </group>
        )
      })}

      {meId && (
        <ScreenHand settings={handSettings} picks>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(shown.hand.length, screen, CARD_SIZE, handSettings, raised, lifted)} size={CARD_SIZE} {...(entering ? { enter: screen.local(entering) } : {})} cards={handCards(screen.local)} />
              <group position-x={choiceShift(screen)}>
              {buttons.map(({ label, action }, i) => (
                <HandAction key={label} view={screen} count={shown.hand.length} card={CARD_SIZE} hand={handSettings} settings={CHOICE_BUTTON} index={i} tone={i ? "primary" : "neutral"} label={label} onPress={() => onAction(action)} />
              ))}
              </group>
            </>
          )}
        </ScreenHand>
      )}

      {/* The cards that go from one hand to another, face down: the one the viewer gives leaves their hand, which the table remembers */}
      <Zone
        layout={away.map(({ to }) => handOf(to))}
        size={CARD_SIZE}
        remember={false}
        cards={away.map(({ from, to, card }) => ({ key: `${from}>${to}`, ...(card ? { id: card } : {}), front: card ? faces.face(card) : faces.back, back: faces.back, speed: 0.22, ...(from === meId ? {} : { from: handOf(from) }) }))}
      />

      {/* The first deal: its cards fall onto the middle of the play area, then go out from there (the owner, 2026-12-31) */}
      {deal && <OpeningPack count={view.players.reduce((sum, { id }) => sum + (shown.counts.get(id) ?? 0), 0)} at={{ ...playMiddle(chairs), scale: cardScaleOf(chairs) }} size={CARD_SIZE} back={faces.back} />}

      {/* The cards discarded this round: one pile, face down (the owner, 2026-12-29) */}
      <Zone layout={discardPoses(shown.discard.length, chairs)} size={CARD_SIZE} cards={shown.discard.map((card) => cardOf(card))} />

      {/* The side the Law asks for, while it is in play */}
      {view.law && <TableText text={view.law === "lower" ? words.lower : words.higher} style={{ color: theme.accent, weight: lettering.weight }} height={MIDDLE.law.height} position={[RINGS[chairs]!.discard.x, 0.02, lawZ(chairs)]} font={lettering.display} />}

      {pads.map(({ id, frame, box, label, onPress }) => {
        const area = hotspotOf({ frame, box })
        return (
          <group key={id}>
            {!onPerson(id) && <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={litOf(id)!} />}
            <Hotspot {...area} ariaLabel={label} onPress={onPress} onTouch={(touch) => setTouches((now) => ({ ...now, [id]: touch }))} />
          </group>
        )
      })}

      {!busy && step.kind === "deal" && meId && <FloorButton at={{ x: 0, z: buttonZ(placed.get(meId)!) }} width={MIDDLE.button.width} depth={MIDDLE.button.depth} tone="primary" label={words.deal} labelHeight={0.32} onPress={() => onAction({ type: "deal" })} />}

      <CardFocus
        card={
          inFocus
            ? { id: inFocus, front: faces.face(inFocus), back: faces.back, ...(reveal?.place === "hand" ? { from: handOf(reveal.by) } : {}) }
            : teamUp
              ? // the side that lies up is the one that is read, so the card comes up without turning over
                { id: `team-${teamUp.id}`, front: faces.team(symbolOf(teamUp.team, count), shown.laurels.has(teamUp.team)), back: faces.back, from: inFrame(placed.get(teamUp.id)!.seat, teamPose(placed.get(teamUp.id)!, chairs, false)) }
              : null
        }
        size={CARD_SIZE}
        onClose={() => (reveal ? onRevealed() : inFocus ? setFocus(null) : setAid(null))}
      />
    </>
  )
}

/** The world of the game is the night sky of its cards: the moon through the leaves of a garden, large and out of focus, and a few golden fireflies */
const LIGHT = lightOf({ place: "garden", strength: 0.26, shade: 0.42, size: 52, blur: 3, x: 3, z: 3, rays: 0.35, count: 14, moteSize: 1.2 })

export function Scene(props: SceneProps) {
  const { theme } = useSiteSettings()
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The almanac of the game, tone on tone: Day and Night among the four seasons, and the eye of the back between them (`CLAUDE.md`)
  const picture = useMatPicture(props.catalog.motifUrl)
  const surface = useMemo(() => gameCloth(theme.surface, picture && tableMotif(picture)), [theme.surface, picture])
  // What is picked is let go by a press on the empty table, as by a second press on it
  const letGo = !props.busy && (props.choice.card || props.choice.player) ? () => props.onChoice(NO_CHOICE) : undefined
  return (
    // no `sweepTo`: a back that leaves a hand is the card that is played or given, and must not fly to the middle as well
    <Table round={props.view.round} gatherAt={playMiddle(chairsOf(players, seated))} camera={camera} ambience={LIGHT} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded} onEmptyPress={letGo}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} hand={handSettingsFor(viewport)} />
      </CardLook>
    </Table>
  )
}
