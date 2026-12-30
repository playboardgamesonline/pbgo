"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useCursor } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { type ReactElement, useEffect, useMemo, useRef, useState } from "react"
import { CanvasTexture, type Group, type MeshBasicMaterial, SRGBColorSpace, type Texture } from "three"
import { useLettering } from "../lettering"
import { TableText } from "../seat/table-text"
import { fitLabel, liftTarget, mix, roundLines, stepLift } from "./lift"
import { useStandIn } from "./stand-in"
import { type FloorTone, toneColour, useFloorTones } from "./tones"

/** Icons drawn by an `IconButton`: the path data of a 24 by 24 grid, stroked, in the style of the platform's icons (Lucide). A game may give its own the same way */
export const TABLE_ICONS = {
  /** A turn of the cards: an arrow going round, clockwise */
  rotate: ["M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", "M21 3v5h-5"],
  /** Passing one's turn: a cross */
  pass: ["M18 6 6 18", "m6 6 12 12"],
  /** Staying, taking no more cards: an open hand held up, the hand a player shows to stop (Lucide's `hand`; Flip 7's Stay is «Stop» in French) */
  stay: [
    "M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2",
    "M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2",
    "M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8",
    "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15",
  ],
} as const satisfies Record<string, readonly string[]>

/** The room a word has, as shares of the button: one line, or two for a few words */
const WORD = { room: 0.76, height: 0.34, /** Of each of two lines, and how far apart their middles are, in heights of a letter */ half: 0.27, pitch: 1.02, /** How wide a letter of a condensed title font is, in heights: a wider font is held by the room */ letter: 0.46 }
/** How large a picture is drawn, as a share of the button */
const PICTURE = 0.68

export type IconButtonProps = {
  /** Where its middle lies, in the plane it is put in (it lies flat, facing up, like a floor button) */
  at: { x: number; z: number }
  /** Its diameter, in world units */
  size: number
  /** The icon: the path data of a 24 by 24 grid, stroked (`TABLE_ICONS`) */
  icon: readonly string[]
  /** A square picture of the game, cut out, in place of the icon, in its own colours, over the same faint disc */
  picture?: Texture | null
  /** A short word in place of the icon, in the lettering of the table, over the same faint disc (READY, PLAY), or two or three in two lines (END / TURN) */
  word?: string
  /** The faint disc is white, like frosted glass, rather than dark: for a table that is dark itself */
  pale?: boolean
  /** What a screen reader says and what the keyboard focus lands on: the icon has no words */
  ariaLabel: string
  onPress?: () => void
  disabled?: boolean
  /** The colour of the icon, from the game's theme (`neutral`, the default, or `primary`) */
  tone?: FloorTone
  /** It breathes, a little larger and back, for something that waits for the viewer (a vote) */
  lit?: boolean
  /** How far the area that takes the press goes past the disc, as a share of its diameter (default 1: the disc itself), for a button that is small on a phone */
  reach?: number
}

/** The icon's picture: white strokes on a clear square, tinted by the material */
function iconTexture(paths: readonly string[]): CanvasTexture | null {
  if (typeof document === "undefined") return null
  const px = 128
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = px
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.scale(px / 24, px / 24)
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 1.6
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  for (const d of paths) ctx.stroke(new Path2D(d))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * A round button with an icon and no words, for an action with no object that a glyph says better than a label (turn the hand). At rest it is the icon alone over a faint disc; under the pointer or the keyboard focus the disc and the icon brighten and the
 * button grows a little; pressed, it sinks. No rim and no glow: a quiet control beside the hand, with a cut-out `picture` of the game or a `word` in place of the icon if asked. Like a `FloorButton` it lies flat in its plane and has a hidden keyboard stand-in that says `ariaLabel`.
 */
export function IconButton({ at, size, icon, picture, word, pale = false, ariaLabel, onPress, disabled = false, tone = "neutral", lit = false, reach = 1 }: IconButtonProps): ReactElement {
  const tones = useFloorTones()
  const letters = useLettering()
  const reduced = usePrefersReducedMotion()
  const pressable = !!onPress && !disabled
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const root = useRef<Group>(null)
  const focused = useStandIn({ pressable, name: ariaLabel, onPress, anchor: root, onTable: true })
  useCursor(hovered && pressable)
  const target = liftTarget({ hovered: pressable && hovered, focused: pressable && focused, pressed: false, disabled })
  const texture = useMemo(() => iconTexture(icon), [icon])
  useEffect(() => () => texture?.dispose(), [texture])

  const lines = word ? roundLines(word) : []
  const two = lines.length > 1
  const room = size * WORD.room
  const height = two ? Math.min(size * WORD.half, ...lines.map((line) => room / (Array.from(line).length * WORD.letter))) : fitLabel(lines[0] ?? "", room, size * WORD.height)
  const colour = toneColour(tone, tones)
  const glyph = mix(colour, "#ffffff", 0.85)
  const lift = useRef(0)
  const scale = useRef<Group>(null)
  const disc = useRef<MeshBasicMaterial>(null)
  const mark = useRef<MeshBasicMaterial>(null)
  const dim = disabled ? 0.4 : 1
  const paint = (value: number, breath = 0) => {
    if (disc.current) disc.current.opacity = (pale ? 0.17 + 0.12 * value : 0.14 + 0.14 * value) * dim
    if (mark.current) mark.current.opacity = (picture ? 1 : 0.72 + 0.28 * value) * dim
    if (scale.current) scale.current.scale.setScalar((1 + 0.06 * value + 0.05 * breath) * (pressable && pressed ? 0.94 : 1))
  }
  useFrame(({ clock }, dt) => {
    const next = stepLift(lift.current, target, dt, reduced)
    lift.current = next
    paint(next, lit && !reduced ? 0.5 - 0.5 * Math.cos(clock.elapsedTime * 3.4) : 0)
  })
  useEffect(() => paint(lift.current))

  return (
    <group ref={root} position={[at.x, 0, at.z]}>
      <group ref={scale}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.008} renderOrder={-0.5} raycast={() => null}>
          <circleGeometry args={[size / 2, 48]} />
          <meshBasicMaterial ref={disc} color={pale ? "#ffffff" : mix(colour, "#000000", 0.8)} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        {lines.map((line, i) => (
          <TableText key={i} text={line} style={{ color: glyph, weight: letters.weight }} height={height} position={[0, 0.03, (i - (lines.length - 1) / 2) * height * WORD.pitch]} font={letters.display} opacity={dim} capsCentred={two} maxWidth={two ? room : undefined} layer={6} />
        ))}
        {!word && (picture ?? texture) && (
          <mesh rotation-x={-Math.PI / 2} position-y={0.03} renderOrder={6} raycast={() => null}>
            <planeGeometry args={picture ? [size * PICTURE, size * PICTURE] : [size * 0.56, size * 0.56]} />
            <meshBasicMaterial ref={mark} key={picture ? "picture" : "icon"} map={picture ?? texture} color={picture ? "#ffffff" : glyph} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        )}
      </group>
      {pressable && (
        <mesh
          rotation-x={-Math.PI / 2}
          position-y={0.02}
          onClick={(e) => {
            e.stopPropagation()
            onPress()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => {
            setHovered(false)
            setPressed(false)
          }}
          onPointerDown={(e) => {
            e.stopPropagation()
            setPressed(true)
          }}
          onPointerUp={() => setPressed(false)}
        >
          <circleGeometry args={[(size / 2) * reach, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}
