"use client"

import { formatDateTime } from "../../lib/format-date"
import type { Locale } from "../../lib/i18n"
import { pointsKey } from "../../lib/game-over"
import { captureGamePhoto, TABLE_CANVAS_ID } from "../../lib/photo"

export type ShareRow = {
  rank: number
  nickname: string
  color: string
  total: number
  winner: boolean
}

/** The texts drawn on the image, in the visitor's language: the page's `useText()`, narrowed to the keys the image uses. */
export type ShareText = (key: "shareHeadline" | "shareHeadlineDefeat" | "victoryTitle" | "defeatTitle" | "pointShort" | "pointsShort", params: { points: number }) => string

/** How the image is dressed: the game's logo, its two fonts and the dark its screens stand on. */
export type ShareLook = { logo: string | null; display: string; body: string; ground: string }

export type ShareResult = {
  lines: ShareRow[]
  /** The name of the game, written where its logo would be when it has none or it does not load */
  title: string
  /** The table lost together and has no winner */
  lost?: boolean
  /** The game counts points: without them neither a score nor a rank is written */
  scored: boolean
}

const SYSTEM_FONT = "system-ui, sans-serif"
const CREAM = "#f3ecd6"
const cream = (alpha: number) => `rgba(243,236,214,${alpha})`

/** The address the image leads to, for whoever sees it. */
const SITE = "playboardgamesonline.app"

/** The image, in pixels, the photo of the table at its top and the margin of everything written on it. */
const W = 1600
const H = 1200
const PHOTO_H = 1010
/** The photo is taken a little farther than the board stands, so that the logo and the names cover its edges and not the cards. */
const PHOTO_DISTANCE = 1.14
const PHOTO_FADE = 130
const MARGIN = 64

/** The rows of the others at the right of the foot: how many in a column (more for a large table), how wide a column is, the gap before it and how tall a row. */
const rowsFor = (others: number) => (others > 6 ? 4 : 3)
const COLUMN = 330
const COLUMN_GAP = 56
const ROW = 54

/** What the game looks like where `element` stands: its fonts as the browser resolved them, and its dark. */
export function shareLookOf(logo: string | null, element: Element | null = document.querySelector("main")): ShareLook {
  const probe = document.createElement("span")
  probe.className = "font-display bg-surface-dark"
  const holder = element ?? document.body
  holder.appendChild(probe)
  const style = getComputedStyle(probe)
  const look = { logo, display: style.fontFamily || SYSTEM_FONT, ground: style.backgroundColor || "#0d1729", body: getComputedStyle(holder).fontFamily || SYSTEM_FONT }
  probe.remove()
  return look
}

/** The logo, readable by a canvas; null when it does not load. The `q` keeps it apart from the copy of the page, which the browser may have kept without the right to read its pixels. */
function loadLogo(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = `${src}${src.includes("?") ? "&" : "?"}q=95`
  })
}

/** How large a logo is drawn: every logo covers about the same area, whatever its shape. */
export function shareLogoSize(width: number, height: number) {
  const ratio = width > 0 && height > 0 ? width / height : 2
  const h = Math.min(240, 520 / ratio, Math.sqrt(76000 / ratio))
  return { width: h * ratio, height: h }
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, y: number, l: number) {
  const h = l * 0.78
  const x = cx - l / 2
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + h * 0.25)
  ctx.lineTo(x + l * 0.27, y + h * 0.55)
  ctx.lineTo(cx, y)
  ctx.lineTo(x + l * 0.73, y + h * 0.55)
  ctx.lineTo(x + l, y + h * 0.25)
  ctx.lineTo(x + l, y + h)
  ctx.closePath()
  ctx.fill()
}

function lighten(hex: string, t: number) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16)
  if (Number.isNaN(n)) return hex
  const m = (v: number) => Math.round(v + (255 - v) * t)
  return `rgb(${m((n >> 16) & 255)}, ${m((n >> 8) & 255)}, ${m(n & 255)})`
}

/** The text as it is, or cut with an ellipsis where it is wider than `room`. */
function clip(ctx: CanvasRenderingContext2D, text: string, room: number) {
  if (ctx.measureText(text).width <= room) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > room) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

/** The photo of the table over the whole width, its foot fading out so that the dark under it has no edge. */
function fadedPhoto(source: HTMLCanvasElement) {
  const c = document.createElement("canvas")
  c.width = W
  c.height = PHOTO_H
  const ctx = c.getContext("2d")!
  const ratio = Math.max(W / source.width, PHOTO_H / source.height)
  const w = source.width * ratio
  const h = source.height * ratio
  ctx.drawImage(source, (W - w) / 2, (PHOTO_H - h) / 2, w, h)
  const fade = ctx.createLinearGradient(0, PHOTO_H - PHOTO_FADE, 0, PHOTO_H)
  fade.addColorStop(0, "rgba(0,0,0,0)")
  fade.addColorStop(1, "rgba(0,0,0,1)")
  ctx.globalCompositeOperation = "destination-out"
  ctx.fillStyle = fade
  ctx.fillRect(0, PHOTO_H - PHOTO_FADE, W, PHOTO_FADE)
  return c
}

/**
 * The picture of a finished game, in the game's own look: its logo at the top left of the table as the players left it, and at the foot, on the game's dark, the winners under a crown, large, with how it ended, and the others at the right in short columns.
 * A game that counts no points has no score and no rank. `lost`: the table lost together and has no winner, so no crown is drawn, the whole table is named and the headline says defeat.
 */
export async function shareImage({ lines, title, lost = false, scored }: ShareResult, look: ShareLook, photo: HTMLCanvasElement | null, locale: Locale, t: ShareText): Promise<Blob> {
  const [logo] = await Promise.all([
    look.logo ? loadLogo(look.logo) : null,
    document.fonts?.load(`400 80px ${look.display}`).catch(() => null),
    document.fonts?.load(`400 30px ${look.body}`).catch(() => null),
  ])
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const ctx = c.getContext("2d")!
  ctx.fillStyle = look.ground
  ctx.fillRect(0, 0, W, H)
  const source = photo ?? document.querySelector<HTMLCanvasElement>(`#${TABLE_CANVAS_ID} canvas`)
  if (source) ctx.drawImage(fadedPhoto(source), 0, 0)
  const above = ctx.createLinearGradient(0, 0, 0, 240)
  above.addColorStop(0, "rgba(0,0,0,0.45)")
  above.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = above
  ctx.fillRect(0, 0, W, 240)
  ctx.textBaseline = "alphabetic"

  // The game, at the top left as on its screen
  ctx.textAlign = "left"
  if (logo) {
    const size = shareLogoSize(logo.naturalWidth, logo.naturalHeight)
    ctx.drawImage(logo, MARGIN, MARGIN - 8, size.width, size.height)
  } else {
    ctx.font = `400 64px ${look.display}`
    ctx.fillStyle = CREAM
    ctx.fillText(title, MARGIN, 116)
  }

  // Where it was played, and when
  ctx.textAlign = "right"
  ctx.font = `600 32px ${look.body}`
  ctx.fillStyle = cream(0.9)
  ctx.fillText(SITE, W - MARGIN, 92)
  ctx.font = `400 26px ${look.body}`
  ctx.fillStyle = cream(0.6)
  ctx.fillText(formatDateTime(new Date(), locale), W - MARGIN, 132)

  const winners = lines.filter((j) => j.winner)
  // A table that lost together has nobody to crown: it is named whole, and nobody is left for the right of the foot
  const named = lost ? lines : winners
  const others = lost ? [] : lines.filter((j) => !j.winner)
  const most = rowsFor(others.length)
  const columns = Math.ceil(others.length / most)

  // The winners, at the left of the foot
  ctx.textAlign = "left"
  if (named.length) {
    if (!lost) {
      ctx.fillStyle = "#f2c14e"
      drawCrown(ctx, MARGIN + 32, 944, 64)
    }
    // Each name in the colour of its seat, and what stands between two of them in the cream of the texts
    const pieces = named.flatMap((g, i) => [
      ...(i ? [{ text: i === named.length - 1 ? " & " : ", ", color: cream(0.7) }] : []),
      { text: g.nickname, color: lighten(g.color, 0.25) },
    ])
    const names = pieces.map((piece) => piece.text).join("")
    const room = W - 2 * MARGIN - (columns ? columns * COLUMN + 40 : 0)
    ctx.font = `400 92px ${look.display}`
    // The names of a whole table are long: the line shrinks until it fits, down to a size that is still read, then it is cut
    const size = Math.max(40, Math.floor(92 * Math.min(1, room / Math.max(ctx.measureText(names).width, 1))))
    ctx.font = `400 ${size}px ${look.display}`
    let x = MARGIN
    for (const { text, color } of pieces) {
      const left = MARGIN + room - x
      if (left < size) break
      ctx.fillStyle = color
      ctx.fillText(clip(ctx, text, left), x, 1092)
      x += ctx.measureText(text).width
    }
    ctx.font = `400 38px ${look.body}`
    ctx.fillStyle = cream(0.8)
    const points = named[0]!.total
    ctx.fillText(scored ? t(lost ? "shareHeadlineDefeat" : "shareHeadline", { points }) : t(lost ? "defeatTitle" : "victoryTitle", { points }), MARGIN, 1146)
  }

  // The others, at the right, read down each column
  const rows = Math.min(most, others.length)
  const top = 1146 - (rows - 1) * ROW
  others.forEach((j, i) => {
    const left = W - MARGIN - (columns - Math.floor(i / most)) * COLUMN + COLUMN_GAP
    const right = left + COLUMN - COLUMN_GAP
    const y = top + (i % most) * ROW
    let start = left
    let end = right
    if (scored) {
      ctx.font = `400 30px ${look.body}`
      ctx.textAlign = "left"
      ctx.fillStyle = cream(0.5)
      ctx.fillText(String(j.rank), left, y)
      start += 40
      ctx.textAlign = "right"
      ctx.fillStyle = cream(0.85)
      const score = t(pointsKey(j.total), { points: j.total })
      ctx.fillText(score, right, y)
      end -= ctx.measureText(score).width + 16
    }
    ctx.textAlign = scored ? "left" : "right"
    ctx.font = `400 40px ${look.display}`
    ctx.fillStyle = lighten(j.color, 0.35)
    ctx.fillText(clip(ctx, j.nickname, end - start), scored ? start : right, y)
  })

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("capture"))), "image/png"))
}

export async function generateShareImage(result: ShareResult, look: ShareLook, name: string, locale: Locale, t: ShareText) {
  const blob = await shareImage(result, look, captureGamePhoto(W, PHOTO_H, PHOTO_DISTANCE), locale, t)
  return new File([blob], `${name}.png`, { type: "image/png" })
}

export function canShare(file: File) {
  return typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] })
}

export async function shareFile(file: File, text: string, title: string) {
  await navigator.share({ files: [file], title, text })
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement("a")
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function copyImage(file: File) {
  await navigator.clipboard.write([new ClipboardItem({ "image/png": file })])
}
