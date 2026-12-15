/**
 * The curtain of the opening, drawn on the whole screen by one quad in clip space: two drapes of cloth, a pelmet along the top, in the game's colour, shaded in flat bands like a cartoon (no soft light, no grain), the game's motif woven in
 * tone on tone, a dark line in the hollow of each fold, a trim of the game's accent along the inner edges and the hem, and a hard shadow on the table beside each drape. `uOpen` goes from 0 (closed) to 1 (gone): the drapes are drawn to the
 * sides, their folds gather as they go, the inner corner at the foot goes first, as a theatre curtain is drawn up and aside, and the pelmet rises out.
 */
export const CURTAIN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const CURTAIN_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uOpen;
uniform float uTime;
uniform float uAspect;
uniform vec3 uColor;
uniform vec3 uTrim;
uniform float uFolds;
uniform float uFoldDepth;
uniform float uBands;
uniform float uOutline;
uniform float uShadow;
uniform float uSway;
uniform float uDrape;
uniform float uPelmet;
uniform sampler2D uMotif;
uniform float uHasMotif;
uniform float uMotifScale;
uniform float uMotifStrength;

const float PI = 3.14159265;

// A lattice of small diamonds, for a table that gives no motif of its own
float lattice(vec2 p) {
  vec2 g = fract(p) - 0.5;
  float d = abs(g.x) + abs(g.y);
  float line = smoothstep(0.035, 0.0, abs(d - 0.36));
  float dot_ = smoothstep(0.07, 0.04, d);
  return max(line, dot_);
}

// The light of a fold, in flat bands: dark in the hollow, the colour on the face, a lighter band on the crest
vec3 toon(float lit, vec3 base) {
  float band = floor(clamp(lit, 0.0, 0.999) * uBands) / max(1.0, uBands - 1.0);
  vec3 dark = base * 0.52;
  vec3 light = mix(base, vec3(1.0), 0.16);
  return band < 0.5 ? mix(dark, base, band * 2.0) : mix(base, light, (band - 0.5) * 2.0);
}

void main() {
  float o = uOpen;
  vec2 uv = vUv;
  bool left = uv.x < 0.5;
  // From the outer edge of the screen toward the middle, 0 to 0.5, the same for both drapes
  float s = left ? uv.x : 1.0 - uv.x;
  float y = uv.y;

  // Where the inner edge of a drape is, at this height: drawn aside, the foot first
  float inner = 0.5 * (1.0 - o) * (1.0 - uDrape * o * (1.0 - y) * (1.0 - y));
  // the inner edge hangs a little loose while it closes the screen
  inner += sin(y * 5.0 + uTime * 1.4) * 0.004 * uSway * (1.0 - o);

  // The pelmet along the top, scalloped, rising out as it opens
  float pelmetBottom = 1.0 - uPelmet * (1.0 - o * o) + 0.012 * (1.0 - o) * cos(uv.x * uAspect * 14.0) ;
  pelmetBottom = max(pelmetBottom, 1.0 - uPelmet * 1.2 + o * (uPelmet * 1.2 + 0.05));

  vec4 color = vec4(0.0);

  if (y > pelmetBottom) {
    // the pelmet: flat folds across, the trim on its scalloped edge
    float px = uv.x * uAspect * uFolds * 0.9;
    float h = sin(px * PI * 2.0);
    float lit = 0.5 + 0.5 * cos(px * PI * 2.0 + 0.6);
    vec3 c = toon(lit * 0.9 + 0.05, uColor * 0.92);
    float edge = smoothstep(0.012, 0.004, y - pelmetBottom);
    c = mix(c, uTrim, edge);
    c = mix(c, c * 0.35, smoothstep(0.0025, 0.0, abs(y - pelmetBottom - 0.012)) * uOutline);
    color = vec4(c, 1.0);
  } else if (s < inner) {
    // across the drape, 0 at the outer edge and 1 at the inner one: the cloth keeps its length, so its folds gather as it is drawn aside
    float u = s / max(inner, 1e-4);
    float cloth = u * 0.5;
    float gather = 1.0 + 1.6 * o;
    float phase = cloth * uAspect * uFolds * gather * 2.0 * PI + sin(y * 3.0 + uTime) * uSway * 0.6 * (1.0 - o);
    float h = sin(phase);
    float slope = cos(phase) * uFoldDepth * gather;
    vec3 n = normalize(vec3(left ? slope : -slope, 0.0, 1.0));
    vec3 light = normalize(vec3(left ? -0.55 : 0.55, 0.35, 1.0));
    float lit = dot(n, light) * 0.5 + 0.5;
    // the foot of the cloth is in the shadow of the table's edge, the top in the light
    lit = lit * (0.82 + 0.18 * y);
    vec3 c = toon(lit, uColor);

    // the motif, woven in: it follows the cloth, bent by its folds
    vec2 m = vec2(cloth * uAspect + h * 0.006, y) * uMotifScale;
    float ink = uHasMotif > 0.5 ? texture2D(uMotif, fract(m)).a * dot(texture2D(uMotif, fract(m)).rgb, vec3(0.333)) : lattice(m);
    c = mix(c, mix(c, vec3(1.0), 0.22), ink * uMotifStrength);

    // a dark line in the hollow of each fold
    c = mix(c, c * 0.45, smoothstep(0.93, 0.995, -h) * uOutline);
    // the trim of the inner edge, then its outline
    float toEdge = (inner - s) * uAspect;
    c = mix(c, uTrim * (0.8 + 0.2 * lit), smoothstep(0.016, 0.012, toEdge));
    c = mix(c, c * 0.3, smoothstep(0.004, 0.0015, toEdge) * uOutline);
    // the hem
    c = mix(c, uTrim * 0.9, smoothstep(0.022, 0.016, y));
    color = vec4(c, 1.0);
  } else {
    // the hard shadow a drape lays on the table beside its inner edge
    float gap = (s - inner) * uAspect;
    float shade = smoothstep(0.05, 0.035, gap) * uShadow * (1.0 - o);
    if (y > pelmetBottom - 0.04) shade = max(shade, smoothstep(0.04, 0.03, pelmetBottom - y) * uShadow * (1.0 - o));
    color = vec4(0.0, 0.0, 0.0, shade);
  }
  if (color.a <= 0.001) discard;
  gl_FragColor = color;
}
`
