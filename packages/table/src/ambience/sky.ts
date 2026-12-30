import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three"
import { seeded } from "../transitions/pack"

/**
 * The night sky that lies in the cloth of a table (`sky` of an `Ambience`): two veils of cloud of two colours that slide over each other, slower than the eye follows, and small stars far behind them that hardly twinkle. The clouds are a plate of 256 pixels painted once that repeats
 * with no seam, read a few times by the graphics card, each time bent by the one before, so that they are never seen to repeat.
 */
export type AmbienceSky = {
  /** How bright the clouds are, 0 to 1 */
  strength: number
  /** `#rrggbb`: the colour of most of the clouds, and of those that come through here and there */
  color: string
  accent: string
  /** How wide the plate lies on the table, in world units */
  size: number
  /** How bright the small stars are, 0 to 1 */
  stars: number
}

export const SKY_SIZE = 256

/** The plate: two clouds that have nothing to do with each other (red, green). It closes on itself */
export function skyPlate(size = SKY_SIZE): Uint8Array {
  const plate = new Uint8Array(size * size * 4)
  for (let channel = 0; channel < 2; channel++) {
    const field = new Float32Array(size * size)
    const random = seeded(71 + channel * 13)
    for (let octave = 0; octave < 5; octave++) {
      const cells = 4 << octave
      const grid = Float32Array.from({ length: cells * cells }, random)
      const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]!
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) {
          const [x, y] = [(i / size) * cells, (j / size) * cells]
          const [x0, y0] = [Math.floor(x), Math.floor(y)]
          const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
          const [u, v] = [ease(x - x0), ease(y - y0)]
          const near = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u
          const far = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u
          field[j * size + i]! += (near * (1 - v) + far * v) * 0.5 ** octave
        }
    }
    let [low, high] = [Infinity, -Infinity]
    for (const v of field) [low, high] = [Math.min(low, v), Math.max(high, v)]
    field.forEach((v, i) => (plate[i * 4 + channel] = Math.round((255 * (v - low)) / (high - low))))
  }
  for (let i = 3; i < plate.length; i += 4) plate[i] = 255
  return plate
}

export function skyTexture(): DataTexture {
  const texture = new DataTexture(skyPlate(), SKY_SIZE, SKY_SIZE)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** What the sky adds to the cloth. `time` is in seconds; a visitor who asks for less motion has it still */
export const SKY = /* glsl */ `
varying vec3 vAt;
uniform sampler2D plate;
uniform vec3 color;
uniform vec3 accent;
uniform float strength;
uniform float size;
uniform float stars;
uniform float time;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float starsAt(vec2 p, float cell, float few) {
  vec2 id = floor(p / cell);
  float luck = hash(id);
  vec2 off = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.7;
  float far = length(p / cell - id - 0.5 - off) * cell;
  float wide = 0.012 + 0.022 * hash(id + 5.3);
  // never thinner than a pixel, and fainter by as much, or it would flicker as the camera moves
  float seen = max(wide, fwidth(p.x) * 0.8);
  float beat = 0.7 + 0.3 * sin(time * (0.4 + 0.5 * luck * 9.0) + luck * 90.0);
  return step(luck, few) * (1.0 - smoothstep(0.0, seen * 1.6, far)) * (wide / seen) * beat;
}
void main() {
  vec2 p = vAt.xz / size;
  vec2 bend = texture2D(plate, p * 0.6 + vec2(time * 0.0011, -time * 0.0007)).rg - 0.5;
  float cloud = texture2D(plate, p + bend * 0.34 + vec2(time * 0.0016, time * 0.0009)).r;
  float other = texture2D(plate, p * 0.72 + 0.31 - bend * 0.3 - vec2(time * 0.0013, time * 0.0005)).g;
  float fade = 1.0 - smoothstep(20.0, 38.0, length(vAt.xz));
  // clouds with a body and a hollow, and the bright thread where the two meet
  float body = smoothstep(0.34, 0.92, cloud);
  float veil = smoothstep(0.46, 0.95, other);
  float thread = body * veil * 1.6;
  vec3 light = color * (body * 0.8 + thread * 0.5) + accent * (veil * 0.75 + thread * 0.6);
  float points = starsAt(vAt.xz, 0.55, 0.3) + starsAt(vAt.xz + 17.0, 0.31, 0.16) * 0.6;
  gl_FragColor = vec4((light * strength + mix(color, vec3(1.0), 0.7) * points * stars * (0.35 + 0.65 * body)) * fade, 1.0);
}`
