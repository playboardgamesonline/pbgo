"use client"

import { useRef, useState } from "react"
import { Color, type Mesh, type ShaderMaterial, type Texture, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import { cornerRadius } from "../card/geometry"
import { sinkAt } from "./moments-look"
import { useMoment } from "./use-moment"

export type SinkholeProps = {
  /** A count that goes up: each new value above zero plays the hole again. Zero plays nothing (`useMoment`) */
  play: number
  /** Where it forms, on the table: the middle of what falls */
  at: { x: number; z: number }
  /** The side of the piece that faces up: the board stops drawing its own as the hole begins, and the hole draws it from there on */
  picture: Texture
  /** The size of the piece, a card or a disc, turned to the viewer */
  size: CardSize
  /** How high the piece lies over the table (default 0.05) */
  height?: number
  /** The colour of the table, which the wall of the hole takes at its rim (the `color` of its surface) */
  color: string
}

/** The hole is wider than the piece by this share of its half diagonal, and is drawn this high over the cloth */
const ROOM = 1.16
const RIM_Y = 0.014

const VERTEX = /* glsl */ `
varying vec3 vAt;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vAt = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

// Every point of the plane looks along the ray from the camera: the piece first, wherever it is on its way down, then the wall of the hole, darker the deeper
const FRAGMENT = /* glsl */ `
uniform vec3 uMiddle;
uniform vec3 uEarth;
uniform sampler2D uPicture;
uniform vec2 uHalf;
uniform float uCorner;
uniform float uRadius;
uniform float uLevel;
uniform float uTip;
varying vec3 vAt;

float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float light(float y) { return exp(min(y, 0.0) * 0.75); }

void main() {
  vec3 ray = normalize(vAt - cameraPosition);
  vec3 from = vAt - uMiddle;
  float out_ = length(from.xz) - uRadius;
  float soft = max(fwidth(out_), 0.004);
  float hole = uRadius > 0.01 ? 1.0 - smoothstep(-soft, soft, out_) : 0.0;

  // The wall: where the ray meets the round of the hole on its far side
  float a = dot(ray.xz, ray.xz);
  float b = dot(from.xz, ray.xz);
  float c = dot(from.xz, from.xz) - uRadius * uRadius;
  float reach = (-b + sqrt(max(b * b - a * c, 0.0))) / max(a, 1e-4);
  float deep = from.y + ray.y * reach;
  vec3 color = uEarth * 0.42 * light(deep * 1.6);
  // The cloth sinks a little toward the rim
  float shade = uRadius > 0.01 ? exp(-max(out_, 0.0) * 9.0) * 0.45 : 0.0;
  float alpha = mix(shade, 1.0, hole);
  color *= hole;

  // The piece: a plane that tips over about the axis across the screen
  vec3 up = vec3(0.0, cos(uTip), sin(uTip));
  vec3 along = vec3(0.0, -sin(uTip), cos(uTip));
  float slope = dot(ray, up);
  float t = dot(vec3(0.0, uLevel, 0.0) - from, up) / slope;
  vec3 hit = from + ray * t - vec3(0.0, uLevel, 0.0);
  vec2 p = vec2(hit.x, -dot(hit, along));
  float edge = box(p, uHalf, uCorner);
  float aa = max(fwidth(edge), 0.004);
  float piece = 1.0 - smoothstep(-aa, aa, edge);
  // Under the table only the hole shows it
  if (uLevel < 0.0) piece *= hole;
  vec4 drawn = texture2D(uPicture, clamp(p / (uHalf * 2.0) + 0.5, 0.0, 1.0));
  piece *= drawn.a;
  color = mix(color, drawn.rgb * light(uLevel), piece);
  alpha = max(alpha, piece);

  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}`

/**
 * A hole that forms in the table under a card or a disc, which falls into it, then closes: something leaves the game for good. The board draws its own piece until the hole begins, and nothing after: the hole draws the fall itself (`sinkAt`, `SINK`, `SINK_SECONDS`).
 * The table is not cut: one plane shows what a hole would. Played by `play`; a visitor who asks for less motion sees none, and the piece is simply gone.
 */
export function Sinkhole({ play, at, picture, size, height = 0.05, color }: SinkholeProps) {
  const mesh = useRef<Mesh>(null)
  const material = useRef<ShaderMaterial>(null)
  const corner = cornerRadius(size)
  const half = { x: size.width / 2, y: size.height / 2 }
  // The farthest point of the piece from its middle, its corners being round
  const wide = (Math.hypot(half.x - corner, half.y - corner) + corner) * ROOM
  const [uniforms] = useState(() => ({
    uMiddle: { value: new Vector3() },
    uEarth: { value: new Color() },
    uPicture: { value: picture },
    uHalf: { value: { x: 1, y: 1 } },
    uCorner: { value: 0 },
    uRadius: { value: 0 },
    uLevel: { value: 0 },
    uTip: { value: 0 },
  }))
  useMoment(play, (elapsed) => {
    const u = material.current?.uniforms
    if (!mesh.current || !u) return
    const { visible, open, depth, tip } = sinkAt(elapsed)
    mesh.current.visible = visible
    if (!visible) return
    ;(u.uMiddle!.value as Vector3).set(at.x, RIM_Y, at.z)
    ;(u.uEarth!.value as Color).set(color)
    u.uPicture!.value = picture
    u.uHalf!.value = half
    u.uCorner!.value = corner
    u.uRadius!.value = wide * open
    u.uLevel!.value = height - depth
    u.uTip!.value = tip
  })
  const side = wide * 3
  return (
    <mesh ref={mesh} position={[at.x, RIM_Y, at.z]} rotation-x={-Math.PI / 2} visible={false} raycast={() => null}>
      <planeGeometry args={[side, side]} />
      <shaderMaterial ref={material} vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
