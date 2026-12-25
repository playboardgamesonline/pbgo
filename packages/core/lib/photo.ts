"use client"

import { useSyncExternalStore } from "react"

/** Where what lies on the table is to stand in the photo, in pixels from its top left corner */
export type PhotoRoom = { left: number; top: number; right: number; bottom: number }

/**
 * Photo of the table for the share card: the board registers a capture function while it is mounted
 * (e.g. a board renders its canvas at the requested size), the share dialog calls `captureGamePhoto`.
 */
type Capture = (width: number, height: number, room?: PhotoRoom) => HTMLCanvasElement | null

/** DOM id of a game's table canvas: the share image falls back to the pixels of `#<id> canvas` when the board registers no capture function. */
export const TABLE_CANVAS_ID = "game-table"

let capture: Capture | null = null

/** Registers the board's capture function; returns the function that unregisters it (effect cleanup). */
export function setPhotoCapture(fn: Capture) {
  capture = fn
  return () => {
    if (capture === fn) capture = null
  }
}

/** Canvas with the table at this size, or null when the board shown has no photo. `room`: where the cards and the players are to stand in it, centred, for a picture that writes over the rest of the table; as the board shows them by default. */
export const captureGamePhoto = (width: number, height: number, room?: PhotoRoom) => capture?.(width, height, room) ?? null

/** Takes a picture of the table alone, seen from above, `width` by `height` pixels: a data URL, or null when it cannot */
type TableCapture = (width: number, height: number) => string | null

let table: TableCapture | null = null
const tableListeners = new Set<() => void>()

/**
 * Registers what photographs the table with nothing on it (its cloth and its motif, lit as they are, seen from above, no card and no plate),
 * which the end screen lays behind its card; returns the function that takes it back (effect cleanup). A table whose look changes registers a new one, so that the picture is taken again.
 */
export function setTableCapture(fn: TableCapture) {
  table = fn
  tableListeners.forEach((listener) => listener())
  return () => {
    if (table !== fn) return
    table = null
    tableListeners.forEach((listener) => listener())
  }
}

const subscribeTable = (listener: () => void) => {
  tableListeners.add(listener)
  return () => void tableListeners.delete(listener)
}

/** What photographs the table on the screen, or null when there is no board. */
export const useTableCapture = () => useSyncExternalStore(subscribeTable, () => table, () => null)

/** The dark of a table: this share of its own lightness, between the two bounds (darker than a table that is dark already, and a ground that the cream of the texts is read on), and how saturated at most */
const DARK = { share: 0.45, least: 0.05, most: 0.12, saturation: 0.6 } as const

/** The colour of the table made dark, from the mean of its picture (red, green and blue, 0 to 255): the same hue, so that what is laid over the table is of one colour with it. */
export function darkOf(r: number, g: number, b: number): string {
  const [red, green, blue] = [r / 255, g / 255, b / 255] as const
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const spread = max - min
  const light = (max + min) / 2
  const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * light - 1))
  const turn = spread === 0 ? 0 : max === red ? ((green - blue) / spread + 6) % 6 : max === green ? (blue - red) / spread + 2 : (red - green) / spread + 4
  return `hsl(${Math.round(turn * 60)} ${Math.round(Math.min(DARK.saturation, saturation) * 100)}% ${Math.round(Math.min(DARK.most, Math.max(DARK.least, light * DARK.share)) * 100)}%)`
}

/** The dark of the table in a picture of it with nothing on it (`useTableCapture`); null when the picture cannot be read. */
export async function tableDark(picture: string): Promise<string | null> {
  const image = new Image()
  image.src = picture
  try {
    await image.decode()
  } catch {
    return null
  }
  const side = 24
  const canvas = document.createElement("canvas")
  canvas.width = side
  canvas.height = side
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, 0, 0, side, side)
  const { data } = ctx.getImageData(0, 0, side, side)
  const sum = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) for (const c of [0, 1, 2]) sum[c]! += data[i + c]!
  const [r, g, b] = sum.map((value) => value / (side * side)) as [number, number, number]
  return darkOf(r, g, b)
}
