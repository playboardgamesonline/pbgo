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
 * The cloth of the table: the picture of its mat as the board baked it (its colour and its motif, one tile), which the end screen lays on its card. The surface of the table registers it while it is mounted; `useTableCloth` reads it.
 */
let cloth: string | null = null
const clothListeners = new Set<() => void>()

/** Registers the picture of the table's cloth (a data URL); returns the function that takes it back (effect cleanup). */
export function setTableCloth(url: string) {
  cloth = url
  clothListeners.forEach((listener) => listener())
  return () => {
    if (cloth !== url) return
    cloth = null
    clothListeners.forEach((listener) => listener())
  }
}

const subscribeCloth = (listener: () => void) => {
  clothListeners.add(listener)
  return () => void clothListeners.delete(listener)
}

/** The picture of the cloth of the table on the screen, or null when the board has none (a plain table, or no board). */
export const useTableCloth = () => useSyncExternalStore(subscribeCloth, () => cloth, () => null)
