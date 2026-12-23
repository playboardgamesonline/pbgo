import { type Texture, Vector2, Vector4 } from "three"

/** How far the light leans on its way down, for each unit of height: it comes from the far left */
export const LEAN = { x: 0.55, z: 0.5 }

/**
 * The light that lies on the table now, as the graphics card reads it: one for the page, since the cards, which are made all over the board, are lit by the same light as the cloth they lie on (`applyFold` gives it to every card). `Ambience` writes it on each frame, and `litCards` is 0 when
 * the table has no ambience.
 */
export const TABLE_LIGHT = {
  litPlate: { value: null as Texture | null },
  litSlide: { value: new Vector4() },
  litMiddle: { value: new Vector2() },
  litTurn: { value: new Vector2(1, 0) },
  litSpan: { value: 1 },
  litTwice: { value: 0 },
  litBright: { value: 1 },
  litLean: { value: new Vector2(LEAN.x, LEAN.z) },
  litTint: { value: [1, 1, 1] as [number, number, number] },
  litCards: { value: 0 },
}

/** The light at a point `p` of the table (x, z), read from the cut-out plate, once or, for a light with two layers, where both let it through; `softness` reads a blurred plate */
export const lightRead = (softness?: number) => /* glsl */ `
#define LIT_READ(at) ${softness === undefined ? "texture2D(litPlate, at)" : `textureLod(litPlate, at, ${softness.toFixed(1)})`}
uniform sampler2D litPlate;
uniform vec4 litSlide;
uniform vec2 litMiddle;
uniform vec2 litTurn;
uniform float litSpan;
uniform float litTwice;
uniform float litBright;
uniform vec2 litLean;
float lightAt(vec2 p) {
  vec2 q = p - litMiddle;
  q = vec2(litTurn.x * q.x + litTurn.y * q.y, -litTurn.y * q.x + litTurn.x * q.y) / litSpan + 0.5;
  float light = LIT_READ(q + litSlide.xy / litSpan).r;
  if (litTwice > 0.5) light = min(light, LIT_READ(q * 0.83 + 0.37 + litSlide.zw / litSpan).r);
  return light * litBright;
}`

/** How dark a card is out of the light and how much of the light's colour it takes in it, when the ambience lights the cards in full (`cards` at 1) */
const CARD_SHADE = 0.55
const CARD_TINT = 0.45

/** The share of it that a card close to the eye takes (the viewer's hand, a card that is read): enough to be in the same place as the table, never enough to be hard to read */
const HAND_SHARE = 0.45

/**
 * The light on a card: it only takes light away where the light does not pass, and tints it where it does, so that a white face never burns and a card in the light keeps its own colours. A card high over the table (the viewer's hand, a card
 * looked at closely) takes a share of it.
 */
export const CARD_LIGHT = {
  vertexHead: "varying vec3 vLit;",
  vertex: "vLit = (modelMatrix * vec4(transformed, 1.0)).xyz;",
  fragmentHead: `varying vec3 vLit;\nuniform vec3 litTint;\nuniform float litCards;\n${lightRead()}`,
  fragment: `if (litCards > 0.0) {
  float litOn = min(1.0, lightAt(vLit.xz + litLean * vLit.y));
  float litHow = litCards * mix(1.0, ${HAND_SHARE.toFixed(2)}, smoothstep(3.0, 5.5, vLit.y));
  gl_FragColor.rgb *= mix(vec3(1.0), mix(vec3(${(1 - CARD_SHADE).toFixed(2)}), mix(vec3(1.0), litTint, ${CARD_TINT.toFixed(2)}), litOn), litHow);
}`,
}
