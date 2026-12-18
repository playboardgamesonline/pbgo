import "server-only"
import { LOGO_PATH, LOGO_VIEWBOX } from "@pbgo/ui/platform/logo"
import sharp from "sharp"
import { MAIL_COLORS } from "../lib/mail-layout"

// The logo the e-mails show (`mail-layout.ts`), as a PNG, since a mail client shows no SVG: the white mark of the navbar in the middle of a square of the page's black. Square and opaque, so that it reads the same on a light or a dark mailbox,
// and so that the same picture serves as the profile picture of the sending address (docs/accounts.md, "The e-mails").

/** The SVG of the picture: the mark at 60% of the height of the square, centred. */
export function mailLogoSvg(size: number): string {
  return markSvg(size, size, size * 0.6)
}

/** The mark, `markHeight` pixels tall, in the middle of a `width` by `height` rectangle of the page's black. */
function markSvg(width: number, height: number, markHeight: number): string {
  const [, , logoWidth, logoHeight] = LOGO_VIEWBOX.split(" ").map(Number) as [number, number, number, number]
  const scale = markHeight / logoHeight
  const x = (width - logoWidth * scale) / 2
  const y = (height - logoHeight * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${MAIL_COLORS.page}"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${MAIL_COLORS.text}" fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`
}

/** The launch screen of the web app on an iPhone or an iPad (`apple-touch-startup-image`), `width` by `height` device pixels: the page's black with the mark in the middle, a fifth of the shorter side tall, so that the app opens on black and never on white. */
export const appSplashPng = (width: number, height: number): Promise<Buffer> =>
  sharp(Buffer.from(markSvg(width, height, Math.round(Math.min(width, height) * 0.2)))).png({ palette: true }).toBuffer()

/** The PNG, `size` pixels square (the e-mails draw it at 40 CSS pixels: 120 covers a screen of three device pixels). */
export const mailLogoPng = (size = 120): Promise<Buffer> => sharp(Buffer.from(mailLogoSvg(size))).png().toBuffer()
