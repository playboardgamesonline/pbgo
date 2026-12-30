"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, AddEquation, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, CustomBlending, DataTexture, DstColorFactor, LinearFilter, LinearMipmapLinearFilter, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, RedFormat, RepeatWrapping, ShaderMaterial, SrcAlphaFactor, Vector2, ZeroFactor } from "three"
import { motionDt } from "../motion/motion"
import { seeded } from "../transitions/pack"
import { gobo, goboRepeats, goboSize } from "./gobo"
import { type Ambience as AmbienceSettings, type AmbienceMotes, MOTES_MOST } from "./settings"
import { SKY, skyTexture } from "./sky"
import { swayAt } from "./sway"
import { lightRead, TABLE_LIGHT } from "./table-light"

/** How large the plane of the light and of the air is: past everything the camera sees, a board of a wide table included, whose camera stands far off when it comes in (90 showed its edge there) */
const REACH = 300

const colorOf = (hex: string) => new Color().setStyle(hex, "").toArray() as [number, number, number]

/** The plate as the cloth shows it */
const LIGHT = lightRead()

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
uniform float grain;
uniform float shade;
${LIGHT}
${DITHER}
void main() {
  float fade = 1.0 - smoothstep(24.0, 40.0, length(vAt.xz));
  float light = lightAt(vAt.xz);
  // what the light adds, and in the alpha how much of the cloth is left where it does not reach
  gl_FragColor = vec4(tint * light * strength * fade + dither(gl_FragCoord.xy) * grain, 1.0 - shade * (1.0 - 0.45 * min(1.0, light) * fade));
}`

/** The share of the light that a table sends back whatever its colour, as the nap of a cloth does: without it a dark table would hide the light, which only multiplies it */
const SHEEN = 0.075

/**
 * The rays of the light in the air: `beamAt` is how much of one passes over a place of the table. They leave the light (`LIGHT_FROM`) and fan out over the table, few, wide and soft. Each is the gobo's own: the light of the openings it goes through on its way, read very soft along the whole
 * of its line, so that it stands over the patches it makes on the cloth and moves with them, and none is as sharp as where it leaves the light. A light with no shape (a lamp) has only the wide bands that drift through all of them. The dust reads the same rays, and shines where they pass
 */
const BEAMS = /* glsl */ `
float soft = 5.0;
${lightRead("soft")}
float beamAt(vec2 p, float time) {
  vec2 way = p - litFrom.xz;
  float far = length(way);
  vec2 line = way / far;
  float open = 0.0;
  for (int i = 0; i < 6; i++) open += lightAt(litFrom.xz + line * (16.0 + 5.0 * float(i)));
  float turn = atan(line.x, -line.y);
  float band = 0.5 + 0.5 * sin(turn * 21.0 + time * 0.04 + 0.9 * sin(turn * 9.0 - time * 0.027));
  return smoothstep(0.12, 0.75, open / 6.0) * smoothstep(0.2, 1.0, band) * smoothstep(8.0, 22.0, far) * (1.0 - smoothstep(26.0, 60.0, far));
}`

const RAYS = /* glsl */ `
varying vec3 vAt;
uniform vec3 tint;
uniform float strength;
uniform float time;
${BEAMS}
${DITHER}
void main() {
  gl_FragColor = vec4(tint * beamAt(vAt.xz, time) * strength + dither(gl_FragCoord.xy) * 0.004, 1.0);
}`

/** How each kind of thing that floats moves: how high it goes, how fast it rises (or falls), how far it wanders, how long a life is (0: none, it is always there), and how large it is */
const FLOATS: Record<Exclude<AmbienceMotes, "none">, { high: number; rise: number; wander: number; blink: number; size: number; inLight: number }> = {
  dust: { high: 5, rise: -0.03, wander: 0.9, blink: 0, size: 0.05, inLight: 1 },
  embers: { high: 7, rise: 0.75, wander: 0.7, blink: 0, size: 0.06, inLight: 0 },
  fireflies: { high: 2.6, rise: 0, wander: 2.4, blink: 1, size: 0.11, inLight: 0 },
  snow: { high: 9, rise: -0.6, wander: 1.1, blink: 0, size: 0.09, inLight: 0 },
  petals: { high: 8, rise: -0.42, wander: 1.5, blink: 0, size: 0.5, inLight: 0 },
  stars: { high: 5, rise: 0.16, wander: 0.5, blink: 0, size: 0.3, inLight: 0 },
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
uniform float petal;
uniform float star;
varying float vShine;
varying vec3 vTurn;
varying float vLit;
varying float vSoft;
varying float vStar;
${BEAMS}
void main() {
  float pace = 0.6 + seed.w * 0.8;
  float climb = fract(seed.y + time * rise * pace / high);
  vec3 p = vec3((seed.x - 0.5) * 30.0, climb * high + 0.15, (seed.z - 0.5) * 24.0 - 2.0);
  // what comes from one place (the embers of a fire) starts near it and spreads as it goes
  p.xz = mix(p.xz, from + (vec2(seed.x, seed.z) - 0.5) * (6.0 + climb * 20.0) + -sign(from) * climb * vec2(5.0, 2.0), near);
  float slow = time * 0.16 * pace;
  p.x += wander * (sin(slow * 1.7 + seed.y * 40.0) + 0.5 * sin(slow * 4.1 + seed.z * 60.0));
  p.z += wander * (sin(slow * 1.3 + seed.x * 50.0) + 0.5 * sin(slow * 3.3 + seed.w * 70.0));
  p.y += wander * 0.18 * sin(slow * 2.3 + seed.w * 30.0);
  float ends = rise == 0.0 ? 1.0 : smoothstep(0.0, 0.12, climb) * (1.0 - smoothstep(0.6, 1.0, climb));
  float beat = 0.5 + 0.5 * sin(time * (0.5 + seed.w * 0.5) + seed.x * 90.0);
  // the dust is seen in the rays, at the place of the table it is seen against, and hardly out of them
  vec2 behind = p.xz + (p.xz - cameraPosition.xz) * p.y / max(1.0, cameraPosition.y - p.y);
  float lit = mix(1.0, min(1.2, 0.04 + 4.5 * beamAt(behind, time)), inLight);
  vShine = ends * lit * mix(0.65 + 0.35 * beat, pow(beat, 5.0), blink) * (0.35 + 0.65 * seed.w);
  // a petal comes down in swings that shorten as it nears the table, lies there a while, then is gone; each one falls somewhere else than the last
  float life = seed.y + time * rise * pace / high;
  float fall = max(0.0, fract(life) - 0.3) / 0.7;
  float again = floor(life) * 0.37;
  float swing = fall * 11.0 + seed.w * 40.0;
  vec3 down = vec3((fract(seed.x + again) - 0.5) * 26.0 + wander * fall * sin(swing) + fall * 4.0, fall * high + 0.03, (fract(seed.z + again) - 0.5) * 18.0 - 2.0 + 0.6 * wander * fall * cos(swing * 0.8));
  p = mix(p, down, petal);
  vShine = mix(vShine, (smoothstep(0.0, 0.1, fract(life)) * (1.0 - smoothstep(0.85, 1.0, fract(life)))), petal);
  vLit = 0.6 + 0.4 * lightAt(p.xz);
  vTurn = vec3(cos(swing * 0.6), sin(swing * 0.6), 0.6 + 0.35 * abs(sin(swing * 0.5 + seed.x * 9.0)));
  vec4 view = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  // a petal that lies on the table is drawn upright: its depth is taken a little nearer the eye, or the cloth in front of it would hide its lower half
  vec4 nearer = projectionMatrix * (view + vec4(0.0, 0.0, 0.6 * petal, 0.0));
  gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  // a few are out of focus: larger, and fainter by as much
  float blur = seed.z > 0.86 && petal < 0.5 ? 2.6 : 1.0;
  vSoft = blur > 1.0 ? 0.0 : 1.0;
  vShine /= blur;
  // one in three is a star that twinkles, the others are bubbles, smaller and still
  vStar = star * (fract(seed.w * 7.31 + seed.x * 3.7) < 0.34 ? 2.0 : 1.0);
  if (star > 0.5) {
    blur = vStar > 1.5 ? 1.0 : 0.42;
    vShine = ends * (vStar > 1.5 ? 0.15 + 0.85 * beat * beat : 0.3 + 0.25 * seed.w);
  }
  gl_PointSize = max(2.4, size * blur * (0.6 + 0.8 * seed.w) * pixels / -view.z);
}`

const MOTES_FRAGMENT = /* glsl */ `
uniform vec3 tint;
uniform float strength;
uniform float petal;
varying float vStar;
varying float vShine;
varying float vSoft;
varying vec3 vTurn;
varying float vLit;
void main() {
  if (petal > 0.5) {
    // seen at the tilt it falls at: a drop, notched at its wide end, darker toward its foot
    vec2 at = (gl_PointCoord - 0.5) * 2.2;
    at = vec2(at.x * vTurn.x - at.y * vTurn.y, (at.x * vTurn.y + at.y * vTurn.x) / vTurn.z);
    float wide = 0.86 * sqrt(max(0.0, 1.0 - at.y * at.y)) * (0.8 + 0.2 * at.y);
    float edge = wide - abs(at.x) - 0.16 * smoothstep(0.7, 1.0, at.y) * (1.0 - smoothstep(0.0, 0.3, abs(at.x)));
    float shape = smoothstep(0.0, 0.09, edge) * vShine * strength;
    gl_FragColor = vec4(tint * (0.8 + 0.16 * at.y + 0.08 * at.x) * vLit * shape, shape);
    return;
  }
  if (vStar > 0.5) {
    vec2 at = (gl_PointCoord - 0.5) * 2.0;
    float far = length(at);
    float drawn;
    if (vStar > 1.5) {
      // six thin branches, one line for each two, round a bright heart
      float branch = 0.0;
      for (int i = 0; i < 3; i++) {
        float turn = 1.5708 + 1.0472 * float(i);
        float off = abs(at.x * sin(turn) - at.y * cos(turn));
        branch += 0.018 / (0.018 + off * off * 26.0) * (1.0 - smoothstep(0.1, i == 0 ? 1.0 : 0.72, far));
      }
      drawn = min(1.4, branch * 0.7 + 1.3 * exp(-far * far * 22.0) + 0.16 * pow(max(0.0, 1.0 - far), 2.0));
    } else drawn = smoothstep(0.24, 0.0, abs(far - 0.7)) + 0.12 * (1.0 - smoothstep(0.5, 0.75, far));
    gl_FragColor = vec4(tint * drawn * vShine * strength, 0.0);
    return;
  }
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float round = mix(1.0 - smoothstep(0.5, 1.0, r), pow(max(0.0, 1.0 - r), 1.6), vSoft);
  gl_FragColor = vec4(tint * round * vShine * strength, 0.0);
}`

function plateTexture(light: AmbienceSettings["light"], blur: number): DataTexture {
  const size = goboSize(light)
  const texture = new DataTexture(gobo(light, size, blur), size, size, RedFormat)
  texture.wrapS = texture.wrapT = goboRepeats(light) ? RepeatWrapping : ClampToEdgeWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * The ambience of a table (`AMBIENCES`): the light of its place on the cloth, multiplied with it as a real light is, so that the motif shows through; the rays of that light in the air; and what floats over the table, the dust shining where it crosses the light. All of
 * it is drawn by the graphics card from the time alone: four draws, no work for the page on a frame. The cards are lit by the same light, as much as `cards` says (`TABLE_LIGHT`), a hand held at the screen less; the air is over the table and under a hand held at the screen. A visitor who asks for less motion has the light, still, and nothing that floats;
 * `rays` false leaves the air out, for a device that cannot keep up. It takes no press.
 */
export function Ambience({ ambience, rays = true }: { ambience: AmbienceSettings; rays?: boolean }) {
  const reduced = usePrefersReducedMotion()
  const { light, blur, motes } = ambience
  const lit = light !== "none"
  const plate = useMemo(() => (lit ? plateTexture(light, blur) : null), [light, blur, lit])
  useEffect(() => {
    TABLE_LIGHT.litPlate.value = plate
    TABLE_LIGHT.litTwice.value = goboRepeats(light) ? 1 : 0
    return () => {
      TABLE_LIGHT.litPlate.value = null
      TABLE_LIGHT.litCards.value = 0
      plate?.dispose()
    }
  }, [plate, light])
  const height = useThree((s) => s.size.height)
  const density = useThree((s) => s.viewport.dpr)

  const made = useMemo(() => {
    const base = { transparent: true, depthWrite: false, toneMapped: false } as const
    const floor = new ShaderMaterial({
      ...base,
      uniforms: { ...TABLE_LIGHT, tint: { value: [1, 1, 1] }, strength: { value: 0 }, grain: { value: 0.02 }, shade: { value: 0 } },
      vertexShader: VERTEX,
      fragmentShader: FLOOR,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: DstColorFactor,
      blendDst: SrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
    const air = new ShaderMaterial({ ...base, uniforms: { ...TABLE_LIGHT, tint: { value: [1, 1, 1] }, strength: { value: 0 }, time: { value: 0 } }, vertexShader: VERTEX, fragmentShader: RAYS, blending: AdditiveBlending })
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
        petal: { value: 0 },
        star: { value: 0 },
      },
      vertexShader: MOTES_VERTEX,
      fragmentShader: MOTES_FRAGMENT,
      // what shines adds its light (no alpha), a petal covers what it falls in front of
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    })
    const sheen = new ShaderMaterial({ ...base, uniforms: { ...TABLE_LIGHT, tint: { value: [1, 1, 1] }, strength: { value: 0 }, grain: { value: 0.004 }, shade: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FLOOR, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })
    const sky = new ShaderMaterial({
      ...base,
      uniforms: { plate: { value: null }, color: { value: [1, 1, 1] }, accent: { value: [1, 1, 1] }, strength: { value: 0 }, size: { value: 1 }, stars: { value: 0 }, time: { value: 0 } },
      vertexShader: VERTEX,
      fragmentShader: SKY,
      blending: AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
    return { floor, sheen, air, points, sky }
  }, [])
  useEffect(
    () => () => {
      made.floor.dispose()
      made.sheen.dispose()
      made.air.dispose()
      made.points.dispose()
      made.sky.dispose()
    },
    [made],
  )

  const starry = !!ambience.sky
  const clouds = useMemo(() => (starry ? skyTexture() : null), [starry])
  useEffect(() => () => clouds?.dispose(), [clouds])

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
  const live = useRef({ made, cloud, clouds })
  useEffect(() => {
    live.current = { made, cloud, clouds }
  }, [made, cloud, clouds])

  const time = useRef(0)
  useFrame((_, dt) => {
    // the settings are read on every frame, so the lab tunes them live
    const a = ambience
    if (!reduced) time.current += motionDt(Math.min(dt, 0.1)) * a.speed
    const t = time.current
    const sway = swayAt(a.light, t, a.sway)
    const { floor, sheen, air, points } = live.current.made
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
    floor.uniforms.strength!.value = a.strength
    floor.uniforms.shade!.value = a.shade
    sheen.uniforms.tint!.value = tint
    sheen.uniforms.strength!.value = a.strength * SHEEN
    air.uniforms.tint!.value = tint
    air.uniforms.strength!.value = a.rays * 0.3
    air.uniforms.time!.value = t
    if (a.sky) {
      const { uniforms } = live.current.made.sky
      uniforms.plate!.value = live.current.clouds
      uniforms.color!.value = colorOf(a.sky.color)
      uniforms.accent!.value = colorOf(a.sky.accent)
      uniforms.strength!.value = a.sky.strength
      uniforms.size!.value = a.sky.size
      uniforms.stars!.value = a.sky.stars
      uniforms.time!.value = t
    }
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
    u.petal!.value = a.motes === "petals" ? 1 : 0
    u.star!.value = a.motes === "stars" ? 1 : 0
    live.current.cloud.setDrawRange(0, Math.min(MOTES_MOST, a.count))
  })

  return (
    <>
      {lit && <mesh rotation-x={-Math.PI / 2} position-y={0.003} renderOrder={-1} raycast={() => null} material={made.floor} geometry={ground} />}
      {lit && <mesh rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={-1} raycast={() => null} material={made.sheen} geometry={ground} />}
      {starry && <mesh rotation-x={-Math.PI / 2} position-y={0.005} renderOrder={-1} raycast={() => null} material={made.sky} geometry={ground} />}
      {lit && rays && ambience.rays > 0 && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.02} renderOrder={20} raycast={() => null} material={made.air} geometry={ground} />
      )}
      {motes !== "none" && !reduced && <points geometry={cloud} material={made.points} renderOrder={21} frustumCulled={false} raycast={() => null} />}
    </>
  )
}
