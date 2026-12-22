"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, AddEquation, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, CustomBlending, DataTexture, DstColorFactor, LinearFilter, LinearMipmapLinearFilter, OneFactor, PlaneGeometry, RedFormat, RepeatWrapping, ShaderMaterial, Vector2 } from "three"
import { motionDt } from "../motion/motion"
import { useMatPicture } from "../table/mat"
import { seeded } from "../transitions/pack"
import { CUTOUT_SIZE, type Cutout, cutoutPlate, cutoutRepeats } from "./cutout"
import { GOBO_SIZE, gobo, goboRepeats } from "./gobo"
import { type Ambience as AmbienceSettings, type AmbienceMotes, MOTES_MOST } from "./settings"
import { swayAt } from "./sway"
import { lightRead, TABLE_LIGHT } from "./table-light"

/** How high the air that catches the light is over the table, in world units */
const AIR = 7

/** How large the plane of the light and of the air is: past everything the camera sees */
const REACH = 90

const colorOf = (hex: string) => new Color().setStyle(hex, "").toArray() as [number, number, number]

/** The plate as the cloth shows it, as the air does (read at one softness: the steps through it differ from one pixel to the next, which the card would take for a far sight and blur), and as the motes do (which have no neighbour to compare with) */
const LIGHT = lightRead()
const LIGHT_IN_AIR = lightRead(1)

/** A pattern of the screen that never repeats at a scale the eye sees, which hides the steps of a faint light on a dark cloth */
const DITHER = /* glsl */ `float dither(vec2 at) { return fract(52.9829189 * fract(dot(at, vec2(0.06711056, 0.00583715)))) - 0.5; }`

const VERTEX = /* glsl */ `
varying vec3 vAt;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vAt = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

const FLOOR = /* glsl */ `
varying vec3 vAt;
uniform vec3 tint;
uniform float strength;
${LIGHT}
${DITHER}
void main() {
  float fade = 1.0 - smoothstep(24.0, 40.0, length(vAt.xz));
  gl_FragColor = vec4(tint * lightAt(vAt.xz) * strength * fade + dither(gl_FragCoord.xy) * 0.02, 1.0);
}`

/** The light in the air along the way from the eye to the table: a few steps through it, each asking the plate whether the light passes there */
const RAYS = /* glsl */ `
varying vec3 vAt;
uniform vec3 tint;
uniform float strength;
uniform float air;
${LIGHT_IN_AIR}
${DITHER}
const int STEPS = 14;
void main() {
  vec3 way = normalize(vAt - cameraPosition);
  float start = dither(gl_FragCoord.xy) + 0.5;
  float sum = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float high = air * (float(i) + start) / float(STEPS);
    vec3 p = vAt + way * ((high - vAt.y) / way.y);
    sum += lightAt(p.xz + litLean * high) * (1.0 - high / air);
  }
  sum /= float(STEPS);
  float fade = 1.0 - smoothstep(16.0, 30.0, length(vAt.xz));
  gl_FragColor = vec4(tint * sum * strength * fade, 1.0);
}`

/** How each kind of thing that floats moves: how high it goes, how fast it rises (or falls), how far it wanders, how long a life is (0: none, it is always there), and how large it is */
const FLOATS: Record<Exclude<AmbienceMotes, "none">, { high: number; rise: number; wander: number; blink: number; size: number; inLight: number }> = {
  dust: { high: 5, rise: -0.03, wander: 0.9, blink: 0, size: 0.05, inLight: 1 },
  embers: { high: 7, rise: 0.75, wander: 0.7, blink: 0, size: 0.06, inLight: 0 },
  fireflies: { high: 2.6, rise: 0, wander: 2.4, blink: 1, size: 0.11, inLight: 0 },
  snow: { high: 9, rise: -0.6, wander: 1.1, blink: 0, size: 0.09, inLight: 0 },
}

const MOTES_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform float time;
uniform float high;
uniform float rise;
uniform float wander;
uniform float blink;
uniform float inLight;
uniform float size;
uniform float pixels;
uniform vec2 from;
uniform float near;
varying float vShine;
varying float vSoft;
${LIGHT_IN_AIR}
void main() {
  float pace = 0.6 + seed.w * 0.8;
  float climb = fract(seed.y + time * rise * pace / high);
  vec3 p = vec3((seed.x - 0.5) * 30.0, climb * high + 0.15, (seed.z - 0.5) * 24.0 - 2.0);
  // what comes from one place (the embers of a fire) starts near it and spreads as it goes
  p.xz = mix(p.xz, from + (vec2(seed.x, seed.z) - 0.5) * (6.0 + climb * 20.0) + vec2(climb * 5.0, climb * 2.0), near);
  float slow = time * 0.16 * pace;
  p.x += wander * (sin(slow * 1.7 + seed.y * 40.0) + 0.5 * sin(slow * 4.1 + seed.z * 60.0));
  p.z += wander * (sin(slow * 1.3 + seed.x * 50.0) + 0.5 * sin(slow * 3.3 + seed.w * 70.0));
  p.y += wander * 0.18 * sin(slow * 2.3 + seed.w * 30.0);
  float ends = rise == 0.0 ? 1.0 : smoothstep(0.0, 0.12, climb) * (1.0 - smoothstep(0.6, 1.0, climb));
  float beat = 0.5 + 0.5 * sin(time * (0.5 + seed.w * 0.5) + seed.x * 90.0);
  float lit = mix(1.0, 0.12 + 0.88 * lightAt(p.xz + litLean * p.y), inLight);
  vShine = ends * lit * mix(0.65 + 0.35 * beat, pow(beat, 5.0), blink) * (0.35 + 0.65 * seed.w);
  vec4 view = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  // a few are out of focus: larger, and fainter by as much
  float blur = seed.z > 0.86 ? 2.6 : 1.0;
  vSoft = blur > 1.0 ? 0.0 : 1.0;
  vShine /= blur;
  gl_PointSize = max(1.5, size * blur * (0.6 + 0.8 * seed.w) * pixels / -view.z);
}`

const MOTES_FRAGMENT = /* glsl */ `
uniform vec3 tint;
uniform float strength;
varying float vShine;
varying float vSoft;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float round = mix(1.0 - smoothstep(0.5, 1.0, r), pow(max(0.0, 1.0 - r), 1.6), vSoft);
  gl_FragColor = vec4(tint * round * vShine * strength, 1.0);
}`

type Plate = { texture: DataTexture; twice: boolean }

/** The plate of a light: the kit's, or the game's own pattern, null while its picture loads or when the board gives none */
function plateOf(light: AmbienceSettings["light"], cutout: Cutout | undefined, picture: HTMLImageElement | null): Plate | null {
  if (light === "none") return null
  if (light !== "cutout") return { texture: plateTexture(gobo(light), GOBO_SIZE, goboRepeats(light)), twice: light === "leaves" || light === "water" }
  const cut = cutout && cutoutPlate(cutout, picture)
  return cut ? { texture: plateTexture(cut, CUTOUT_SIZE, cutoutRepeats(cutout)), twice: false } : null
}

function plateTexture(data: Uint8Array, size: number, repeats: boolean): DataTexture {
  const texture = new DataTexture(data, size, size, RedFormat)
  texture.wrapS = texture.wrapT = repeats ? RepeatWrapping : ClampToEdgeWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * The ambience of a table (`AMBIENCES`): the light of its place on the cloth, multiplied with it as a real light is, so that the motif shows through; the rays of that light in the air; and what floats over the table, the dust shining where it crosses the light. All of
 * it is drawn by the graphics card from the time alone: three or four draws, no work for the page on a frame. The cards are lit by the same light, as much as `cards` says (`TABLE_LIGHT`), but a hand held at the screen is not; the air is over the table and under a hand held at the screen. A visitor who asks for less motion has the light, still, and nothing that floats;
 * `rays` false leaves the air out, for a device that cannot keep up. It takes no press.
 */
export function Ambience({ ambience, cutout, rays = true }: { ambience: AmbienceSettings; cutout?: Cutout; rays?: boolean }) {
  const reduced = usePrefersReducedMotion()
  const { light, motes } = ambience
  // the pattern of the board is only painted for the light that passes through it
  const pattern = light === "cutout" ? cutout : undefined
  const picture = useMatPicture(pattern?.url)
  const plate = useMemo(() => plateOf(light, pattern, picture), [light, pattern, picture])
  const lit = plate !== null
  useEffect(() => {
    TABLE_LIGHT.litPlate.value = plate?.texture ?? null
    TABLE_LIGHT.litTwice.value = plate?.twice ? 1 : 0
    return () => {
      TABLE_LIGHT.litPlate.value = null
      TABLE_LIGHT.litCards.value = 0
      plate?.texture.dispose()
    }
  }, [plate])
  const height = useThree((s) => s.size.height)
  const density = useThree((s) => s.viewport.dpr)

  const made = useMemo(() => {
    const base = { transparent: true, depthWrite: false, toneMapped: false } as const
    const floor = new ShaderMaterial({
      ...base,
      uniforms: { ...TABLE_LIGHT, tint: { value: [1, 1, 1] }, strength: { value: 0 } },
      vertexShader: VERTEX,
      fragmentShader: FLOOR,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: DstColorFactor,
      blendDst: OneFactor,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
    const air = new ShaderMaterial({ ...base, uniforms: { ...TABLE_LIGHT, tint: { value: [1, 1, 1] }, strength: { value: 0 }, air: { value: AIR } }, vertexShader: VERTEX, fragmentShader: RAYS, blending: AdditiveBlending })
    const points = new ShaderMaterial({
      ...base,
      uniforms: {
        ...TABLE_LIGHT,
        tint: { value: [1, 1, 1] },
        strength: { value: 0 },
        time: { value: 0 },
        high: { value: 1 },
        rise: { value: 0 },
        wander: { value: 0 },
        blink: { value: 0 },
        inLight: { value: 0 },
        size: { value: 0 },
        pixels: { value: 1 },
        from: { value: new Vector2() },
        near: { value: 0 },
      },
      vertexShader: MOTES_VERTEX,
      fragmentShader: MOTES_FRAGMENT,
      blending: AdditiveBlending,
    })
    const more = floor.clone()
    // a clone has its own copy of every value: the light is the one of the page
    Object.assign(more.uniforms, TABLE_LIGHT)
    return { floor, more, air, points }
  }, [])
  useEffect(
    () => () => {
      made.floor.dispose()
      made.more.dispose()
      made.air.dispose()
      made.points.dispose()
    },
    [made],
  )

  const ground = useMemo(() => new PlaneGeometry(REACH, REACH), [])
  useEffect(() => () => ground.dispose(), [ground])

  const cloud = useMemo(() => {
    const random = seeded(19)
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(MOTES_MOST * 3), 3))
    geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: MOTES_MOST * 4 }, random), 4))
    return geometry
  }, [])
  useEffect(() => () => cloud.dispose(), [cloud])

  // What a frame writes to, through a ref: the materials are the graphics card's, not the page's
  const live = useRef({ made, cloud })
  useEffect(() => {
    live.current = { made, cloud }
  }, [made, cloud])

  const time = useRef(0)
  useFrame((_, dt) => {
    // the settings are read on every frame, so the lab tunes them live
    const a = ambience
    if (!reduced) time.current += motionDt(Math.min(dt, 0.1)) * a.speed
    const t = time.current
    const sway = swayAt(a.light, t, a.sway)
    const { floor, more, air, points } = live.current.made
    const tint = colorOf(a.color)
    TABLE_LIGHT.litSlide.value.set(sway.x, sway.z, sway.x2, sway.z2)
    TABLE_LIGHT.litMiddle.value.set(a.x, a.z)
    const turned = (a.angle * Math.PI) / 180 + sway.turn
    TABLE_LIGHT.litTurn.value.set(Math.cos(turned), Math.sin(turned))
    TABLE_LIGHT.litSpan.value = a.size
    TABLE_LIGHT.litBright.value = sway.bright
    TABLE_LIGHT.litTint.value = tint
    TABLE_LIGHT.litCards.value = lit ? a.cards : 0
    floor.uniforms.tint!.value = tint
    floor.uniforms.strength!.value = Math.min(1, a.strength)
    more.uniforms.tint!.value = tint
    more.uniforms.strength!.value = Math.max(0, a.strength - 1)
    air.uniforms.tint!.value = tint
    air.uniforms.strength!.value = a.rays * 0.5
    if (a.motes === "none") return
    const kind = FLOATS[a.motes]
    const u = points.uniforms
    u.tint!.value = colorOf(a.moteColor)
    u.strength!.value = a.glow
    u.time!.value = t
    for (const key of ["high", "rise", "wander", "blink", "inLight"] as const) u[key]!.value = kind[key]
    u.size!.value = kind.size * a.moteSize
    u.pixels!.value = (height * density) / 0.6
    u.from!.value.set(a.x, a.z)
    u.near!.value = a.motes === "embers" ? 1 : 0
    live.current.cloud.setDrawRange(0, Math.min(MOTES_MOST, a.count))
  })

  return (
    <>
      {lit && <mesh rotation-x={-Math.PI / 2} position-y={0.003} renderOrder={-1} raycast={() => null} material={made.floor} geometry={ground} />}
      {/* a pass at most doubles what lies under it: a second one goes further, over a very dark cloth */}
      {lit && ambience.strength > 1 && <mesh rotation-x={-Math.PI / 2} position-y={0.0035} renderOrder={-1} raycast={() => null} material={made.more} geometry={ground} />}
      {lit && rays && ambience.rays > 0 && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.4} renderOrder={20} raycast={() => null} material={made.air} geometry={ground} />
      )}
      {motes !== "none" && !reduced && <points geometry={cloud} material={made.points} renderOrder={21} frustumCulled={false} raycast={() => null} />}
    </>
  )
}
