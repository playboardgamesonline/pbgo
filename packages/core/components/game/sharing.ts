"use client"

import { LOGO_PATH, LOGO_VIEWBOX } from "@pbgo/ui/platform/logo"
import { HourglassIcon } from "@hugeicons/core-free-icons"
import { lengthOf } from "@pbgo/ui/results"
import type { SocialName } from "@pbgo/ui/brands"
import { formatDateTime } from "../../lib/format-date"
import type { Locale } from "../../lib/i18n"
import { SHARE_PICTURES, sharePath } from "../../lib/share-page"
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

/** How the image is dressed: the game's logo, its two fonts and the dark its screens stand on, the platform's font and the picture of its crown. */
export type ShareLook = { logo: string | null; display: string; body: string; ground: string; brand: string; crown: string }

export type ShareResult = {
  lines: ShareRow[]
  /** The name of the game, written where its logo would be when it has none or it does not load */
  title: string
  /** The table lost together and has no winner */
  lost?: boolean
  /** The game counts points: without them neither a score nor a rank is written */
  scored: boolean
  /** How long the game lasted, in seconds; nothing is written while it is not known */
  seconds?: number | null
}

const SYSTEM_FONT = "system-ui, sans-serif"
const CREAM = "#f3ecd6"
const cream = (alpha: number) => `rgba(243,236,214,${alpha})`

/** The platform, named beside its mark. */
const PLATFORM = "Play Board Games Online"

/** The image, in pixels: the table over the whole of it */
const W = 1600
const H = 1200
/** The margin of everything written on it */
const MARGIN = 64
/** Where the cards and the players stand in it, clear of what is written at the top and at the foot */
const TABLE_ROOM = { left: MARGIN, top: 168, right: W - MARGIN, bottom: 930 }
/** Where the dark of the table begins to come over it, and how much of the table it leaves at the very foot */
const FOOT = 820
const FOOT_DARK = 0.88
/** The side of the black tile the mark of the platform stands on, and the tile's black */
const TILE = 32
const TILE_BLACK = "#060606"

/** How wide the crown is, and the gap between it and the names */
const CROWN = 64
const CROWN_GAP = 20

/** The rows of the others at the right of the foot: two in a column, three where two would leave a hole, more for a large table, how wide a column is, the gap before it and how tall a row. */
const rowsFor = (others: number) => (others > 9 ? 4 : others > 6 || others === 3 ? 3 : 2)
const COLUMN_GAP = 56
const ROW = 58

/** What the game looks like where `element` stands: its fonts as the browser resolved them, and `dark`, the dark of its table (`tableDark`), so that the foot of the image is of one colour with the photo; the dark of its screens while it is not known. */
export function shareLookOf(logo: string | null, crown: string, dark: string | null = null, element: Element | null = document.querySelector("main")): ShareLook {
  const probe = document.createElement("span")
  probe.className = "font-display bg-surface-dark"
  const holder = element ?? document.body
  holder.appendChild(probe)
  const style = getComputedStyle(probe)
  const platform = document.createElement("span")
  platform.className = "brand-type"
  platform.style.fontFamily = "var(--font-body)"
  holder.appendChild(platform)
  const brand = getComputedStyle(platform).fontFamily || SYSTEM_FONT
  platform.remove()
  const look = { logo, crown, brand, display: style.fontFamily || SYSTEM_FONT, ground: dark || style.backgroundColor || "#0d1729", body: getComputedStyle(holder).fontFamily || SYSTEM_FONT }
  probe.remove()
  return look
}

/** A picture, readable by a canvas; null when it does not load. The `q` keeps it apart from the copy of the page, which the browser may have kept without the right to read its pixels. */
function loadPicture(src: string): Promise<HTMLImageElement | null> {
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
  const h = Math.min(120, 280 / ratio, Math.sqrt(20000 / ratio))
  return { width: h * ratio, height: h }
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

/** The platform's icon of a length of time, `size` tall, in the colour of the text beside it. */
function drawHourglass(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  for (const [, { d }] of HourglassIcon) if (typeof d === "string") ctx.stroke(new Path2D(d))
  ctx.restore()
}

/** The photo of the table over the whole image, and the dark of the same table over its foot, where the names are written: an eased curve, so that no edge shows where it begins. */
function drawTable(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, ground: string) {
  const ratio = Math.max(W / source.width, H / source.height)
  const w = source.width * ratio
  const h = source.height * ratio
  ctx.drawImage(source, (W - w) / 2, (H - h) / 2, w, h)
  const foot = document.createElement("canvas")
  foot.width = W
  foot.height = H - FOOT
  const dark = foot.getContext("2d")!
  dark.fillStyle = ground
  dark.fillRect(0, 0, W, H - FOOT)
  const fade = dark.createLinearGradient(0, 0, 0, H - FOOT)
  for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgba(0,0,0,${(Math.min(1, i / 5) ** 2 * (3 - 2 * Math.min(1, i / 5)) * FOOT_DARK).toFixed(3)})`)
  dark.globalCompositeOperation = "destination-in"
  dark.fillStyle = fade
  dark.fillRect(0, 0, W, H - FOOT)
  ctx.drawImage(foot, 0, FOOT)
}

/**
 * The picture of a finished game, in the game's own look: its logo at the top left of the table as the players left it, the platform at the top right, and at the foot, on the dark of the table, the winners, large, with a crown at the right of their names and how it ended, and the others at the right in short columns.
 * A game that counts no points has no score and no rank. `lost`: the table lost together and has no winner, so no crown is drawn, the whole table is named and the headline says defeat.
 */
export async function shareImage({ lines, title, lost = false, scored, seconds }: ShareResult, look: ShareLook, photo: HTMLCanvasElement | null, locale: Locale, t: ShareText): Promise<Blob> {
  const [logo, crown] = await Promise.all([
    look.logo ? loadPicture(look.logo) : null,
    lost ? null : loadPicture(look.crown),
    document.fonts?.load(`400 80px ${look.display}`).catch(() => null),
    document.fonts?.load(`400 30px ${look.body}`).catch(() => null),
    document.fonts?.load(`600 32px ${look.brand}`).catch(() => null),
  ])
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const ctx = c.getContext("2d")!
  ctx.fillStyle = look.ground
  ctx.fillRect(0, 0, W, H)
  const source = photo ?? document.querySelector<HTMLCanvasElement>(`#${TABLE_CANVAS_ID} canvas`)
  if (source) drawTable(ctx, source, look.ground)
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

  // Where it was played, when and for how long, stuck to the top right: the name of the platform after its mark on a small black tile, over the date and the length of the game
  let end = W - MARGIN
  const nameY = MARGIN + 25
  const dateY = nameY + 42
  ctx.textAlign = "right"
  ctx.font = `600 32px ${look.brand}`
  ctx.fillStyle = CREAM
  ctx.fillText(PLATFORM, end, nameY)
  const tileX = end - ctx.measureText(PLATFORM).width - 12 - TILE
  const tileY = nameY - 11 - TILE / 2
  ctx.fillStyle = TILE_BLACK
  ctx.beginPath()
  ctx.roundRect(tileX, tileY, TILE, TILE, 9)
  ctx.fill()
  const [, , markWidth, markHeight] = LOGO_VIEWBOX.split(" ").map(Number) as [number, number, number, number]
  const scale = (TILE * 0.66) / markHeight
  ctx.save()
  ctx.translate(tileX + (TILE - markWidth * scale) / 2, tileY + (TILE - markHeight * scale) / 2)
  ctx.scale(scale, scale)
  ctx.fillStyle = "#ffffff"
  ctx.fill(new Path2D(LOGO_PATH), "evenodd")
  ctx.restore()
  ctx.font = `500 24px ${look.brand}`
  ctx.fillStyle = cream(0.75)
  if (seconds) {
    const length = lengthOf(seconds)
    ctx.fillText(length, end, dateY)
    end -= ctx.measureText(length).width + 30
    drawHourglass(ctx, end, dateY - 20, 24, cream(0.75))
    end -= 20
  }
  ctx.fillText(formatDateTime(new Date(), locale), end, dateY)

  const winners = lines.filter((j) => j.winner)
  // A table that lost together has nobody to crown: it is named whole, and nobody is left for the right of the foot
  const named = lost ? lines : winners
  const others = lost ? [] : lines.filter((j) => !j.winner)
  const most = rowsFor(others.length)
  const columns = Math.ceil(others.length / most)
  // Fewer columns have more room each, so that a usual name is read whole beside a score of three digits
  const column = columns > 2 ? 330 : 400

  // The winners, at the left of the foot
  ctx.textAlign = "left"
  if (named.length) {
    // Each name in the colour of its seat, and what stands between two of them in the cream of the texts
    const pieces = named.flatMap((g, i) => [
      ...(i ? [{ text: i === named.length - 1 ? " & " : ", ", color: cream(0.7) }] : []),
      { text: g.nickname, color: lighten(g.color, 0.25) },
    ])
    const names = pieces.map((piece) => piece.text).join("")
    // The crown of the platform, the one its boards and its end screen wear, small, just after the names
    const worn = crown && winners.length ? CROWN : 0
    const room = W - 2 * MARGIN - (columns ? columns * column + 40 : 0) - (worn ? worn + CROWN_GAP : 0)
    ctx.font = `400 92px ${look.display}`
    // The names of a whole table are long: the line shrinks until it fits, down to a size that is still read, then it is cut
    const size = Math.max(40, Math.floor(92 * Math.min(1, room / Math.max(ctx.measureText(names).width, 1))))
    ctx.font = `400 ${size}px ${look.display}`
    let x = MARGIN
    for (const { text, color } of pieces) {
      const left = MARGIN + room - x
      if (left < size) break
      ctx.fillStyle = color
      const written = clip(ctx, text, left)
      ctx.fillText(written, x, 1092)
      x += ctx.measureText(written).width
    }
    if (crown && worn) ctx.drawImage(crown, x + CROWN_GAP, 1092 - size * 0.43 - (worn * crown.naturalHeight) / Math.max(1, crown.naturalWidth) / 2, worn, (worn * crown.naturalHeight) / Math.max(1, crown.naturalWidth))
    ctx.font = `400 38px ${look.body}`
    ctx.fillStyle = cream(0.8)
    const points = named[0]!.total
    ctx.fillText(scored ? t(lost ? "shareHeadlineDefeat" : "shareHeadline", { points }) : t(lost ? "defeatTitle" : "victoryTitle", { points }), MARGIN, 1146)
  }

  // The others, at the right, read down each column
  const rows = Math.min(most, others.length)
  const top = 1146 - (rows - 1) * ROW
  others.forEach((j, i) => {
    const left = W - MARGIN - (columns - Math.floor(i / most)) * column + COLUMN_GAP
    const right = left + column - COLUMN_GAP
    const y = top + (i % most) * ROW
    let start = left
    let edge = right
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
      edge -= ctx.measureText(score).width + 16
    }
    ctx.textAlign = scored ? "left" : "right"
    ctx.font = `400 40px ${look.display}`
    ctx.fillStyle = lighten(j.color, 0.35)
    ctx.fillText(clip(ctx, j.nickname, edge - start), scored ? start : right, y)
  })

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("capture"))), "image/png"))
}

export async function generateShareImage(result: ShareResult, look: ShareLook, name: string, locale: Locale, t: ShareText) {
  const blob = await shareImage(result, look, captureGamePhoto(W, H, TABLE_ROOM), locale, t)
  return new File([blob], `${name}.png`, { type: "image/png" })
}

/** The picture as a JPEG of the size a shared picture is kept at: a tenth of the weight of the file. */
async function shareJpeg(file: File): Promise<Blob> {
  const { width, height } = SHARE_PICTURES.picture
  const picture = await createImageBitmap(file)
  const c = document.createElement("canvas")
  c.width = width
  c.height = height
  const ctx = c.getContext("2d")!
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(picture, 0, 0, width, height)
  picture.close()
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("capture"))), "image/jpeg", 0.9))
}

/** How long the post waits for the picture to be kept, in milliseconds: past it, it opens with the link of the game */
const UPLOAD_MOST = 8000

/** Keeps the picture of a finished table on the site and gives the address of its page, for the link of a post; throws when the site does not keep it. */
export async function uploadShare(slug: string, code: string, file: File, locale: Locale): Promise<string> {
  const response = await fetch(`/api/${slug}/games/${code}/share`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: await shareJpeg(file), signal: AbortSignal.timeout(UPLOAD_MOST) })
  if (!response.ok) throw new Error(`share ${response.status}`)
  const { id } = (await response.json()) as { id: string }
  return `${window.location.origin}${sharePath(slug, id, locale)}`
}

export function canShare(file: File) {
  return typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] })
}

/**
 * Where a network writes a post about a game, its text and its link filled in: the page of the shared game, whose picture the network draws, since none of them takes a picture itself. Instagram has no such address, so its button leads to the site.
 */
export function socialPostUrl(social: SocialName, text: string, link: string): string {
  const q = encodeURIComponent
  switch (social) {
    case "whatsapp":
      return `https://wa.me/?text=${q(`${text}\n${link}`)}`
    case "threads":
      return `https://www.threads.com/intent/post?text=${q(text)}&url=${q(link)}`
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${q(link)}`
    case "reddit":
      return `https://www.reddit.com/submit?url=${q(link)}&title=${q(text)}`
    case "instagram":
      return "https://www.instagram.com/"
  }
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
