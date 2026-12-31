import "server-only"
import { LOGO_PATH, LOGO_VIEWBOX } from "@pbgo/ui/platform/logo"
import sharp from "sharp"
import { MAIL_COLORS } from "../lib/mail-layout"

// The picture a link to a game unfurls with, in a chat or on a social network: the cover of the game, whole, with the site's logo in a rounded black frame at its top right, and nothing else (the owner, 2026-12-31).

/** The shape of a cover (4:3), so that nothing of it is cut */
export const LINK_PREVIEW = { width: 1200, height: 900 }

/** The black frame of the logo, in pixels of the picture: its side, its corner, how far it stands from the two edges, and how much of it the mark takes */
const FRAME = { size: 144, radius: 34, margin: 36, mark: 0.6 }

const [, , MARK_WIDTH, MARK_HEIGHT] = LOGO_VIEWBOX.split(" ").map(Number) as [number, number, number, number]

/** The logo in its frame, as an SVG: transparent around the rounded corners */
function frameSvg(): string {
  const { size, radius, mark } = FRAME
  const scale = (size * mark) / MARK_HEIGHT
  const x = (size - MARK_WIDTH * scale) / 2
  const y = (size - MARK_HEIGHT * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${MAIL_COLORS.page}"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${MAIL_COLORS.text}" fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`
}

/** The preview of a game from the file of its cover, as a JPEG, the format that every app reads */
export const linkPreview = (cover: Uint8Array): Promise<Buffer> =>
  sharp(cover)
    .resize(LINK_PREVIEW.width, LINK_PREVIEW.height, { fit: "cover" })
    .flatten({ background: MAIL_COLORS.page })
    .composite([{ input: Buffer.from(frameSvg()), top: FRAME.margin, left: LINK_PREVIEW.width - FRAME.margin - FRAME.size }])
    .jpeg({ quality: 88 })
    .toBuffer()
