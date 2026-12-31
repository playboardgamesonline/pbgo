import "server-only"
import { LOGO_PATH, LOGO_VIEWBOX } from "@pbgo/ui/platform/logo"
import sharp from "sharp"
import { MAIL_COLORS } from "../lib/mail-layout"

// The picture a link to a game unfurls with, in a chat or on a social network: the cover of the game in 16:9, framed for that game, with the site's logo in a rounded black frame at its top right, and nothing else (the owner, 2026-12-31).

/** 16:9: close enough to the wide shape that many apps cut a picture to (1.91:1) for them to leave the logo whole */
export const LINK_PREVIEW = { width: 1200, height: 675 }

/** The black frame of the logo, in pixels of the picture: its side, its corner, how far it stands from the two edges, and how much of it the mark takes */
const FRAME = { size: 120, radius: 28, margin: 40, mark: 0.6 }

const [, , MARK_WIDTH, MARK_HEIGHT] = LOGO_VIEWBOX.split(" ").map(Number) as [number, number, number, number]

/** The logo in its frame, as an SVG: transparent around the rounded corners */
function frameSvg(): string {
  const { size, radius, mark } = FRAME
  const scale = (size * mark) / MARK_HEIGHT
  const x = (size - MARK_WIDTH * scale) / 2
  const y = (size - MARK_HEIGHT * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${MAIL_COLORS.page}"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${MAIL_COLORS.text}" fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`
}

/** Where the preview starts, down a cover that is `height` tall once as wide as the preview: `focus` (0 to 1) is in its middle, as far as the cover goes */
export const previewTop = (height: number, focus: number) => Math.round(Math.min(Math.max(focus * height - LINK_PREVIEW.height / 2, 0), Math.max(height - LINK_PREVIEW.height, 0)))

/** The preview of a game from the file of its cover, as a JPEG, the format that every app reads. `focus` is the cover's hotspot in the Studio, what the owner frames the game with. */
export async function linkPreview(cover: Uint8Array, focus = 0.5): Promise<Buffer> {
  const { width, height } = await sharp(cover).metadata()
  // A cover is taller than the preview; a picture that is wider is cut at its sides
  const tall = Math.max(Math.round((height * LINK_PREVIEW.width) / width), LINK_PREVIEW.height)
  return sharp(cover)
    .resize(LINK_PREVIEW.width, tall, { fit: "cover" })
    .extract({ left: 0, top: previewTop(tall, focus), ...LINK_PREVIEW })
    .flatten({ background: MAIL_COLORS.page })
    .composite([{ input: Buffer.from(frameSvg()), top: FRAME.margin, left: LINK_PREVIEW.width - FRAME.margin - FRAME.size }])
    .jpeg({ quality: 88 })
    .toBuffer()
}
