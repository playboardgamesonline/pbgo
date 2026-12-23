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

/** A picture of the table alone, as the window shows it: a data URL the size of the window it was taken in, in CSS pixels, and how light its middle is (0 black, 1 white), which says how much shade the text laid over it needs */
export type TablePicture = { url: string; width: number; height: number; light: number }
type TableCapture = () => TablePicture | null

let table: TableCapture | null = null
const tableListeners = new Set<() => void>()

/**
 * Registers what photographs the table with nothing on it (its cloth and its motif, lit as they are, no card and no plate),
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
