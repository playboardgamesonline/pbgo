"use client"

import { type Party, type PlayerView, type PolicyFace, type Power, VETO_AT } from "@secret-hitler/engine"
import { useGame } from "@pbgo/core/components/game/context"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  CARD_BODY,
  CARD_MOTION,
  CardFocus,
  CardLook,
  type CardSize,
  type CardState,
  effectiveState,
  gameCloth,
  HandAction,
  HELD_FAN_FIELDS,
  HELD_FAN_SETTINGS,
  HeldHand,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Pile,
  PlayerSeat,
  type Pose,
  SCREEN_HAND_FIELDS,
  ScreenHand,
  screenHandLayout,
  type ScreenHandView,
  Table,
  TABLE_ICONS,
  TABLE_VIGNETTE,
  type TableBox,
  TableText,
  type Touch,
  Track,
  TrackMarker,
  useLettering,
  useSettings,
  useUnplayable,
  useViewport,
  Zone,
  type ZoneCard,
  ZoneGlow,
} from "@pbgo/table"
import { useDeferredValue, useMemo, useState } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { partyName, powerName } from "../../lib/history"
import { PARTY_COLORS } from "../../lib/parties"
import { fill, type Vocabulary } from "../../lib/words"
import { cameraFor, PHOTO } from "./camera"
import {
  BALLOT,
  BALLOT_HAND_SETTINGS,
  chairsOf,
  drawPose,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  LAYOUT_FIELDS,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  middleOf,
  plateSettingsOf,
  POLICY,
  ROLE,
} from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"
import { useFaces } from "./textures"

/** The knobs of the Held hands folder but the size of a card, which is the table's */
const HELD_HAND_FIELDS = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/** The icons of the round buttons by the hand (Lucide's paths, the style of `TABLE_ICONS`): agree and done are a check, refuse is the kit's cross, the veto a circle struck through */
const ICONS = {
  check: ["M20 6 9 17l-5-5"],
  refuse: TABLE_ICONS.pass,
  veto: ["M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20", "m4.9 4.9 14.2 14.2"],
} as const

/** What the viewer sends; the platform puts the player in */
export type SceneAction =
  | { type: "nominate"; chancellor: string }
  | { type: "vote"; ja: boolean }
  | { type: "discard"; policy: number }
  | { type: "enact"; policy: number }
  | { type: "veto" }
  | { type: "answerVeto"; agree: boolean }
  | { type: "investigate" | "specialElection" | "execute"; target: string }
  | { type: "endPeek" }

export type SceneProps = {
  view: PlayerView
  /** The pictures and the words of the board (Sanity's, or the binding's English defaults until it has a project) */
  catalog: ClientCatalog
  onAction: (action: SceneAction) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when (`timelineOf`), while it is one this board watched come */
  timeline: Timeline | null
  held?: boolean
  onLoaded?: () => void
}

/** The action a power is used with */
const POWER_ACTIONS: Record<Exclude<Power, "peek">, "investigate" | "specialElection" | "execute"> = { investigate: "investigate", specialElection: "specialElection", execution: "execute" }

/** The office of a player, the first line under their name: the placards (p. 3), candidates until the government is elected */
function officeOf(view: PlayerView, id: string, words: Vocabulary): string | undefined {
  const candidates = view.phase.kind === "nominate" || view.phase.kind === "vote"
  if (view.phase.kind === "over") return undefined
  if (view.president === id) return candidates ? words.presidentCandidate : words.president
  if (view.chancellor === id) return candidates ? words.chancellorCandidate : words.chancellor
  return undefined
}

/** The marks of a seat: executed, term-limited, not Hitler, investigated, and who has voted while a vote is on */
function marksOf(view: PlayerView, player: PlayerView["players"][number], words: Vocabulary): string | undefined {
  const marks = [
    !player.alive && words.executed,
    player.termLimited && view.president !== player.id && words.termLimited,
    player.alive && player.notHitler && words.notHitler,
    player.investigated && words.investigated,
    view.phase.kind === "vote" && view.phase.voted.includes(player.id) && words.voted,
  ].filter((mark): mark is string => typeof mark === "string")
  return marks.length > 0 ? marks.join(" · ") : undefined
}

/** A box of `size` scaled by `scale` round a pose, in the frame the pose is in */
const boxAround = (pose: Pose, size: CardSize, scale: number, pad = 0.15): TableBox => {
  const { x, z } = pose.position
  return { minX: x - (size.width * scale) / 2 - pad, maxX: x + (size.width * scale) / 2 + pad, minZ: z - (size.height * scale) / 2 - pad, maxZ: z + (size.height * scale) / 2 + pad }
}

/** A lit area that can be pressed: its glow and its press, brighter under the pointer */
function PressArea({ frame, box, ariaLabel, onPress }: { frame: { x: number; z: number; yaw: number }; box: TableBox; ariaLabel: string; onPress: () => void }) {
  const [touch, setTouch] = useState<Touch>(NO_TOUCH)
  const area = hotspotOf({ frame, box })
  return (
    <>
      <ZoneGlow size={{ width: area.width, depth: area.depth }} frame={area.at} state={effectiveState("interactive", touch)} />
      <Hotspot {...area} ariaLabel={ariaLabel} onPress={onPress} onTouch={setTouch} />
    </>
  )
}

/** The words of a space of a board, lying flat under it, read from the viewer's side */
function SpaceWords({ at, text, height, width, font, color }: { at: { x: number; z: number }; text: string; height: number; width: number; font: string; color: string }) {
  if (!text) return null
  return <TableText text={text} style={{ color, weight: 700 }} height={height} position={[at.x, 0.012, at.z]} font={font} maxWidth={width} opacity={0.85} />
}

function World({ view, catalog, onAction, sending, timeline, held: onStartScreen }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, LAYOUT_FIELDS, { order: 1 })
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 4 })
  const lettering = useLettering()
  const faces = useFaces(catalog)
  const { words } = catalog
  const { nickname } = useGame()
  const { theme } = useSiteSettings()
  const me = view.me
  const meId = me?.id ?? null
  const ids = view.players.map((player) => player.id)
  const key = ids.join("|")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the ids
  const placed = useMemo(() => lines(ids, meId), [key, meId])
  const chairs = chairsOf(ids.length, meId !== null)
  const middle = useMemo(() => middleOf(chairs), [chairs])
  const plates = plateSettingsOf(chairs)
  const phase = view.phase
  const president = meId !== null && view.president === meId
  const chancellor = meId !== null && view.chancellor === meId
  const alive = !!me && view.players.find((player) => player.id === meId)?.alive !== false

  // What the viewer may do now
  const voting = phase.kind === "vote" && alive && !phase.voted.includes(meId ?? "") && !sending
  const discarding = phase.kind === "president" && president && !sending
  const enacting = phase.kind === "chancellor" && chancellor && !sending
  const canVeto = phase.kind === "chancellor" && chancellor && phase.vetoUnlocked && !phase.vetoRefused && !sending
  const answeringVeto = phase.kind === "veto" && president && !sending
  const peeking = phase.kind === "peek" && president && !sending && !!me?.peek
  const choosing = president && !sending && (phase.kind === "nominate" || phase.kind === "investigate" || phase.kind === "specialElection" || phase.kind === "execution")
  const targets = !choosing ? [] : phase.kind === "nominate" ? phase.eligible : "targets" in phase ? phase.targets : []

  // A card of the hand is picked by a click (it rises a little), then played on the place it goes: a ballot on the viewer's ballot place, a Policy on the Discard pile (the President) or on its track (the Chancellor)
  const [picked, setPicked] = useState<string | null>(null)
  const pickable = voting || discarding || enacting
  if (picked !== null && !pickable) setPicked(null)
  const pickedPolicy = picked?.startsWith("policy-") ? (me?.hand ?? []).find((policy) => `policy-${policy.id}` === picked) ?? null : null
  const pickedBallot = picked === "ballot-ja" ? true : picked === "ballot-nein" ? false : null
  const send = (action: SceneAction) => {
    setPicked(null)
    onAction(action)
  }

  // A card lying face up on the table is held up in 3D by a click, to be read
  const [focus, setFocus] = useState<{ id: string; front: Texture; back: Texture; size: CardSize } | null>(null)
  const zoom = (id: string, front: Texture, back: Texture, size: CardSize) => setFocus((now) => (now?.id === id ? null : { id, front, back, size }))

  // The viewer's hand: the ballots during a vote they have not cast, the Policy Peek, or the Policies of the government
  const shown = useUnplayable()
  const [hovered, setHovered] = useState<string | null>(null)
  type HandCard = { key: string; front: Texture; back: Texture; size: CardSize; id?: number; pressable: boolean; onPick?: () => void; aria?: string }
  const policyCard = (policy: PolicyFace, pressable: boolean): HandCard => ({
    key: `policy-${policy.id}`,
    id: policy.id,
    front: faces.policy(policy.type),
    back: faces.policyBack,
    size: POLICY,
    pressable,
    aria: fill(words.pickPolicy, { party: partyName(words, policy.type) }),
  })
  const handCards: HandCard[] = onStartScreen
    ? []
    : voting
      ? [true, false].map((ja) => ({ key: ja ? "ballot-ja" : "ballot-nein", front: faces.ballot(ja), back: faces.ballotBack, size: BALLOT, pressable: true, aria: fill(words.castBallot, { ballot: ja ? words.ballotJa : words.ballotNein }) }))
      : me?.peek
        ? me.peek.map((policy) => policyCard(policy, false))
        : (me?.hand ?? []).map((policy) => policyCard(policy, discarding || enacting))
  const handSize: CardSize = voting ? BALLOT : POLICY
  const handSettings = voting ? BALLOT_HAND_SETTINGS : HAND_SETTINGS
  const raised = handCards.findIndex((card) => card.key === hovered)
  const drewAt = timeline?.drewAt ?? null
  const handZone = (screen: ScreenHandView): ZoneCard[] =>
    handCards.map((card) => {
      const state: CardState = shown(!card.pressable ? "base" : picked === card.key ? "selected" : "interactive")
      const onHover = (over: boolean) => setHovered((now) => (over ? card.key : now === card.key ? null : now))
      return {
        key: card.key,
        ...(card.id === undefined ? {} : { id: card.id }),
        front: card.front,
        back: card.back,
        state,
        onHover,
        ...(card.pressable
          ? {
              ariaLabel: card.aria,
              onPress: () => {
                // a ballot pressed again once picked is cast: the vote is final, so it takes two presses
                if (voting && picked === card.key) send({ type: "vote", ja: card.key === "ballot-ja" })
                else setPicked((now) => (now === card.key ? null : card.key))
              },
            }
          : {}),
        ...(drewAt !== null && card.id !== undefined ? { from: { ...screen.local(drawPose(middle)), delay: drewAt } } : {}),
      }
    })

  // Where a Policy enacted by the last move comes from: the Chancellor's hand (the viewer's own leaves the screen, which the table remembers by its id), or the top of the deck in chaos
  const enactedFrom = (id: number): Pose | undefined => {
    const enactment = timeline?.enacted.get(id)
    if (!enactment) return undefined
    if (enactment.by === null) return { ...drawPose(middle), delay: enactment.delay }
    if (enactment.by === meId) return undefined
    const line = placed.get(enactment.by)
    return line ? { ...heldFrom(line.seat, 2, chairs), delay: enactment.delay } : undefined
  }
  const trackCards = (policies: readonly PolicyFace[]): ZoneCard[] =>
    policies.map((policy) => {
      const front = faces.policy(policy.type)
      const from = enactedFrom(policy.id)
      return {
        key: `enacted-${policy.id}`,
        id: policy.id,
        front,
        back: faces.policyBack,
        ...(from ? { from } : {}),
        ...(focus?.id === `enacted-${policy.id}` ? { hidden: true } : {}),
        onPress: () => zoom(`enacted-${policy.id}`, front, faces.policyBack, POLICY),
        ariaLabel: words.readCard,
      }
    })

  // The words of the spaces of the tracks: the Liberals' win on the last Liberal space; on the Fascist track the power each space grants, the veto from the fifth, the Fascists' win on the last
  const fascistLabel = (i: number) => {
    if (i === view.track.powers.length) return words.trackFascistWin
    const power = view.track.powers[i]
    const named = power ? powerName(words, power) : ""
    return i === VETO_AT - 1 ? [named, words.powerVeto].filter(Boolean).join(" · ") : named
  }

  /** The cards of a seat's play area: the ballot, the Secret Role card, the Party Membership card when the viewer knows it */
  const seatCards = (player: PlayerView["players"][number], line: Line) => {
    const viewer = player.id === meId
    const out: CardState | undefined = player.alive ? undefined : "out"
    const cards: { pose: Pose; card: ZoneCard; size: CardSize }[] = []
    // the ballot: face down once cast while the vote is on, then face up with every other until the next vote (p. 4)
    const last = view.ballots?.find((ballot) => ballot.playerId === player.id)?.ja ?? null
    const cast = phase.kind === "vote" && phase.voted.includes(player.id)
    if (cast || (phase.kind !== "vote" && last !== null)) {
      const up = !cast && last !== null
      cards.push({
        pose: line.places.ballot(up ? "up" : "down"),
        size: BALLOT,
        card: { key: `ballot-${player.id}`, front: faces.ballot(last ?? true), back: faces.ballotBack },
      })
    }
    // the Secret Role: the viewer's own, the roles the night showed them, every role once the game is over (p. 3)
    const role = viewer ? (me?.role.role ?? null) : (player.role?.role ?? me?.knows.find((known) => known.playerId === player.id)?.role.role ?? null)
    const roleFront = role ? faces.role(role) : faces.roleBack
    cards.push({
      pose: line.places.role(role ? "up" : "down"),
      size: ROLE,
      card: {
        key: `role-${player.id}`,
        front: roleFront,
        back: faces.roleBack,
        ...(out ? { state: out } : {}),
        ...(role ? { onPress: () => zoom(`role-${player.id}`, roleFront, faces.roleBack, ROLE), ariaLabel: words.readCard } : {}),
        ...(focus?.id === `role-${player.id}` ? { hidden: true } : {}),
      },
    })
    // the Party Membership: the viewer's own, and the one an investigation showed them (p. 5)
    const party: Party | null = viewer ? (me?.party ?? null) : (me?.investigations.find((one) => one.target === player.id)?.party ?? null)
    if (party) {
      const front = faces.membership(party)
      cards.push({
        pose: line.places.membership("up"),
        size: ROLE,
        card: {
          key: `membership-${player.id}`,
          front,
          back: faces.membershipBack,
          ...(out ? { state: out } : {}),
          onPress: () => zoom(`membership-${player.id}`, front, faces.membershipBack, ROLE),
          ariaLabel: words.readCard,
          ...(focus?.id === `membership-${player.id}` ? { hidden: true } : {}),
        },
      })
    }
    return cards
  }

  // How many Policies another member of the government holds: the President's three, then the Chancellor's two (p. 4)
  const heldBy = (id: string) => {
    if (phase.kind === "president" && view.president === id) return 3
    if ((phase.kind === "chancellor" || phase.kind === "veto") && view.chancellor === id) return 2
    return 0
  }

  const targetAction = (id: string) => {
    if (phase.kind === "nominate") return { aria: fill(words.nominateNamed, { player: nickname(id) }), action: { type: "nominate", chancellor: id } as const }
    if (phase.kind === "investigate" || phase.kind === "specialElection" || phase.kind === "execution") {
      const type = POWER_ACTIONS[phase.kind]
      const aria = { investigate: words.investigateNamed, specialElection: words.specialElectionNamed, execute: words.executeNamed }[type]
      return { aria: fill(aria, { player: nickname(id) }), action: { type, target: id } as const }
    }
    return null
  }

  const viewerLine = meId ? placed.get(meId) : undefined

  return (
    <>
      {view.players.map((player) => {
        const line = placed.get(player.id)!
        const cards = onStartScreen ? [] : seatCards(player, line)
        const count = heldBy(player.id)
        const target = targets.includes(player.id) ? targetAction(player.id) : null
        return (
          <group key={player.id}>
            <PlayerSeat
              id={player.id}
              frame={line.seat}
              above={line.hand}
              plate={line.plate}
              settings={plates}
              line={officeOf(view, player.id, words)}
              status={marksOf(view, player, words)}
              font={lettering.display}
              nameStyle={{ weight: lettering.weight }}
              lineStyle={{ weight: lettering.weight }}
            />
            {cards.map(({ pose, card, size }) => (
              <Zone key={String(card.key)} frame={line.seat} layout={[pose]} size={size} cards={[card]} />
            ))}
            {player.id !== meId && (
              <HeldHand
                count={onStartScreen ? 0 : count}
                frame={line.seat}
                layout={(n) => heldLayout(n, line.seat, chairs)}
                size={POLICY}
                back={faces.policyBack}
                {...(drewAt !== null && phase.kind === "president" ? { enter: drawPose(middle), stagger: 0.08 } : {})}
                shadow={heldShadowOf(chairs)}
              />
            )}
            {target && <PressArea frame={line.seat} box={line.press} ariaLabel={target.aria} onPress={() => send(target.action)} />}
          </group>
        )
      })}

      {/* The Liberal board above the Fascist board, each a row of spaces with the Policies enacted on them, and the Election Tracker between them (table study, Zones) */}
      <Track font={lettering.display} spaces={middle.liberal} size={{ width: middle.tile.width * 1.12, depth: middle.tile.height * 1.12 }} color={PARTY_COLORS.liberal.plate} ink={theme.foreground} />
      <Track font={lettering.display} spaces={middle.fascist} size={{ width: middle.tile.width * 1.12, depth: middle.tile.height * 1.12 }} color={PARTY_COLORS.fascist.plate} ink={theme.foreground} />
      {middle.liberalLabels.map((at, i) =>
        i === middle.liberalLabels.length - 1 ? <SpaceWords key={`liberal-${i}`} at={at} text={words.trackLiberalWin} height={middle.labelHeight} width={middle.tile.width * 1.15} font={lettering.display} color={theme.foreground} /> : null,
      )}
      {middle.fascistLabels.map((at, i) => (
        <SpaceWords key={`fascist-${i}`} at={at} text={fascistLabel(i)} height={middle.labelHeight} width={middle.tile.width * 1.15} font={lettering.display} color={theme.foreground} />
      ))}
      <SpaceWords at={middle.trackerLabel} text={words.trackerChaos} height={middle.labelHeight} width={middle.tile.width} font={lettering.display} color={theme.foreground} />
      <Zone layout={middle.liberalSlots.slice(0, view.liberal.length)} size={POLICY} cards={trackCards(view.liberal)} />
      <Zone layout={middle.fascistSlots.slice(0, view.fascist.length)} size={POLICY} cards={trackCards(view.fascist)} />
      <Track font={lettering.display} spaces={middle.tracker} size={middle.tile.width * 0.34} color={theme.surfaceDark} ink={theme.foreground} />
      <TrackMarker spaces={middle.tracker} space={view.tracker} size={middle.tile.width * 0.28} color={theme.accent} />

      {/* The Draw pile at the left of the boards and the Discard pile at their right, face down, their counts under them (p. 2) */}
      <Pile frame={middle.draw} count={onStartScreen ? 0 : view.deck} size={POLICY} back={faces.policyBack} scale={middle.scale} lean="draw" />
      <Pile frame={middle.discard} count={onStartScreen ? 0 : view.discard} size={POLICY} back={faces.policyBack} scale={middle.scale} lean="discard" />

      {/* Where the card picked goes: the President's Policy to the Discard pile, the Chancellor's to its track, the viewer's ballot to their place */}
      {discarding && pickedPolicy && <PressArea frame={{ x: 0, z: 0, yaw: 0 }} box={middle.discardBox} ariaLabel={words.discardHere} onPress={() => send({ type: "discard", policy: pickedPolicy.id })} />}
      {enacting && pickedPolicy && (
        <PressArea frame={{ x: 0, z: 0, yaw: 0 }} box={pickedPolicy.type === "liberal" ? middle.liberalBox : middle.fascistBox} ariaLabel={words.enactHere} onPress={() => send({ type: "enact", policy: pickedPolicy.id })} />
      )}
      {voting && pickedBallot !== null && viewerLine && (
        <PressArea frame={viewerLine.seat} box={boxAround(viewerLine.places.ballot("up"), BALLOT, viewerLine.scale)} ariaLabel={words.castHere} onPress={() => send({ type: "vote", ja: pickedBallot })} />
      )}

      {/* The viewer's hand, held on the screen, with the round buttons of the actions that have no card: the veto, its answer, the end of the Policy Peek */}
      {meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <>
              <Zone layout={screenHandLayout(handCards.length, screen, handSize, handSettings, raised)} size={handSize} cards={handZone(screen)} />
              {canVeto && <HandAction view={screen} count={handCards.length} card={handSize} hand={handSettings} icon={ICONS.veto} label={words.vetoAsk} onPress={() => send({ type: "veto" })} />}
              {answeringVeto && (
                <>
                  <HandAction view={screen} count={handCards.length} card={handSize} hand={handSettings} icon={ICONS.check} label={words.vetoAgree} onPress={() => send({ type: "answerVeto", agree: true })} />
                  <HandAction view={screen} count={handCards.length} card={handSize} hand={handSettings} index={1} icon={ICONS.refuse} label={words.vetoRefuse} onPress={() => send({ type: "answerVeto", agree: false })} />
                </>
              )}
              {peeking && <HandAction view={screen} count={handCards.length} card={handSize} hand={handSettings} icon={ICONS.check} label={words.peekDone} onPress={() => send({ type: "endPeek" })} />}
            </>
          )}
        </ScreenHand>
      )}

      <CardFocus card={focus ? { id: focus.id, front: focus.front, back: focus.back } : null} size={focus?.size ?? ROLE} onClose={() => setFocus(null)} />
    </>
  )
}

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const seated = props.view.me !== null
  const camera = useMemo(() => cameraFor(players, viewport, seated), [players, viewport, seated])
  // The table: the colour of the game's settings and the kit's fabric; the motif cut from the game's own art waits for the owner's choice of art (table study, Open points)
  const { theme } = useSiteSettings()
  const surface = useMemo(() => gameCloth(theme.surface), [theme.surface])
  return (
    <Table camera={camera} photo={PHOTO} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <CardLook body={CARD_BODY} motion={CARD_MOTION}>
        <World {...props} />
      </CardLook>
    </Table>
  )
}
