import { CanvasTexture, SRGBColorSpace } from "three"

let light: CanvasTexture | null = null

/**
 * The light of the solids that carry their own (the turn crown, a `Model` that is `ownLight`), a matcap: a soft studio light from the top left, a little shade toward the bottom right, painted on a canvas. A matcap needs no light in the scene, so the solid looks the same
 * on every board, lit or not, and its colours are multiplied by it. One for the page, made on first use, in the browser.
 */
export function studioLight(): CanvasTexture {
  if (light) return light
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const ctx = c.getContext("2d")!
  const g = ctx.createRadialGradient(96, 78, 6, 128, 128, 132)
  g.addColorStop(0, "#ffffff")
  g.addColorStop(0.25, "#fbf8f2")
  g.addColorStop(0.6, "#ebe6dd")
  g.addColorStop(0.85, "#cbc4b8")
  g.addColorStop(1, "#9c9488")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  light = new CanvasTexture(c)
  light.colorSpace = SRGBColorSpace
  return light
}
