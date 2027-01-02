"use client"

import { useDebugRequested, useDebugTools } from "@pbgo/core/components/game/debug-controls"
import { TABLE_CANVAS_ID } from "@pbgo/core/lib/photo"
import { RailContext } from "@pbgo/core/lib/use-rail"
import { startRoundMoment, usePlayHeld } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { Canvas, useThree } from "@react-three/fiber"
import { lazy, type ReactNode, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Ambience } from "../ambience/ambience"
import { useFramedTable } from "./framed"
import { RoundContext } from "./round-context"
import type { Ambience as AmbienceSettings } from "../ambience/settings"
import { HOUSE_LIGHT } from "../ambience/table-lights"
import { CAMERA_INTRO, type CameraIntro, type CameraSettings } from "./camera"
import { openingIntro } from "../transitions/opening"
import { OpeningProvider } from "../transitions/opening-clock"
import { noteMissedPress } from "../card/missed-press"
import { DragContext } from "../drag/context"
import { PlateScaleContext } from "../seat/plate-scale"
import { DRAG_SETTINGS } from "../drag/settings"
import { createDragStore } from "../drag/store"
import { CameraRig } from "./camera-rig"
import { FRAME_BUDGET } from "./frame-budget"
import { GraphicsGuard } from "./graphics-guard"
import { Lights, type LightsProps } from "./lights"
import { CameraSettingsContext } from "./eye"
import { createPoseMemory } from "./memory"
import { PoseMemoryContext } from "./memory-context"
import { Sweep } from "./sweep"
import { GameEnd, MomentsProvider, type TableCelebration } from "../transitions/moments"
import type { Pose } from "../pose"
import { ReplayMask } from "./replay-mask"
import { SharePhoto } from "./share-photo"
import { Surface, type SurfaceProps } from "./surface"
import type { Vignette } from "./table-vignette"

export type { Vignette } from "./table-vignette"

/** The debug tools of the table, a chunk of their own: fetched only while the debug panel is open, which it never is on the production deployment */
const TableDebug = lazy(() => import("../debug/table-debug"))

export type TableProps = {
  /** DOM id of the canvas's wrapper (default `TABLE_CANVAS_ID`) */
  id?: string
  /** Where the camera looks at the table from. Read on every frame, so a game can change it live */
  camera: CameraSettings
  /** The camera's entrance (default `CAMERA_INTRO`) */
  intro?: CameraIntro
  /** Plays the entrance (default true): false holds the camera on its settings. A visitor who asks for reduced motion never sees it */
  playIntro?: boolean
  /** The table the cards lie on, which has no end: its colour, and a picture that repeats over it. Required: the canvas is never transparent, so the page behind it never shows through, and the table is never an oval or a rectangle */
  surface: SurfaceProps
  /** The lights: true for the defaults. A table of flat materials needs none */
  lights?: boolean | LightsProps
  /** How close the camera sees (default 0.1). Read once, when the canvas is created */
  near?: number
  /** How far the camera sees (default 300). Read once, when the canvas is created */
  far?: number
  /** The entrance waits (default false): the camera stands at the first frame of it until this turns false, and plays it from there. For a table drawn behind the start screen of a game, whose opening begins when the screen goes. A visitor who asks for reduced motion has no entrance to wait for */
  held?: boolean
  /** Called once, when the table is drawn with everything its children waited for: the pictures and models they suspend on (`useTexture`, `useLoader`). What a game loads without suspending it reports itself */
  onLoaded?: () => void
  /** A press on the table where nothing answers, for a board that lets go of what is picked when the visitor presses elsewhere. A plane under everything takes it, so what lies on the table and takes its own press (a card, a zone, a button) keeps it: only the empty table is left */
  onEmptyPress?: () => void
  /**
   * How big the plates of the players are drawn, against the kit's own (default 1): `plateScale(camera, reference)`, which gives a plate the size on the screen that it has at the game's table of six, whatever the number of players. Every `Seat` of the table follows it, on top
   * of the settings it is given
   */
  plates?: number
  /** A vignette of the table: the table darkens evenly toward the edges of the window, in an ellipse of the window's shape, whatever the camera looks at; laid on the table itself, under the cards, which keep their light (`vignetteTable`). Absent: the one of every table (`TABLE_VIGNETTE`); null: none */
  vignette?: Vignette | null
  /**
   * Where the cards that leave the table for good go (the cards of a round, when the next one is dealt): the board's draw pile or discard, as a pose in the world, the way a card lies there. They fly there together and are gone (`Sweep`), where
   * without it they vanish where they were. A card that changes place (it leaves and a card with its id comes) is not swept: it flies to its new place
   */
  sweepTo?: Pose | null
  /**
   * The round the board shows (its number, or anything that changes with it): when it changes, the cards that left their places together end the round. They gather in the middle, square up into a pack that goes to the draw pile, and
   * the next deal waits for it and for a breath (`TRANSITIONS.roundEnd`). Absent: a round ends with no pack
   */
  round?: string | number
  /** Where the cards of a round come together when it ends, on the table (default: its middle, 0, 0): for a table whose play area lies elsewhere */
  gatherAt?: { x: number; z: number }
  /** What falls on the winners at the end of the game, and in which colours (default: confetti in the colours of the players' seats; `GameEnd`) */
  celebration?: TableCelebration
  /**
   * The light of the place the game is played in and what floats in its air (`AMBIENCES`). The rays in the air go on a device that cannot keep up. Absent: the lamp of the house
   * (`HOUSE_LIGHT`), so that no table is flat; null: none, for a table that is lit another way
   */
  ambience?: AmbienceSettings | null
  /** What lies on the table: cards, seats */
  children: ReactNode
}

/** The density under which the rays of an ambience are left out: the first step down, which only a slow device takes (`FRAME_BUDGET`) */
const RAYS_DENSITY = FRAME_BUDGET.steps[0]

/** The vignette of a game's table (the owner's, 2026-12-13; 2026-12-14: on the table itself, under the cards, even all round the window and not harsh) */
export const TABLE_VIGNETTE: Vignette = { strength: 0.6, reach: 0.25 }

/** The CSS gradient of a vignette: clear in the middle, `color` at `strength` in the corners, in an ellipse the shape of the window */
export function vignetteGradient({ strength = 0.55, reach = 0.45, color = "#000000" }: Vignette): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const at = (alpha: number) => `rgba(${r},${g},${b},${Math.round(alpha * 1000) / 1000})`
  const start = Math.round(reach * 100)
  const middle = Math.round((reach + (1 - reach) * 0.55) * 100)
  return `radial-gradient(ellipse farthest-corner at 50% 50%, ${at(0)} ${start}%, ${at(strength * 0.45)} ${middle}%, ${at(strength)} 100%)`
}

/** A plane under everything, as wide as the table is to the eye, that takes the press nothing above it took. It draws nothing */
/** Under everything: takes the presses that nothing above kept (a card that can be chosen stops its own), notes them for the cards that can be chosen (`noteMissedPress`) and hands them to the board's `onEmptyPress` */
function EmptyPress({ onPress }: { onPress?: () => void }) {
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position-y={-0.01}
      onClick={(e) => {
        // The release that ends a drag is no press of the empty table: the things picked stay picked
        if (e.delta > DRAG_SETTINGS.threshold) return
        noteMissedPress()
        onPress?.()
      }}
    >
      <planeGeometry args={[400, 400]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/** The canvas takes no pointer while nobody may play (the opening, a round put away, a deal): nothing lights up under it, nothing can be pressed or picked up */
function PlayGate() {
  const held = usePlayHeld()
  const setEvents = useThree((three) => three.setEvents)
  useEffect(() => setEvents({ enabled: !held }), [held, setEvents])
  return null
}

/** The most seconds a new round waits for the table to say whether the cards of the last one gather */
const ROUND_NOTICE = 0.5

/** Mounts once everything beside it in the `Suspense` boundary is in, which is when the table is loaded */
function Loaded({ onLoaded }: { onLoaded?: () => void }) {
  const reported = useRef(false)
  useEffect(() => {
    if (reported.current) return
    reported.current = true
    onLoaded?.()
  }, [onLoaded])
  return null
}

/**
 * The table every game plays on: a canvas with the camera, an endless surface, the lights and the share photo, the memory that lets a card which changes place fly from where it was, and the zones that what is dragged is let go on. Cards and everything else go inside.
 * While the debug panel is open it also holds the tools of the table (`debug/table-debug.tsx`): the folders for what it owns, helpers drawn over it, an inspector and a slow motion.
 */
export function Table({ id = TABLE_CANVAS_ID, camera, intro, playIntro, surface, lights, near = 0.1, far = 300, held = false, onLoaded, onEmptyPress, plates = 1, vignette = TABLE_VIGNETTE, sweepTo = null, round, gatherAt, celebration: ownCelebration, ambience: ownAmbience = HOUSE_LIGHT, children }: TableProps) {
  const framed = useFramedTable()
  // The column of information at the right of a game's screen: the board is centred beside it, and the table goes on under it
  const rail = useContext(RailContext)
  const ambience = framed.ambience === undefined ? ownAmbience : framed.ambience
  const celebration = framed.celebration ? { ...ownCelebration, ...framed.celebration } : ownCelebration
  // Made out here: React context does not cross into the canvas, so the provider sits inside it
  const memory = useMemo(() => createPoseMemory(), [])
  // The zones the things of this table are let go on, and the drag that is going on over them
  const drag = useMemo(() => createDragStore(), [])
  // The entrance zooms and turns the whole view, so reduced motion always wins over the game
  const reduced = usePrefersReducedMotion()
  // A new round: the cards of the last one may be about to gather (`Sweep` says so on its next frame, and for how long), so what says whose turn it is waits from this very draw
  const lastRound = useRef(round)
  useLayoutEffect(() => {
    if (round !== undefined && lastRound.current !== undefined && round !== lastRound.current && !reduced) startRoundMoment(ROUND_NOTICE)
    lastRound.current = round
  }, [round, reduced])
  useEffect(() => () => startRoundMoment(0), [])
  // Loads the panel's tools when they are asked for (and listens to Shift+D); the panel itself is the board's `DebugSlot`. Both do nothing on the production deployment
  useDebugTools()
  const debugging = useDebugRequested()
  // A table drawn behind the start screen opens when it goes: the camera comes in the way of the opening of the kit (`TRANSITIONS.opening`), unless the board gives its own entrance
  const [opens] = useState(() => held)
  const entrance = intro ?? (opens ? openingIntro() : CAMERA_INTRO)
  // The camera the table shows: the board's, which the end of the game moves toward the winners (`GameEnd`)
  const [live] = useState(() => ({ current: { ...camera } }))
  // A canvas that lost its graphics for good is replaced by a new one (`GraphicsGuard`), which draws the table as it is: no entrance the second time. The density goes down on a device that cannot keep up, where that makes it faster
  const [redrawn, setRedrawn] = useState(0)
  const [density, setDensity] = useState<number>(FRAME_BUDGET.steps[0])
  const redraw = useCallback(() => setRedrawn((n) => n + 1), [])

  const canvas = (
    <Canvas key={redrawn} id={id} style={{ background: surface.color }} gl={{ preserveDrawingBuffer: true }} dpr={[1, density]} resize={{ offsetSize: true }} camera={{ fov: camera.fov, near, far }}>
      {/* Outside the Suspense: the table is there from the first frame, before any texture has loaded */}
      <Surface {...surface} vignette={vignette ?? undefined} camera={camera} />
      <EmptyPress onPress={onEmptyPress} />
      <PlayGate />
      {ambience && <Ambience ambience={ambience} rays={density >= RAYS_DENSITY} />}
      <ReplayMask />
      <GraphicsGuard onLost={redraw} onDensity={setDensity} />
      <MomentsProvider>
        <PoseMemoryContext.Provider value={memory}>
          <DragContext.Provider value={drag}>
            <Suspense fallback={null}>
              <GameEnd live={live} base={camera} celebration={celebration} />
              <CameraRig settings={live.current} intro={entrance} playIntro={(playIntro ?? true) && !reduced && redrawn === 0} held={held} rail={rail} />
              {lights && <Lights {...(lights === true ? {} : lights)} />}
              <SharePhoto settings={camera} />
              <OpeningProvider held={held}>
                <RailContext.Provider value={rail}>
                  <CameraSettingsContext.Provider value={camera}>
                    <PlateScaleContext.Provider value={plates}>
                      <RoundContext.Provider value={round}>{children}</RoundContext.Provider>
                    </PlateScaleContext.Provider>
                  </CameraSettingsContext.Provider>
                </RailContext.Provider>
              </OpeningProvider>
              <Sweep to={sweepTo} round={round} middle={gatherAt} />
              {debugging && (
                <Suspense fallback={null}>
                  <TableDebug camera={camera} intro={entrance} lights={lights} surface={surface} />
                </Suspense>
              )}
              <Loaded onLoaded={onLoaded} />
            </Suspense>
          </DragContext.Provider>
        </PoseMemoryContext.Provider>
      </MomentsProvider>
    </Canvas>
  )
  return canvas
}
