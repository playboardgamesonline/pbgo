"use client"

import { cubicBezier } from "@pbgo/core/components/game/easing"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { Color, LinearSRGBColorSpace, type ShaderMaterial, type Texture } from "three"
import { MOTION, MOTION_CLOCK } from "../motion/motion"
import { CURTAIN_FRAGMENT, CURTAIN_VERTEX } from "./curtain-shader"
import { TRANSITIONS } from "./settings"

export type CurtainProps = {
  /** The cloth: the game's colour (its card back's), darker than its cards */
  color: string
  /** The trim of the edges: the game's accent */
  trim: string
  /** The game's motif, woven in tone on tone (a picture whose light parts are the motif; repeated). None: a lattice of small diamonds */
  motif?: Texture | null
  /** The curtain stays closed while this is true (the start screen is up), and opens when it turns false */
  held?: boolean
  /** A count that goes up: each new value closes the curtain at once and opens it again (a replay) */
  play?: number
  /** Told once the curtain is gone */
  onOpened?: () => void
}

const travel = cubicBezier(...MOTION.travel.curve)

/**
 * The opening of a table: a theatre curtain in the game's colours over the whole screen, which is drawn aside onto the table (`TRANSITIONS.opening`). It is drawn by the table's own canvas, over everything of it, under the page's interface.
 * Nothing for a visitor who asks for less motion: the table is there at once.
 */
export function Curtain({ color, trim, motif = null, held = false, play = 0, onOpened }: CurtainProps) {
  const reduced = usePrefersReducedMotion()
  const material = useRef<ShaderMaterial>(null)
  const size = useThree((state) => state.size)
  const clock = useRef<{ t: number; done: boolean }>({ t: -1, done: false })
  const uniforms = useMemo(
    () => ({
      uOpen: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uColor: { value: new Color(color) },
      uTrim: { value: new Color(trim) },
      uFolds: { value: 0 },
      uFoldDepth: { value: 0 },
      uBands: { value: 3 },
      uOutline: { value: 1 },
      uShadow: { value: 0.35 },
      uSway: { value: 1 },
      uDrape: { value: 0.6 },
      uPelmet: { value: 0.1 },
      uMotif: { value: motif },
      uHasMotif: { value: motif ? 1 : 0 },
      uMotifScale: { value: 6 },
      uMotifStrength: { value: 0.3 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- made once; the frame writes the values that change
    [],
  )
  // a replay closes it again
  useEffect(() => {
    clock.current = { t: -1, done: false }
  }, [play])

  useFrame((_, dt) => {
    const m = material.current
    if (!m) return
    const s = TRANSITIONS.opening
    const c = clock.current
    if (!held && c.t < 0) c.t = 0
    else if (!held) c.t += dt * MOTION_CLOCK.scale
    const u = c.t < 0 ? 0 : Math.max(0, c.t - s.hold) / Math.max(0.01, s.duration)
    const open = reduced || !s.curtain ? 1 : travel(Math.min(1, u))
    m.visible = open < 1
    const v = m.uniforms
    v.uOpen!.value = open
    v.uTime!.value += dt
    v.uAspect!.value = size.width / Math.max(1, size.height)
    ;(v.uColor!.value as Color).setStyle(color, LinearSRGBColorSpace)
    ;(v.uTrim!.value as Color).setStyle(trim, LinearSRGBColorSpace)
    v.uFolds!.value = s.folds
    v.uFoldDepth!.value = s.foldDepth
    v.uBands!.value = s.bands
    v.uOutline!.value = s.outline
    v.uShadow!.value = s.shadow
    v.uSway!.value = s.sway
    v.uDrape!.value = s.drape
    v.uPelmet!.value = s.pelmet
    v.uMotif!.value = motif
    v.uHasMotif!.value = motif ? 1 : 0
    v.uMotifScale!.value = s.motifScale
    v.uMotifStrength!.value = s.motifStrength
    if (open >= 1 && !c.done && c.t >= 0) {
      c.done = true
      onOpened?.()
    }
  })

  return (
    <mesh frustumCulled={false} renderOrder={10000} raycast={() => null}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={material} vertexShader={CURTAIN_VERTEX} fragmentShader={CURTAIN_FRAGMENT} uniforms={uniforms} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
