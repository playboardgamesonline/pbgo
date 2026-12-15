"use client"

import { useSyncExternalStore } from "react"

/**
 * Photo of the table for the share card: the board registers a capture function while it is mounted
 * (e.g. a board renders its canvas at the requested size), the share dialog calls `captureGamePhoto`.
 */
type Capture = (width: number, height: number) => HTMLCanvasElement | null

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

/** Canvas with the table at this size, or null when the board shown has no photo. */
export const captureGamePhoto = (width: number, height: number) => capture?.(width, height) ?? null

/**
 * The cloth of the table, which the end screen lays on its card: the picture of its mat as the board baked it without its grain and its wear (its colour and its motif, one tile), and a tile of the plain fabric in its colour (the texture). The surface of the
 * table registers it while it is mounted; `useTableCloth` reads it.
 */
export type TableCloth = { motif: string; texture: string }

let cloth: TableCloth | null = null
const clothListeners = new Set<() => void>()

/** Registers the pictures of the table's cloth (data URLs); returns the function that takes them back (effect cleanup). */
export function setTableCloth(next: TableCloth) {
  cloth = next
  clothListeners.forEach((listener) => listener())
  return () => {
    if (cloth !== next) return
    cloth = null
    clothListeners.forEach((listener) => listener())
  }
}

const subscribeCloth = (listener: () => void) => {
  clothListeners.add(listener)
  return () => void clothListeners.delete(listener)
}

/** The cloth of the table on the screen, or null when the board has none (a plain table, or no board). */
export const useTableCloth = () => useSyncExternalStore(subscribeCloth, () => cloth, () => null)

/**
 * The cloth with its motif made plain: every pixel pushed away from the tile's mean colour by `gain`, so that the lines a table draws faintly (to stay calm under the cards) read clearly where the end screen lays the cloth, while its colour stays the
 * table's. Resolves to a PNG data URL, or to the cloth as it was when it cannot be read.
 */
/** How far a lifted motif stands from its cloth's colour (the deviation of its pixels, out of 255), and the most a faint one is pushed */
const MOTIF_CONTRAST = 14
const MOTIF_MAX_GAIN = 8

export function liftMotif(url: string, gain = 2, adapt = true): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext("2d")
      if (!ctx || canvas.width === 0) return resolve(url)
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = pixels.data
      const mean = [0, 0, 0]
      for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) mean[c]! += data[i + c]!
      const count = data.length / 4
      for (let c = 0; c < 3; c++) mean[c]! /= count
      // A faint motif is pushed harder than a marked one, so that every table's reads about as clearly
      let spread = 0
      for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) spread += (data[i + c]! - mean[c]!) ** 2
      const deviation = Math.sqrt(spread / (count * 3))
      const push = adapt && deviation > 0 ? Math.min(MOTIF_MAX_GAIN, Math.max(gain, MOTIF_CONTRAST / deviation)) : gain
      for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = mean[c]! + (data[i + c]! - mean[c]!) * push
      ctx.putImageData(pixels, 0, 0)
      resolve(canvas.toDataURL("image/png"))
    }
    image.onerror = () => resolve(url)
    image.src = url
  })
}

/**
 * A fabric as light and shade alone: the tile in greys around the middle grey, its relief pushed by `gain`, for a layer blended in `overlay` over a coloured surface (the middle grey changes nothing, a thread lighter than it lightens the colour under it,
 * a hollow darkens it). Resolves to a PNG data URL, or to the picture as it was when it cannot be read.
 */
export function fabricRelief(url: string, gain = 4): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext("2d")
      if (!ctx || canvas.width === 0) return resolve(url)
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = pixels.data
      const count = data.length / 4
      let mean = 0
      for (let i = 0; i < data.length; i += 4) mean += (data[i]! + data[i + 1]! + data[i + 2]!) / 3
      mean /= count
      for (let i = 0; i < data.length; i += 4) {
        const grey = 128 + ((data[i]! + data[i + 1]! + data[i + 2]!) / 3 - mean) * gain
        data[i] = data[i + 1] = data[i + 2] = grey
        data[i + 3] = 255
      }
      ctx.putImageData(pixels, 0, 0)
      resolve(canvas.toDataURL("image/png"))
    }
    image.onerror = () => resolve(url)
    image.src = url
  })
}
