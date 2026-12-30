"use client"

import { FAMILIES, type Family, type Mission, type PlayerView, type Role, type VisibleCard, missionOf } from "@courtisans/engine"
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { Euler, Quaternion, Vector3 } from "three"
import { useCourtisans } from "../game/context"
import { useInteraction } from "../game/interaction"
import type { EndingState } from "./ending"
import { LETTERING_FONT } from "./font"
import { Counters, MissionSign, PilePoints, ENDING_SETTINGS, EndingSettings, FamilyResolution, useWinnerCenters, WINNER_AURA } from "./ending3d"
import { RoleMoment, Struck, type ToldRole, usePictogram } from "./role-moment"
import { Lane, LaneSettings, LINE_SETTINGS, MatLines } from "./lanes"
import { copyButton, debugTab, useControls } from "@pbgo/core/components/game/debug-controls"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { Aura, Card, CARD_SETTINGS, type CardState, type DropTarget, effectiveState, FACE_DOWN, FloorButton, gameCloth, HELD_FAN_SETTINGS, HELD_HAND_FIELDS, HeldHand, Hotspot, lean, NO_TOUCH, onTable, Pile, PlayerSeat, Playmat, popEnd, type Pose, rectShape, SCREEN_HAND_FIELDS, ScreenHand, screenHandLayout, type ScreenHandView, type ScreenPointer, sortHand, Table, TABLE_VIGNETTE, type TableCelebration, type Touch, useDropZones, useHandDrag, useMatPicture, useSettings, useSettingsVersion, useViewport, Veil, Zone, type ZoneCard, ZoneGlow } from "@pbgo/table"
import { tableLight } from "@pbgo/table/table-lights"
import {
  CARD_SCALE,
  CARD_SIZE,
  MISSION_H,
  MISSION_SCALE,
  MISSION_SIZE,
  MISSION_W,
  DRAW_PILE,
  MISSION_PILE,
  missionPilePose,
  HAND_SETTINGS,
  LAYOUT_SETTINGS,
  MAT_W,
  MAT_D,
  type DomainZone,
  columnOf,
  groupKey,
  arrangeDomain,
  deckTopPose,
  heldFrame,
  heldFrom,
  heldLayout,
  HELD_SHADOW,
  laneArea,
  seatHotspot,
  domainGlow,
  STEP,
  tablePose,
  TABLE_FAMILIES,
  type Seat,
  seatBox,
  seats,
  missionRestPose,
  BUTTON_PAD,
} from "./layout"
import { PACE_SETTINGS } from "./pacing"
import { cameraFor, INTRO } from "./camera"
import { type Textures, useTextures } from "./textures"

/** The light of the table (`TABLE_LOOKS` of the kit) */
const LIGHT = tableLight("courtisans")

type Placed = { card: VisibleCard; pose: Pose; playerId?: string }

function arrange(view: PlayerView, places: Map<string, Seat>, unfolded: string | null = null, ending: EndingState | null = null) {
  const map = new Map<number, Placed>()
  const ranks = new Map<string, number>()
  const zones = new Map<string, DomainZone>()
  const laneOf = (card: VisibleCard) => (!!ending && card.role === "spy" && ending.tableSpies !== "sort" ? "queen" : columnOf(card))
  // How many cards each lane holds: a long lane closes up (`laneStep`)
  const counts = new Map<string, number>()
  for (const { card, level } of view.table) counts.set(`${laneOf(card)}:${level}`, (counts.get(`${laneOf(card)}:${level}`) ?? 0) + 1)
  for (const { card, level } of view.table) {
    const spy = !!ending && card.role === "spy"
    const col = laneOf(card)
    const key = `${col}:${level}`
    const rank = ranks.get(key) ?? 0
    ranks.set(key, rank + 1)
    const pose = tablePose(col, level, rank, card.id, counts.get(key))
    if (spy && ending.tableSpies === "cache") pose.quaternion.copy(lean(String(card.id))).multiply(FACE_DOWN)
    map.set(card.id, { card, pose })
  }
  for (const j of view.players) {
    const seat = places.get(j.id)
    if (!seat) continue
    const hidden = ending && !ending.domains ? new Set(j.domain.filter((c) => c.role === "spy").map((c) => c.id)) : null
    const liftedPile = ending && ending.pile > 0 && !ending.missions ? ending.pile - 1 : null
    const { poses, zone } = arrangeDomain(
      seat,
      j.domain,
      unfolded?.startsWith(`${j.id}:`) ? unfolded.slice(j.id.length + 1) : null,
      hidden,
      liftedPile,
    )
    zones.set(j.id, zone)
    for (const card of j.domain) map.set(card.id, { card, pose: poses.get(card.id)!, playerId: j.id })
  }
  return { map, ranks, zones }
}

type Transient = {
  id: string
  card: VisibleCard | null
  origin: Pose
  target: Pose
}

/** What falls on the winners at the end of the game: streamers, in the colours of its families (the owner's pick) */
const CELEBRATION: TableCelebration = { kind: "streamers", colors: ["#a3bcc2", "#4a73b5", "#f5b935", "#d2415e", "#0f8a69", "#8d9431"] }

const EMPTY: string[] = []

/** Where the cards of a pile come in from, above it, when the pile is put on the mat: they are the size they land at */
const PILE_ENTRY = (x: number, z: number, scale: number) => onTable(x, z, { y: 3, face: "down", scale })

function LayoutSettings() {
  // The viewer's hand is held at the bottom left of the screen: the Hand folder tunes it, as the Held hands folder tunes the small fans of the others
  useSettings("Hand", HAND_SETTINGS, SCREEN_HAND_FIELDS, { order: 2 })
  useSettings("Held hands", HELD_FAN_SETTINGS, HELD_HAND_FIELDS, { order: 3 })
  return <LaneSettings />
}

function Ephemeral({ item, tex, onEnd }: { item: Transient; tex: Textures; onEnd: () => void }) {
  // The card is gone once it has flown off, and the ring of the blow runs out behind it
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const t = setTimeout(onEnd, (PACE_SETTINGS.leaving + (item.origin.delay ?? 0)) * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      {!gone && <Card id={`transient-${item.id}`} target={item.target} from={item.origin} front={item.card ? tex.face(item.card) : tex.back} back={tex.back} size={CARD_SIZE} speed={0.12} onArrive={() => setGone(true)} />}
      <Struck pose={item.origin} delay={item.origin.delay ?? 0} />
    </>
  )
}

/** A Guard or an Assassin that was just played: how long its card waits before it sets out, in seconds, and whether it has landed */
type RolePlayed = { id: number; role: ToldRole; delay: number; landed: boolean }

/** The clock of the moment of a role: a card let go where it lies flies nowhere and never says that it landed, so it is taken as landed once a flight would be over; and the moment is forgotten once it is played */
function RoleWatch({ told, onLanded, onEnd, children }: { told: RolePlayed; onLanded: () => void; onEnd: () => void; children: ReactNode }) {
  useEffect(() => {
    const t = setTimeout(told.landed ? onEnd : onLanded, (told.landed ? popEnd() + 0.5 : told.delay + CARD_SETTINGS.flightMost + 0.3) * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the clock starts again when the card lands, and at no other render
  }, [told.landed])
  return children
}

const isTold = (role: Role | null): role is ToldRole => role === "guard" || role === "assassin"

const HAND_DISTANCE = 6
const QUAT_GROUP = new Quaternion()
const QUAT_LOCAL = new Quaternion()
const EULER_TMP = new Euler()

export type OpeningStep = "unroll" | "deal" | "missions" | null
export type OpeningSettings = { matDuration: number; dealStep: number }

function World({
  openingStep,
  missionFocus,
  onMission,
  onReady,
  held,
  onLoaded,
  onProgress,
  ending,
  onSkip,
  settings,
}: {
  openingStep: OpeningStep
  missionFocus: string | null
  onMission: (id: string) => void
  onReady: () => void
  held: boolean
  onLoaded: () => void
  onProgress: (progress: number) => void
  ending: EndingState | null
  onSkip: () => void
  settings: OpeningSettings
}) {
  useEffect(() => onReady(), [onReady])
  const { theme } = useSiteSettings()
  const { view, catalog, log, nickname } = useCourtisans()
  const it = useInteraction()
  // The view gives the ids of the missions: the rule of each (its colour) is the engine's, its text and picture are Sanity's
  const missions = useMemo(() => (view.me?.missions ?? []).map(missionOf), [view.me?.missions])
  const allMissions = useMemo(
    () => [...missions, ...view.players.flatMap((j) => (j.id === view.me?.id ? [] : (j.missions ?? []).map(missionOf)))],
    [missions, view.players, view.me?.id],
  )
  const tex = useTextures(catalog, allMissions)
  // Mounted is not loaded: the start screen waits for the pictures too (PLT-107). The scene being there is a tenth of the way, the pictures are the rest
  const picturesLoaded = tex.loaded
  const picturesDone = tex.progress
  useEffect(() => {
    if (picturesLoaded) onLoaded()
  }, [picturesLoaded, onLoaded])
  useEffect(() => onProgress(0.1 + 0.9 * picturesDone), [picturesDone, onProgress])
  const places = useMemo(() => seats(view), [view])
  const [unfolded, setUnfolded] = useState<string | null>(null)
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hoverGroup = (key: string, active: boolean) => {
    if (closing.current) clearTimeout(closing.current)
    if (active) setUnfolded(key)
    else closing.current = setTimeout(() => setUnfolded((d) => (d === key ? null : d)), 180)
  }
  const settingsVersion = useSettingsVersion()
  const { map: board, zones } = useMemo(
    () => arrange(view, places, it.assassination ? unfolded : null, ending),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, places, unfolded, ending, it.assassination, settingsVersion],
  )
  // The hand sorted by family, as a player sorts theirs (the kit's rule: `sortHand`)
  const hand = sortHand(view.me?.hand ?? [], (card) => FAMILIES.indexOf(card.family))
  const meId = view.me?.id
  const myZone = meId ? zones.get(meId) : undefined
  // resting poses of the other players' missions (backs only): cached so the animation does not restart at each render
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `zones` is not read by the cache, it is what empties it
  const restPoses = useMemo(() => new Map<string, Pose>(), [zones])
  const restPose = (zone: DomainZone, id: string, k: number) => {
    const key = `${id}:${k}`
    let p = restPoses.get(key)
    // eslint-disable-next-line react-hooks/immutability
    if (!p) restPoses.set(key, (p = missionRestPose(zone, k, id)))
    return p
  }

  const [prevView, setPrevView] = useState(view)
  // What is new in the log is what has a version after the last one drawn: the log is the platform's, at most the last lines of it
  const [prevV, setPrevV] = useState(() => log.at(-1)?.v ?? 0)
  const [origins, setOrigins] = useState<Map<number, Pose>>(new Map())
  const [transients, setTransients] = useState<Transient[]>([])
  // The Guards and the Assassins just played: each is told on the table when its card lands (`RoleMoment`), and never for a table that is opened or reloaded
  const [told, setTold] = useState<RolePlayed[]>([])
  const rolePictures = { guard: usePictogram(catalog.roles.guard.pictogramUrl), assassin: usePictogram(catalog.roles.assassin.pictogramUrl) }
  const roleLanded = (id: number) => setTold((all) => (all.some((g) => g.id === id && !g.landed) ? all.map((g) => (g.id === id ? { ...g, landed: true } : g)) : all))

  const [cameraPoses] = useState(() => new Map<string | number, Pose>())

  if (prevView !== view) {
    const newOnes = new Map<number, Pose>()
    const added: Transient[] = []
    const telling: RolePlayed[] = []
    const latest = log.at(-1)?.v ?? 0
    if (latest >= prevV) {
      const before = arrange(prevView, seats(prevView)).map
      // How many cards each opponent held before the move that is being drawn: the card they play leaves from the left end of that hand
      const held = new Map(prevView.players.map((j) => [j.id, j.handCount]))
      // A turn played in one go (the server plays it for a player who left or is away) is seen card by card, as when its player plays them: each card sets out after the one before it, and what an assassin eliminates goes with its assassin
      let played = 0
      const setsOut = () => Math.max(0, played - 1) * PACE_SETTINGS.playStep
      log.filter((line) => line.v > prevV).forEach(({ v, event: e }, n) => {
        if (e.type === "cardPlayed" && e.playerId !== meId) {
          const seat = places.get(e.playerId)
          const count = held.get(e.playerId) ?? 0
          held.set(e.playerId, Math.max(0, count - 1))
          played++
          if (seat) newOnes.set(e.card.id, { ...heldFrom(seat, count), delay: setsOut() })
        }
        if (e.type === "cardPlayed" && isTold(e.card.role)) telling.push({ id: e.card.id, role: e.card.role, delay: e.playerId === meId ? 0 : setsOut(), landed: false })
        if (e.type === "cardEliminated") {
          const p = before.get(e.card.id)
          if (p) {
            const target = {
              position: p.pose.position.clone().add(new Vector3(0, 6, -2)),
              quaternion: p.pose.quaternion.clone(),
              scale: 0.2,
            }
            added.push({
              id: `x-${v}-${n}`,
              card: p.card,
              // The card waits, a hair above the ones that close up under it, until its Assassin has landed
              origin: { ...p.pose, position: p.pose.position.clone().setY(p.pose.position.y + 0.06), delay: setsOut() + PACE_SETTINGS.strike },
              target,
            })
          }
        }
      })
      const beforeHand = new Set(prevView.me?.hand.map((c) => c.id))
      let rank = 0
      for (const c of hand)
        if (!beforeHand.has(c.id)) newOnes.set(c.id, { ...deckTopPose(prevView.deckCount - rank), delay: PACE_SETTINGS.drawWait + rank++ * PACE_SETTINGS.drawStep })
    }
    setPrevV(latest)
    setOrigins(newOnes)
    if (added.length) setTransients((t) => [...t, ...added])
    if (telling.length) setTold((all) => [...all.filter((g) => !telling.some((n) => n.id === g.id)), ...telling])
    setPrevView(view)
  }

  const [prevStep, setPrevStep] = useState<OpeningStep>(openingStep)
  const flow = openingStep === "unroll"
  // The piles are put on the mat once it is out, and are there from the start for a table that is opened or reloaded. A slow machine can still be rolling the mat out when the opening moves on (the opening is a timer, the mat a clock of its own): the
  // piles are then put on it as the opening moves on, never left off
  const [rolledOut, setRolledOut] = useState(!flow)
  const piled = rolledOut || openingStep !== "unroll"
  // The pile of the missions holds the missions of the table, two a player, and nothing more: they are all dealt, so it is gone once the missions are on the table
  const missionCount = 2 * view.players.length
  const missionsToDeal = openingStep === "unroll" || openingStep === "deal"
  const [deal, setDeal] = useState<Map<number, Pose>>(new Map())
  const [missionOrigins, setMissionOrigins] = useState<Map<string, Pose>>(new Map())
  if (prevStep !== openingStep) {
    setPrevStep(openingStep)
    if (openingStep === "deal") {
      const n = view.players.length
      const total = n * 3
      const dist = new Map<number, Pose>()
      for (let r = 0; r < 3; r++)
        view.players.forEach((j, idx) => {
          const k = r * n + idx
          const card = j.id === meId ? hand[r] : undefined
          if (card) dist.set(card.id, { ...deckTopPose(view.deckCount + total - k), delay: PACE_SETTINGS.dealWait + k * settings.dealStep })
        })
      setDeal(dist)
    }
    if (openingStep === "missions") {
      // Where each mission starts, on the table, and how long it waits: the screen frame puts it in the frame of the camera when the card is drawn
      setMissionOrigins(new Map(missions.map((m, i) => [m.id, { ...missionPilePose(Math.max(0, missionCount - 1 - i)), delay: PACE_SETTINGS.missionWait + i * PACE_SETTINGS.missionStep }])))
    }
  }
  const intro = openingStep === "missions"
  const visibleHand = openingStep !== "unroll"
  const visibleMissions = openingStep === "missions" || openingStep === null

  const missionSettings = useControls(
    "Missions",
    {
      distance: { value: 4.4, min: 2, max: 10, step: 0.05, label: "camera distance" },
      position: { value: { x: 0, y: 0.32 }, step: 0.01, label: "group position" },
      rotation: { value: { x: 0, y: 0, z: 0 }, step: 0.01, label: "group rotation" },
      scaleFactor: { value: 1.4, min: 0.5, max: 2.5, step: 0.01, label: "scale" },
      gap: { value: 0.3, min: -1, max: 3, step: 0.01, label: "gap" },
      angles: { value: { y: 0.06, z: 0.01 }, step: 0.01, label: "card angles" },
      card1: { value: { x: 0, y: 0 }, step: 0.01, label: "card 1 offset" },
      card2: { value: { x: 0, y: 0 }, step: 0.01, label: "card 2 offset" },
      backOffset: { value: 0, min: 0, max: 1, step: 0.01, label: "outer depth" },
      mouse: { value: 0.1, min: 0, max: 1, step: 0.01, label: "mouse tilt" },
      veil: { value: 0.24, min: 0, max: 1, step: 0.01, label: "overlay opacity" },
      focusVeil: { value: 0.24, min: 0, max: 1, step: 0.01, label: "focus overlay opacity" },
      veilFade: { value: 0.8, min: 0.05, max: 2, step: 0.05, label: "overlay fade" },
      ...copyButton("SCENE", "Missions"),
    },
    { collapsed: true, order: 4 },
    debugTab("SCENE"),
  )
  const inGameMissionSettings = useControls(
    "Missions · In Game",
    {
      size: { value: 0.36, min: 0.1, max: 0.8, step: 0.01, label: "size" },
      position: { value: { x: 0, y: 0 }, step: 0.005, label: "position" },
      angles: { value: { card1: 0.08, card2: 0.01 }, step: 0.01, label: "angles" },
      card1: { value: { x: 0.1, y: 0.085 }, step: 0.005, label: "card 1 offset" },
      card2: { value: { x: 0.04, y: -0.07 }, step: 0.005, label: "card 2 offset" },
      hoverLift: { value: 0.02, min: 0, max: 0.5, step: 0.005, label: "hover lift" },
      hoverScale: { value: 1.01, min: 0.8, max: 1.5, step: 0.01, label: "hover scale" },
      hoverDuration: { value: 0.05, min: 0.01, max: 0.5, step: 0.01, label: "hover anim (s)" },
      returnDuration: { value: 0.12, min: 0.01, max: 0.8, step: 0.01, label: "return anim (s)" },
      defocusDuration: { value: 0.4, min: 0.01, max: 1.5, step: 0.01, label: "unfocus anim (s)" },
      focusReflection: { value: 0.06, min: 0, max: 1, step: 0.01, label: "focus reflection" },
      focusDistance: { value: 3.6, min: 2, max: 10, step: 0.05, label: "focus distance" },
      focusScale: { value: 1.4, min: 0.5, max: 3, step: 0.01, label: "focus scale" },
      focusMouse: { value: 0.16, min: 0, max: 1.5, step: 0.01, label: "focus mouse tilt" },
      ...copyButton("SCENE", "Missions · In Game"),
    },
    { collapsed: true, order: 5 },
    debugTab("SCENE"),
  )
  const [hover, setHover] = useState<string | number | null>(null)
  const [prevFocus, setPrevFocus] = useState(missionFocus)
  const [focusReturn, setFocusReturn] = useState<string | null>(null)
  if (prevFocus !== missionFocus) {
    setPrevFocus(missionFocus)
    if (prevFocus && !missionFocus) setFocusReturn(prevFocus)
  }
  if (focusReturn && hover === `mission:${focusReturn}`) setFocusReturn(null)
  // What the visitor does to the area of each domain that can be chosen: the cards under it are lit from it
  const [touches, setTouches] = useState<Record<string, Touch>>({})
  const touchOf = (playerId: string, touch: Touch) =>
    setTouches((all) => {
      const was = all[playerId] ?? NO_TOUCH
      return was.hovered === touch.hovered && was.focused === touch.focused && was.pressed === touch.pressed ? all : { ...all, [playerId]: touch }
    })
  const cameraPose = (id: string | number) => {
    let p = cameraPoses.get(id)
    if (!p) {
      p = { position: new Vector3(), quaternion: new Quaternion(), scale: 1 }
      cameraPoses.set(id, p)
    }
    return p
  }

  const fromMissionOrigin = (screen: ScreenHandView, id: string) => {
    const origin = missionOrigins.get(id)
    return origin ? screen.local(origin) : undefined
  }

  const selectionId = it.selection?.id
  // The cards of the viewer's hand can be chosen on their turn; the one under the pointer is brought forward, and so is the one that is picked
  const playable = it.myTurn && !it.assassination && !it.sending
  const [hoveredCard, setHovered] = useState<number | null>(null)
  const raised = hand.findIndex((card) => card.id === (selectionId ?? hoveredCard))
  const nameOf = (card: { family: Family | null; role: Role | null }) =>
    [card.role ? catalog.roles[card.role].name : catalog.words.courtier, card.family ? catalog.families[card.family].name : null].filter(Boolean).join(" · ")
  // The missions are held in front of the camera, in the frame that follows it: where each one lies depends on the camera and on the pointer, so it is worked out on every frame, in the poses the cards read
  const holdMissions = (screen: ScreenHandView, pointer: ScreenPointer) => {
    // the half height and the half width of the picture, one unit in front of the camera, and `HAND_DISTANCE` in front of it
    const unitH = screen.halfHeight / screen.distance
    const unitW = screen.halfWidth / screen.distance
    const h = HAND_DISTANCE * unitH
    const w = HAND_DISTANCE * unitW
    const rj = inGameMissionSettings
    const mW = Math.min(w * rj.size, h * 0.8)
    const mH = (mW * MISSION_H) / MISSION_W
    missions.forEach((m, i) => {
      const p = cameraPose(`mission:${m.id}`)
      if (intro) {
        const r = missionSettings
        const k = (r.distance / 8) * (unitH / Math.tan((19 * Math.PI) / 180))
        const dir = i === 0 ? 1 : -1
        const group = QUAT_GROUP.setFromEuler(EULER_TMP.set(r.rotation.x - pointer.y * r.mouse, r.rotation.y + pointer.x * r.mouse, r.rotation.z))
        const x = (i - 0.5) * (MISSION_W + r.gap) * k * r.scaleFactor
        const offset = i === 0 ? r.card1 : r.card2
        const dx = offset.x * k
        const dy = offset.y * k
        p.position.set(r.position.x * k, r.position.y * k, -r.distance).add(new Vector3(x + dx, dy, -Math.abs(x) * r.backOffset).applyQuaternion(group))
        p.quaternion.copy(group).multiply(QUAT_LOCAL.setFromEuler(EULER_TMP.set(0, dir * r.angles.y, -dir * r.angles.z)))
        p.scale = k * r.scaleFactor
      } else if (missionFocus === m.id) {
        const d = rj.focusDistance
        const k = (d / 8) * (unitH / Math.tan((19 * Math.PI) / 180))
        p.position.set(0, -0.04 * k, -d)
        p.quaternion.setFromEuler(EULER_TMP.set(-pointer.y * rj.focusMouse, pointer.x * rj.focusMouse * 1.3, 0))
        p.scale = rj.focusScale * k
      } else if (myZone) {
        // placed face up on the table (the viewer reads their own missions; the others lie face down), right of the board; converted into the camera's frame (the cards follow the camera)
        const hovered = hover === `mission:${m.id}`
        const rest = missionRestPose(myZone, i, m.id, true)
        if (hovered) rest.position.y += 0.18
        const placed = screen.local(rest)
        p.position.copy(placed.position)
        p.quaternion.copy(placed.quaternion)
        p.scale = placed.scale * (hovered ? 1.08 : 1)
      } else {
        const hovered = hover === `mission:${m.id}`
        const jaw = i === 0 ? rj.angles.card1 : rj.angles.card2
        const arm = -mW * 0.44
        const pivotX = w - mW * 0.03 + rj.position.x * w
        const pivotY = -h + mH * 0.55 + rj.position.y * h
        const x = pivotX + Math.cos(jaw) * arm
        const y = pivotY - Math.sin(jaw) * arm + (i === 0 ? mH * 0.16 : -mH * 0.08) + (hovered ? mH * rj.hoverLift : 0)
        p.position.set(
          x + (i === 0 ? rj.card1 : rj.card2).x * mW,
          y + (i === 0 ? rj.card1 : rj.card2).y * mW,
          -HAND_DISTANCE + 0.05 + (i === 0 ? 0 : 0.02),
        )
        p.quaternion.setFromEuler(EULER_TMP.set(0, 0, -jaw))
        p.scale = (mW / MISSION_W) * (hovered ? rj.hoverScale : 1)
      }
    })
  }

  const results = view.results
  const winnerCenters = useWinnerCenters(results?.winners ?? EMPTY, zones)

  const subtle = intro || !!missionFocus
  const targetColumn = it.selection && it.canPlay("table") ? (it.selection.role === "spy" ? "queen" : it.selection.family) : null
  const candidates = new Set(it.assassination?.candidates ?? [])
  const targetDomain = (playerId: string) => !!it.selection && !it.assassination && it.canPlay(playerId === meId ? "domain" : "opponentDomain")
  const playDomain = (playerId: string) => it.play({ zone: "domain", playerId })

  // A card of the hand can also be dragged onto where it goes: the lanes of the Queen's table and the domains are zones it is let go on, the same places a click after a pick plays it on
  const dropTargets: DropTarget[] = []
  if (playable) {
    if (it.canPlay("table"))
      for (const column of [...TABLE_FAMILIES, "queen"] as const)
        for (const level of ["up", "down"] as const) {
          const { at, width, depth } = laneArea(column, level === "up", STEP * LINE_SETTINGS.width)
          dropTargets.push({ id: `table:${column}:${level}`, shape: rectShape(at.x, at.z, width, depth, { yaw: at.yaw }) })
        }
    for (const j of view.players) {
      const seat = places.get(j.id)
      const zone = zones.get(j.id)
      if (!seat || !zone || !it.canPlay(j.id === meId ? "domain" : "opponentDomain")) continue
      const { at, width, depth } = seatHotspot(seat, zone.width)
      dropTargets.push({ id: `domain:${j.id}`, shape: rectShape(at.x, at.z, width, depth, { yaw: at.yaw }) })
    }
  }
  useDropZones(dropTargets)
  const drag = useHandDrag()
  const dropsOf = (card: { role: Role | null; family: Family | null }) => {
    const column = card.role === "spy" ? "queen" : card.family
    return dropTargets.map((t) => String(t.id)).filter((id) => !id.startsWith("table:") || id.startsWith(`table:${column}:`))
  }
  const dropped = (card: (typeof hand)[number], zoneId: string | number | null) => {
    if (typeof zoneId !== "string") return
    const [kind, a, b] = zoneId.split(":")
    if (kind === "table") it.play({ zone: "table", level: b === "up" ? "up" : "down" }, card)
    else if (kind === "domain" && a) it.play({ zone: "domain", playerId: zoneId.slice("domain:".length) }, card)
  }

  return (
    <>
      <EndingSettings />
      <LayoutSettings />
      <MatLines results={results ?? null} ending={ending} />
      <Playmat
        size={{ width: MAT_W, depth: MAT_D, radius: 0.07 }}
        picture={tex.mat}
        cloth={{ picture: tex.cloth, blend: "soft-light", strength: 0.8, tile: 2 }}
        desaturate={0.06}
        thickness={0.018}
        unroll={flow ? (held ? "rolled" : "unrolling") : "flat"}
        duration={settings.matDuration}
        roller={theme.surface}
        onUnrolled={() => setRolledOut(true)}
      />

      {[...board.values()].map(({ card, pose, playerId }) => {
        const candidate = candidates.has(card.id)
        // A domain that can be chosen is lit, and brighter under the pointer: the area over it takes the pointer, and says what is done to it
        const state: CardState = candidate ? "interactive" : playerId && targetDomain(playerId) ? effectiveState("interactive", touches[playerId] ?? NO_TOUCH) : "base"
        return (
          <Card
            key={card.id}
            id={card.id}
            target={pose}
            from={origins.get(card.id)}
            front={tex.face(card)}
            back={tex.back}
            size={CARD_SIZE}
            state={state}
            onArrive={isTold(card.role) ? () => roleLanded(card.id) : undefined}
            onPress={candidate ? () => it.eliminate(card.id) : undefined}
            ariaLabel={candidate ? `${catalog.words.youEliminate} ${nameOf(card)}` : undefined}
            onHover={playerId && it.assassination ? (over) => hoverGroup(`${playerId}:${groupKey(card)}`, over) : undefined}
          />
        )
      })}

      {visibleHand && meId && (
        <ScreenHand settings={HAND_SETTINGS}>
          {(screen) => (
            <Zone
              layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)}
              size={CARD_SIZE}
              cards={hand.map((card): ZoneCard => {
                const from = origins.get(card.id) ?? deal.get(card.id)
                return {
                  key: card.id,
                  id: card.id,
                  front: tex.face(card),
                  back: tex.back,
                  from: from ? screen.local(from) : undefined,
                  speed: 0.12,
                  state: card.id === selectionId ? "selected" : playable ? "interactive" : "base",
                  ariaLabel: playable ? `${catalog.words.youPlay} ${nameOf(card)}` : undefined,
                  // What the role does, told above the hand while the card is looked at or picked (the kit's card hint)
                  hint: card.role ? { title: catalog.roles[card.role].name, text: catalog.roles[card.role].effect, icon: catalog.roles[card.role].pictogramUrl } : null,
                  onHover: (over) => setHovered((v) => (over ? card.id : v === card.id ? null : v)),
                  onPress: playable ? () => it.select(card.id === selectionId ? null : card) : undefined,
                  // Dragged, it lies down on the table under the pointer, at the size of the cards there, and the places it may go light up as when it is picked
                  ...(playable ? drag({ key: card.id, local: screen.local, scale: CARD_SCALE, dropOn: dropsOf(card), onDragStart: () => it.select(card), onDrop: (target) => dropped(card, target) }) : {}),
                }
              })}
            />
          )}
        </ScreenHand>
      )}

      {/* The missions a player reads are held up in front of the camera, in a frame that follows it */}
      <ScreenHand settings={HAND_SETTINGS} onFrame={holdMissions}>
        {(screen) =>
          visibleMissions &&
          !ending &&
          missions.map((m: Mission) => (
            <Card
              key={m.id}
              id={`mission:${m.id}`}
              target={cameraPose(`mission:${m.id}`)}
              from={fromMissionOrigin(screen, m.id)}
              front={tex.mission(m)}
              back={tex.missionBack(m)}
              size={MISSION_SIZE}
              above
              shadow={false}
              speed={
                hover === `mission:${m.id}` && !missionFocus
                  ? inGameMissionSettings.hoverDuration
                  : intro || missionFocus
                    ? 0.24
                    : focusReturn === m.id
                      ? inGameMissionSettings.defocusDuration
                      : inGameMissionSettings.returnDuration
              }
              gloss={missionFocus === m.id}
              state={intro ? "base" : "interactive"}
              ariaLabel={catalog.missionTexts[m.id]}
              onHover={(over) => setHover(over ? `mission:${m.id}` : null)}
              onPress={() => onMission(m.id)}
            />
          ))
        }
      </ScreenHand>
      {visibleMissions &&
        !intro &&
        !ending &&
        missions.length > 0 &&
        view.players.map((j) => {
          const zone = zones.get(j.id)
          if (!zone || j.id === meId) return null
          const order = view.players.findIndex((x) => x.id === j.id)
          return [0, 1].map((k) => {
            const back = tex.missionBack(missions[k % missions.length]!)
            const origin = openingStep === "missions" ? { ...missionPilePose(Math.max(0, missionCount - 3 - (order * 2 + k))), delay: PACE_SETTINGS.othersMissionWait + (order * 2 + k) * PACE_SETTINGS.othersMissionStep } : undefined
            return <Card key={`mission-dos-${j.id}-${k}`} id={`mission-dos-${j.id}-${k}`} target={restPose(zone, j.id, k)} from={origin} front={back} back={back} size={MISSION_SIZE} shadow={false} />
          })
        })}
      {results && ending && (
        <>
          <FamilyResolution results={results} ending={ending} />
          <Counters view={view} results={results} ending={ending} zones={zones} />
          <PilePoints view={view} results={results} ending={ending} zones={zones} />
          {ending.spotlight &&
            winnerCenters.winnerZones.map((z, i) => (
              <Aura key={i} size={{ width: z.width, depth: z.depth }} frame={{ x: z.center.x, z: z.center.z, yaw: z.yaw }} y={0.016} strength={ENDING_SETTINGS.winnerStrength} look={WINNER_AURA} />
            ))}
          {view.players.map((j) => {
            const zone = zones.get(j.id)
            const list = j.id === meId ? missions : j.missions?.map(missionOf)
            if (!zone || !list) return null
            const r = results.players.find((x) => x.playerId === j.id)
            return list.map((m, k) => {
              const target = missionRestPose(zone, k, m.id, ending.missions)
              const result = r?.missions.find((x) => x.missionId === m.id)
              return (
                <group key={m.id}>
                  <Card id={`end-${m.id}`} target={target} front={tex.mission(m)} back={tex.missionBack(m)} size={MISSION_SIZE} speed={0.22} />
                  {ending.missions && result && <MissionSign done={result.done} points={result.points} position={[target.position.x, 0.12, target.position.z]} />}
                </group>
              )
            })
          })}
        </>
      )}
      <Veil active={subtle} opacity={missionFocus ? missionSettings.focusVeil : missionSettings.veil} fade={missionSettings.veilFade} color="#020b0d" />

      {transients.map((t) => (
        <Ephemeral key={t.id} item={t} tex={tex} onEnd={() => setTransients((l) => l.filter((x) => x.id !== t.id))} />
      ))}

      {told.map((one) => {
        const placed = board.get(one.id)
        return (
          <RoleWatch key={one.id} told={one} onLanded={() => roleLanded(one.id)} onEnd={() => setTold((all) => all.filter((g) => g.id !== one.id))}>
            {placed && <RoleMoment role={one.role} landed={one.landed} pose={placed.pose} picture={rolePictures[one.role]} />}
          </RoleWatch>
        )
      })}

      {/* The two piles: the missions that are dealt, left of the mat, until they are all dealt, and the draw pile at its right. They come in from above when the mat is out, and are simply there when a table is opened or reloaded */}
      {piled && missionsToDeal && missions.length > 0 && (
        <Pile
          frame={{ x: MISSION_PILE.x, z: MISSION_PILE.z }}
          count={missionCount}
          size={MISSION_SIZE}
          back={tex.missionBack(missions[0]!)}
          scale={MISSION_SCALE}
          step={MISSION_PILE.spacing}
          label={false}
          enter={flow ? PILE_ENTRY(MISSION_PILE.x, MISSION_PILE.z, MISSION_SCALE) : undefined}
          stagger={0.05}
        />
      )}
      {piled && (
        <Pile
          frame={{ x: DRAW_PILE.x, z: DRAW_PILE.z }}
          count={view.deckCount}
          size={CARD_SIZE}
          back={tex.back}
          scale={CARD_SCALE}
          limit={60}
          step={LAYOUT_SETTINGS.deckSpacing}
          lean="pioche"
          leanAmplitude={0.04}
          enter={flow ? PILE_ENTRY(DRAW_PILE.x, DRAW_PILE.z, CARD_SCALE) : undefined}
          stagger={0.015}
        />
      )}

      {/* Every player is a line along the axis of their seat, turned as their name is, from the middle of the table outward: the plate (the name), the domain and the hand. The hands of the others are a small fan of backs, a card played leaves from its left end and a card drawn comes in at its right end; the viewer's is held on the screen */}
      {view.players.map((j, order) => {
        const seat = places.get(j.id)
        if (!seat) return null
        return (
          <group key={j.id}>
            <PlayerSeat id={j.id} frame={seat.frame} above={seatBox(seat)} font={LETTERING_FONT} />
            {!seat.viewer && (
              <HeldHand
                count={openingStep === "unroll" ? 0 : j.handCount}
                frame={heldFrame(seat)}
                layout={(n) => heldLayout(n, seat)}
                size={CARD_SIZE}
                back={tex.back}
                enter={openingStep === "deal" ? { ...deckTopPose(view.deckCount + 3), delay: PACE_SETTINGS.dealWait + order * settings.dealStep } : deckTopPose(view.deckCount + 1)}
                shadow={HELD_SHADOW}
              />
            )}
          </group>
        )
      })}

      {/* The lanes the picked card can be played along on the Queen's table: the light above the mat, the disgrace below it, pressed where the cards lie */}
      {targetColumn &&
        (["up", "down"] as const).map((level) => (
          <Lane
            key={level}
            column={targetColumn}
            light={level === "up"}
            ariaLabel={[catalog.words.youPlay, catalog.words.zoneTable, catalog.statusWords[level === "up" ? "light" : "disgrace"][0]].filter(Boolean).join(" ")}
            onPress={() => it.play({ zone: "table", level })}
          />
        ))}

      {/* An assassin that was played may eliminate a card, or nobody: a button, since nobody is no object on the table. The count of the points can be skipped, by the same one, until the camera turns to the winners: they never meet */}
      {it.assassination && (
        <FloorButton at={BUTTON_PAD.at} width={BUTTON_PAD.width} depth={BUTTON_PAD.depth} label={catalog.words.noAssassination} tone="neutral" disabled={it.sending} onPress={() => it.eliminate(null)} />
      )}
      {ending && !ending.spotlight && <FloorButton at={BUTTON_PAD.at} width={BUTTON_PAD.width} depth={BUTTON_PAD.depth} label={catalog.words.skip} tone="neutral" onPress={onSkip} />}

      {/* A domain is chosen by pressing it, its cards and the plate over it: an invisible area, and the clean light of a zone that can be chosen (`ZoneGlow` of the kit) round the domain's cards alone, whether it holds cards or not: the cards' own light is too faint to say where a card may go */}
      {view.players.map((j) => {
        const seat = places.get(j.id)
        const zone = zones.get(j.id)
        if (!seat || !zone || !targetDomain(j.id)) return null
        const area = seatHotspot(seat, zone.width)
        return (
          <group key={j.id}>
            <ZoneGlow {...domainGlow(zone)} state={effectiveState("interactive", touches[j.id] ?? NO_TOUCH)} />
            <Hotspot
              {...area}
              ariaLabel={`${catalog.words.youPlay} ${j.id === meId ? catalog.words.zoneYours : nickname(j.id)}`}
              onPress={() => playDomain(j.id)}
              onTouch={(touch) => touchOf(j.id, touch)}
            />
          </group>
        )
      })}
    </>
  )
}

export default function Scene3D(props: {
  openingStep: OpeningStep
  missionFocus: string | null
  onMission: (id: string) => void
  onEmpty: () => void
  onReady: () => void
  /** The start screen is up: the opening (camera entrance, mat, deal) waits for it to go */
  held: boolean
  /** Called once when the pictures are in */
  onLoaded: () => void
  /** How far the scene is loaded, 0 to 1 */
  onProgress: (progress: number) => void
  ending: EndingState | null
  /** Skips the end of the game: the sequence jumps to its last step */
  onSkip: () => void
  settings: OpeningSettings
}) {
  // The table: the teal of the back of the courtiers, dark, with the lozenges of the back, empty, and a very small star of the back where their lines cross, tone on tone
  const { catalog, view } = useCourtisans()
  const back = useMatPicture(catalog.courtierBackUrl)
  const viewport = useDeferredValue(useViewport())
  const camera = useMemo(() => cameraFor(view.players.length, viewport), [view.players.length, viewport])
  const surface = useMemo(
    () => gameCloth("#00282b", [{ kind: "lattice", line: "#345558", diamonds: 4, width: 1.5, opacity: 0.3 }, back && { kind: "motif", picture: back, line: "#345558", ink: "light", levels: [110, 180], crop: [156 / 472, 344 / 890, 160 / 472, 160 / 890], across: 4, rows: 8, offset: [-0.5, -0.5], scale: 0.18, opacity: 0.35 }], "velvet"),
    [back],
  )
  return (
    <Table celebration={CELEBRATION} camera={camera} intro={INTRO} playIntro={props.openingStep === "unroll"} ambience={LIGHT} surface={surface} vignette={TABLE_VIGNETTE} lights held={props.held} onEmptyPress={props.onEmpty}>
      <World
        openingStep={props.openingStep}
        missionFocus={props.missionFocus}
        onMission={props.onMission}
        onReady={props.onReady}
        held={props.held}
        onLoaded={props.onLoaded}
        onProgress={props.onProgress}
        ending={props.ending}
        onSkip={props.onSkip}
        settings={props.settings}
      />
    </Table>
  )
}
