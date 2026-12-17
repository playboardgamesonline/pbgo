"use client"

import { CanvasTexture, SRGBColorSpace } from "three"
import type { CardSize } from "./geometry"

/** Pixels across a face when the game does not say: sharp at the size a card has on screen, light on memory */
const ACROSS = 360

const faces = new Map<string, CanvasTexture>()

/** The canvas of a face, in pixels: `across` wide, as high as the card's proportions ask */
export function faceResolution({ width, height }: CardSize, across = ACROSS) {
  return { width: across, height: Math.round((across * height) / width) }
}

/**
 * A face (or a back) painted on a canvas. `draw` gets the 2D context and the canvas size in pixels: paint the whole rectangle, the card's shape cuts the rounded corners.
 * The key says what is painted (a card's id, "back"): the same key at the same size gives back the same texture, painted once.
 */
export function paintFace(key: string, size: CardSize, draw: (g: CanvasRenderingContext2D, width: number, height: number) => void, across = ACROSS) {
  const id = `${key}@${size.width}x${size.height}x${across}`
  let texture = faces.get(id)
  if (texture) return texture
  const px = faceResolution(size, across)
  const canvas = document.createElement("canvas")
  canvas.width = px.width
  canvas.height = px.height
  draw(canvas.getContext("2d")!, px.width, px.height)
  texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  faces.set(id, texture)
  return texture
}

export type StandIn = {
  /** Fill colour (default: a neutral paper) */
  color?: string
  /** Written across the middle. Pass the key of the missing picture, `[missing: key]`, so the gap shows */
  label?: string
  /** Written large in the top left corner, and upside down in the bottom right one, as a card prints its value: what a stand-in of a hand shows of itself where the cards overlap (a number, a name) */
  corner?: string
}

/** What a card shows while its picture is missing: a plain face, still a texture on the card */
export function standIn(key: string, size: CardSize, { color = "#d8d2c2", label, corner }: StandIn = {}) {
  return paintFace(`stand-in:${key}:${color}:${label ?? ""}${corner ? `:${corner}` : ""}`, size, (g, width, height) => {
    g.fillStyle = color
    g.fillRect(0, 0, width, height)
    if (corner) {
      // the value of the card in its corners, as big as a fifth of its width allows for a short one, smaller for a long one
      let cornerFont = width / 5
      g.font = `700 ${cornerFont}px system-ui, sans-serif`
      const fit = (width * 0.42) / g.measureText(corner).width
      if (fit < 1) {
        cornerFont *= fit
        g.font = `700 ${cornerFont}px system-ui, sans-serif`
      }
      g.fillStyle = "rgba(0,0,0,0.7)"
      g.textAlign = "left"
      g.textBaseline = "top"
      const inset = width * 0.07
      g.fillText(corner, inset, inset)
      g.save()
      g.translate(width - inset, height - inset)
      g.rotate(Math.PI)
      g.fillText(corner, 0, 0)
      g.restore()
    }
    if (!label) return
    let font = width / 10
    g.font = `700 ${font}px system-ui, sans-serif`
    const fit = (width * 0.86) / g.measureText(label).width
    if (fit < 1) {
      font *= fit
      g.font = `700 ${font}px system-ui, sans-serif`
    }
    g.fillStyle = "rgba(0,0,0,0.55)"
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText(label, width / 2, height / 2)
  })
}
