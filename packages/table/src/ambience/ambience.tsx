"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, AddEquation, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, CustomBlending, DataTexture, DstColorFactor, LinearFilter, LinearMipmapLinearFilter, OneFactor, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector4 } from "three"
import { motionDt } from "../motion/motion"
import { seeded } from "../transitions/pack"
import { GOBO_SIZE, gobo, goboRepeats } from "./gobo"
import { type Ambience as AmbienceSettings, type AmbienceMotes, MOTES_MOST } from "./settings"
import { swayAt } from "./sway"

/** How high the air that catches the light is over the table, in world units, and how far the light leans on its way down: it comes from the far left */
const AIR = 7
const LEAN = { x: 0.55, z: 0.5 }

/** How large the plane of the light and of the air is: past everything the camera sees */
const REACH = 90

const colorOf = (hex: string) => new Color().setStyle(hex, "").toArray() as [number, number, number]

/** The light at a point `p` of the table (x, z), read from the cut-out plate, once or, for a light with two layers, where both let it through */
const lightRead = (softness?: number) => /* glsl */ `
#define READ(at) ${softness === undefined ? "texture2D(plate, at)" : `textureLod(plate, at, ${softness.toFixed(1)})`}
uniform sampler2D plate;
uniform vec4 slide;
uniform vec2 middle;
uniform vec2 turn;
uniform float span;
uniform float twice;
uniform float bright;
float lightAt(vec2 p) {
  vec2 q = p - middle;
  q = vec2(turn.x * q.x + turn.y * q.y, -turn.y * q.x + turn.x * q.y) / span + 0.5;
  float light = READ(q + slide.xy / span).r;
  if (twice > 0.5) light = min(light, READ(q * 0.83 + 0.37 + slide.zw / span).r);
  return light * bright;
}`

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
uniform vec2 lean;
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
    sum += lightAt(p.xz + lean * high) * (1.0 - high / air);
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
uniform vec2 lean;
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
  float lit = mix(1.0, 0.12 + 0.88 * lightAt(p.xz + lean * p.y), inLight);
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

function plateTexture(light: AmbienceSettings["light"]): DataTexture {
  const texture = new DataTexture(gobo(light), GOBO_SIZE, GOBO_SIZE, RedFormat)
  texture.wrapS = texture.wrapT = goboRepeats(light) ? RepeatWrapping : ClampToEdgeWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * The ambience of a table (`AMBIENCES`): the light of its place on the cloth, multiplied with it as a real light is, so that the motif shows through; the rays of that light in the air; and what floats over the table, the dust shining where it crosses the light. All of
 * it is drawn by the graphics card from the time alone: three draws, no work for the page on a frame. The light lies under the cards, which keep their own; the air is over the table and under a hand held at the screen. A visitor who asks for less motion has the light, still, and nothing that floats;
 * `rays` false leaves the air out, for a device that cannot keep up. It takes no press.
 */
export function Ambience({ ambience, rays = true }: { ambience: AmbienceSettings; rays?: boolean }) {
  const reduced = usePrefersReducedMotion()
  const { light, motes } = ambience
  const plate = useMemo(() => plateTexture(light), [light])
  useEffect(() => () => plate.dispose(), [plate])
  const height = useThree((s) => s.size.height)
  const density = useThree((s) => s.viewport.dpr)

  const made = useMemo(() => {
    const shared = {
      plate: { value: plate },
      slide: { value: new Vector4() },
      middle: { value: new Vector2() },
      turn: { value: new Vector2(1, 0) },
      span: { value: 1 },
      twice: { value: goboRepeats(light) ? 1 : 0 },
      bright: { value: 1 },
      lean: { value: new Vector2(LEAN.x, LEAN.z) },
    }
    const base = { transparent: true, depthWrite: false, toneMapped: false } as const
    const floor = new ShaderMaterial({
      ...base,
      uniforms: { ...shared, tint: { value: [1, 1, 1] }, strength: { value: 0 } },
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
    const air = new ShaderMaterial({ ...base, uniforms: { ...shared, tint: { value: [1, 1, 1] }, strength: { value: 0 }, air: { value: AIR } }, vertexShader: VERTEX, fragmentShader: RAYS, blending: AdditiveBlending })
    const points = new ShaderMaterial({
      ...base,
      uniforms: {
        ...shared,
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
    return { shared, floor, air, points }
  }, [plate, light])
  useEffect(
    () => () => {
      made.floor.dispose()
      made.air.dispose()
      made.points.dispose()
    },
    [made],
  )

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
    const { shared, floor, air, points } = live.current.made
    shared.slide.value.set(sway.x, sway.z, sway.x2, sway.z2)
    shared.middle.value.set(a.x, a.z)
    const turned = (a.angle * Math.PI) / 180 + sway.turn
    shared.turn.value.set(Math.cos(turned), Math.sin(turned))
    shared.span.value = a.size
    shared.bright.value = sway.bright
    const tint = colorOf(a.color)
    floor.uniforms.tint!.value = tint
    floor.uniforms.strength!.value = a.strength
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
      {light !== "none" && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.003} renderOrder={-1} raycast={() => null} material={made.floor}>
          <planeGeometry args={[REACH, REACH]} />
        </mesh>
      )}
      {light !== "none" && rays && ambience.rays > 0 && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.4} renderOrder={20} raycast={() => null} material={made.air}>
          <planeGeometry args={[REACH, REACH]} />
        </mesh>
      )}
      {motes !== "none" && !reduced && <points geometry={cloud} material={made.points} renderOrder={21} frustumCulled={false} raycast={() => null} />}
    </>
  )
}
