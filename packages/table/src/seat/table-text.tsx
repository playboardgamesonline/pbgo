"use client"

import { useCursor } from "@react-three/drei"
import { type ThreeEvent, useFrame } from "@react-three/fiber"
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { CanvasTexture, type MeshBasicMaterial, SRGBColorSpace } from "three"
import { NOT_PERSONAL, PERSONAL } from "../table/replay-regions"
import { fitScale, LINE_PITCH, TEXT_PX } from "./text-px"
import { widest, wrapText } from "./text-wrap"

/** The font of the lettering on the table unless a game gives its own */
export const TABLE_FONT = 'ui-rounded, "Avenir Next", "Nunito", system-ui, sans-serif'
const SIZE = 140

/** How a lettering is dressed: its colour, then the effects painted around it. `shadow` is `colour|blur|offset`. */
export type TextStyle = {
  color: string
  outline?: string
  glow?: string
  spacing?: string
  weight?: number
  bloom?: string
  holo?: boolean
  relief?: string
  aura?: string
  shadow?: string
  /** A line through the lettering, in its colour: a name that is struck out */
  strike?: boolean
}

/** A canvas context that measures lettering the way it is painted: `SIZE` pixels high, in the style's weight and spacing */
function measuring(style: Pick<TextStyle, "weight" | "spacing">, font: string) {
  const context = document.createElement("canvas").getContext("2d")!
  context.font = `${style.weight ?? 900} ${SIZE}px ${font}`
  context.letterSpacing = style.spacing ?? "0px"
  return context
}

/**
 * Paints a lettering on a canvas and makes a texture of it: the texture, its aspect ratio, the scale that turns a `height` into the plane's height, the width of the text alone (of its widest line), in canvas pixels (`TEXT_PX` of them make a `height`), how far below the canvas centre the middle of the font's capitals lies (`capShift`, in the same pixels) and the lines it is painted in.
 * `TableText` draws it on a plane; a block that tints the lettering itself, as the action label does, paints it white and colours the material.
 * The text is one line unless it is given a `room`, the most width a line takes in canvas pixels: a text wider than that is broken at its spaces (`wrapText`) and its lines hang centred one under the other, at the same size, a `LINE_PITCH` apart. A lettering that must not grow wider than its room wraps instead of shrinking, so that every one of them is the size it was asked for.
 */
export function paintText(text: string, style: TextStyle, font: string, room?: number) {
  const measure = measuring(style, font)
  const margin = style.bloom || style.aura ? 110 : 60
  const widthOf = (line: string) => measure.measureText(line).width
  const lines = room === undefined ? [text] : wrapText(text, widthOf, room)
  const textWidth = widest(lines, widthOf)
  const pitch = TEXT_PX * LINE_PITCH
  // the capitals are not centred on the em-box's middle, which is where the text is anchored, in every font: this is how far below the canvas centre their own middle lies
  measure.textBaseline = "middle"
  const capitals = measure.measureText("H")
  const capShift = (capitals.actualBoundingBoxDescent - capitals.actualBoundingBoxAscent) / 2
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(textWidth + margin * 2)
  canvas.height = Math.ceil(SIZE * 1.35 + margin + pitch * (lines.length - 1))
  const ctx = canvas.getContext("2d")!
  ctx.font = measure.font
  ctx.letterSpacing = measure.letterSpacing
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.lineJoin = "round"
  const x = canvas.width / 2
  const y = canvas.height / 2
  // the lines hang centred on the canvas, one pitch apart, and every effect is painted for each of them
  const each = (paint: (line: string, lineY: number) => void) => lines.forEach((line, i) => paint(line, y + (i - (lines.length - 1) / 2) * pitch))
  if (style.glow) {
    ctx.shadowColor = style.glow
    ctx.shadowBlur = 45
  }
  if (style.outline) {
    ctx.lineWidth = 24
    ctx.strokeStyle = style.outline
    each((line, lineY) => ctx.strokeText(line, x, lineY))
  }
  ctx.shadowBlur = 0
  if (style.bloom) {
    ctx.shadowColor = style.bloom
    ctx.fillStyle = style.bloom
    for (const [blur, alpha] of [
      [70, 0.55],
      [34, 0.6],
      [12, 0.7],
    ] as const) {
      ctx.globalAlpha = alpha
      ctx.shadowBlur = blur
      each((line, lineY) => ctx.fillText(line, x, lineY))
    }
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  }
  if (style.aura) {
    ctx.shadowColor = style.aura
    ctx.shadowBlur = 55
    ctx.fillStyle = style.aura
    ctx.globalAlpha = 0.45
    each((line, lineY) => ctx.fillText(line, x, lineY + 6))
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  }
  if (style.relief) {
    ctx.fillStyle = style.relief
    for (let k = 9; k >= 1; k--) each((line, lineY) => ctx.fillText(line, x + k * 0.35, lineY + k))
    ctx.shadowColor = "rgba(0,0,0,0.35)"
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 8
    each((line, lineY) => ctx.fillText(line, x, lineY + 10))
    ctx.shadowColor = "transparent"
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
  }
  if (style.shadow) {
    const [shadowTint, blur, offset] = style.shadow.split("|")
    ctx.shadowColor = shadowTint!
    ctx.shadowBlur = Number(blur)
    ctx.shadowOffsetY = Number(offset)
  }
  ctx.fillStyle = style.color
  each((line, lineY) => ctx.fillText(line, x, lineY))
  ctx.shadowColor = "transparent"
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  if (style.strike) each((line, lineY) => ctx.fillRect(x - widthOf(line) / 2, lineY + SIZE * 0.03, widthOf(line), SIZE * 0.07))
  if (style.relief) {
    const gloss = ctx.createLinearGradient(0, y - SIZE * 0.5, 0, y + SIZE * 0.2)
    gloss.addColorStop(0, "rgba(255,255,255,0.35)")
    gloss.addColorStop(1, "rgba(255,255,255,0)")
    ctx.globalCompositeOperation = "source-atop"
    ctx.fillStyle = gloss
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = "source-over"
  }
  if (style.holo) {
    ctx.globalCompositeOperation = "destination-out"
    ctx.fillStyle = "rgba(0,0,0,0.28)"
    for (let ly = 0; ly < canvas.height; ly += 7) ctx.fillRect(0, ly, canvas.width, 2)
    ctx.globalCompositeOperation = "source-over"
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { texture, ratio: canvas.width / canvas.height, scale: canvas.height / TEXT_PX, textWidth, capShift: Number.isFinite(capShift) ? capShift : 0, lines }
}

/** Whether `font` has loaded: a lettering is painted again when it has, so it never stays in the fallback's letters */
export function useFontReady(font: string) {
  const [fontReady, setFontReady] = useState(false)
  useEffect(() => {
    let active = true
    Promise.resolve(document.fonts?.load(`900 ${SIZE}px ${font}`))
      .catch(() => null)
      .then(() => active && setFontReady(true))
    return () => {
      active = false
    }
  }, [font])
  return fontReady
}

/**
 * How wide the lettering that `TableText` draws for these props is, in world units, for a block that places things by the width of a text, as a plate does (the avatar before the name, the tokens after it, the whole centred). It measures the text the way `TableText` paints
 * it and shrinks it by `maxWidth` the same way, so the two agree to the pixel, and it measures again once the font has loaded, as the lettering is painted again. An empty text is 0 wide.
 */
export function useTextWidth(text: string, style: Pick<TextStyle, "weight" | "spacing">, height: number, font: string, maxWidth?: number): number {
  const fontReady = useFontReady(font)
  const { weight, spacing } = style
  return useMemo(
    () => {
      if (text === "") return 0
      const pixels = measuring({ weight, spacing }, font).measureText(text).width
      return (pixels * height * fitScale(pixels, height, maxWidth)) / TEXT_PX
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the font having loaded is what makes the same text measure differently
    [text, weight, spacing, height, font, maxWidth, fontReady],
  )
}

/**
 * Lettering lying on the table: the text is painted on a canvas and laid on a plane, then drawn again when the text, the style or the font changes.
 * `height` is the lettering's size in world units; the plane is a little larger so the effects fit.
 */
export function TableText({
  text,
  style,
  height,
  position,
  yaw = 0,
  font = TABLE_FONT,
  opacity = 1,
  onClick,
  onHover,
  layer = 0,
  maxWidth,
  capsCentred = false,
  personal = false,
  children,
  trailing,
}: {
  text: string
  style: TextStyle
  height: number
  position: [number, number, number]
  yaw?: number
  /** The CSS font of the lettering; default `TABLE_FONT` */
  font?: string
  /** How opaque the lettering is, 0 to 1 */
  opacity?: number
  onClick?: () => void
  onHover?: (hovered: boolean) => void
  layer?: number
  /** The widest the lettering may be, in world units: a text that is wider shrinks, with its proportions, to be this wide. What sits before and after it follows its edges. No limit by default */
  maxWidth?: number
  /** The capital letters are centred on `position` instead of the middle of the font's own box, which sits higher or lower from one font to the next: lettering beside an avatar, or lines of lettering one under the other, stand level whichever font draws them. Off by default: the text is anchored on the font's middle */
  capsCentred?: boolean
  /** The lettering says who somebody is (a nickname): the session replays paint it black (`ReplayMask`) */
  personal?: boolean
  /** What sits before the text, in a frame whose origin is the text's left edge (x grows to the right: `-0.2` is just left of the first letter) */
  children?: ReactNode
  /** What sits after the text, in a frame whose origin is the text's right edge (`0.2` is just right of the last letter) */
  trailing?: ReactNode
}) {
  const fontReady = useFontReady(font)
  const { color, outline, glow, spacing, weight, bloom, holo, relief, aura, shadow, strike } = style
  const { texture, ratio, scale, textWidth, capShift } = useMemo(
    () => paintText(text, { color, outline, glow, spacing, weight, bloom, holo, relief, aura, shadow, strike }, font),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, color, outline, glow, spacing, weight, bloom, holo, relief, aura, shadow, strike, font, fontReady],
  )
  useEffect(() => () => texture.dispose(), [texture])
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && !!onClick)
  // a text that is wider than its room is smaller, so that what sits at its edges stays at them
  const shown = height * fitScale(textWidth, height, maxWidth)
  const totalHeight = shown * scale
  const material = useRef<MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (!material.current) return
    const t = clock.elapsedTime
    material.current.opacity = (holo ? 0.9 + Math.sin(t * 1.6) * 0.05 : 1) * opacity
    if (relief) material.current.color.setScalar(0.92 + 0.08 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + text.length), 8))
  })

  return (
    <group position={position} rotation-y={yaw}>
      <mesh
        position-z={capsCentred ? (-capShift * shown) / TEXT_PX : 0}
        rotation-x={-Math.PI / 2}
        renderOrder={layer}
        userData={personal ? PERSONAL : NOT_PERSONAL}
        {...(onClick || onHover ? {} : { raycast: () => null })}
        onClick={
          onClick &&
          ((e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation()
            onClick()
          })
        }
        onPointerOver={(e) => {
          if (!onClick && !onHover) return
          e.stopPropagation()
          setHovered(true)
          onHover?.(true)
        }}
        onPointerOut={() => {
          setHovered(false)
          onHover?.(false)
        }}
      >
        <planeGeometry args={[totalHeight * ratio, totalHeight]} />
        <meshBasicMaterial ref={material} map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* a canvas pixel is `height / TEXT_PX` world units: the edges of the text, whatever the glyphs measured */}
      {children && <group position-x={-(textWidth * shown) / TEXT_PX / 2}>{children}</group>}
      {trailing && <group position-x={(textWidth * shown) / TEXT_PX / 2}>{trailing}</group>}
    </group>
  )
}
