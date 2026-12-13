"use client"

import { type Value, VALUES } from "@hanabi/engine"
import { useEffect, useState } from "react"
import type { ClientCatalog } from "../../lib/catalog"

/** Where the numeral of a value is printed on its card, as shares of the face (350 × 1000 in the owner's files): the big number at the top, above the burst */
const NUMERAL = { left: 40 / 350, top: 28 / 1000, width: 270 / 350, height: 314 / 1000 }

/** How light a pixel of a white card has to be to belong to its numeral (0 to 255, the brightest channel): the night around it is far darker */
const INK = 170

/** The height the numerals are cut at, in pixels: enough for a button of the page on a sharp screen */
const HEIGHT = 160

/**
 * The numerals 1 to 5 as the owner's cards print them: cut from the top of the white card of each value, which Sanity serves already (`faces`), its white ink kept and the night around it made clear, as data URLs a button draws. A value whose white
 * face Sanity does not have, or that cannot be read (the picture refused to a canvas), is `null`: the button then writes the digit
 */
export function useNumerals(catalog: ClientCatalog): Record<Value, string | null> {
  const [numerals, setNumerals] = useState<Record<Value, string | null>>(() => ({ 1: null, 2: null, 3: null, 4: null, 5: null }))
  const urls = VALUES.map((value) => catalog.faces[`white-${value}` as const] ?? null)
  const key = urls.join("|")
  useEffect(() => {
    let live = true
    void Promise.all(urls.map((url) => (url ? cut(url) : Promise.resolve(null)))).then((cuts) => {
      if (live) setNumerals({ 1: cuts[0]!, 2: cuts[1]!, 3: cuts[2]!, 4: cuts[3]!, 5: cuts[4]! })
    })
    return () => {
      live = false
    }
    // the urls are read through their key: a new array of the same faces is no change
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds every url
  }, [key])
  return numerals
}

/** The numeral of one white face as a data URL, or `null` when the picture cannot be read */
async function cut(url: string): Promise<string | null> {
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    return numeralCanvas(image)?.toDataURL() ?? null
  } catch {
    return null
  }
}

const canvases = new WeakMap<HTMLImageElement, HTMLCanvasElement | null>()

/**
 * The numeral of a white face already decoded, cut at `HEIGHT` pixels on a canvas: its white ink kept and the night around it made clear, so that it can be tinted (the notes of the cards paint it in the colour of the card). Cut once for each picture;
 * `null` when the picture cannot be read (a canvas refused it)
 */
export function numeralCanvas(image: HTMLImageElement): HTMLCanvasElement | null {
  const known = canvases.get(image)
  if (known !== undefined) return known
  let made: HTMLCanvasElement | null = null
  try {
    const width = Math.round((HEIGHT * NUMERAL.width * image.naturalWidth) / (NUMERAL.height * image.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = HEIGHT
    const g = canvas.getContext("2d")
    if (g) {
      g.drawImage(image, NUMERAL.left * image.naturalWidth, NUMERAL.top * image.naturalHeight, NUMERAL.width * image.naturalWidth, NUMERAL.height * image.naturalHeight, 0, 0, width, HEIGHT)
      const pixels = g.getImageData(0, 0, width, HEIGHT)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const light = Math.max(pixels.data[i]!, pixels.data[i + 1]!, pixels.data[i + 2]!)
        // the ink white, its soft edge kept as a share of the way from the night to it
        const alpha = Math.max(0, Math.min(1, (light - INK * 0.6) / (INK * 0.4)))
        pixels.data[i] = 255
        pixels.data[i + 1] = 255
        pixels.data[i + 2] = 255
        pixels.data[i + 3] = Math.round(alpha * 255)
      }
      g.putImageData(pixels, 0, 0)
      made = canvas
    }
  } catch {
    made = null
  }
  canvases.set(image, made)
  return made
}
