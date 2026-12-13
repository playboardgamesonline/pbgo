import "server-only"
import { LOGO_PATH, LOGO_VIEWBOX } from "@pbgo/ui/platform/logo"
import sharp from "sharp"
import { MAIL_COLORS } from "../lib/mail-layout"

// The logo the e-mails show (`mail-layout.ts`), as a PNG, since a mail client shows no SVG: the white mark of the navbar in the middle of a square of the page's black. Square and opaque, so that it reads the same on a light or a dark mailbox,
// and so that the same picture serves as the profile picture of the sending address (docs/accounts.md, "The e-mails").

/** The SVG of the picture: the mark at 60% of the height of the square, centred. */
export function mailLogoSvg(size: number): string {
  const [, , width, height] = LOGO_VIEWBOX.split(" ").map(Number) as [number, number, number, number]
  const scale = (size * 0.6) / height
  const x = (size - width * scale) / 2
  const y = (size - height * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${MAIL_COLORS.page}"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${MAIL_COLORS.text}" fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`
}

/** The PNG, `size` pixels square (the e-mails draw it at 40 CSS pixels: 120 covers a screen of three device pixels). */
export const mailLogoPng = (size = 120): Promise<Buffer> => sharp(Buffer.from(mailLogoSvg(size))).png().toBuffer()
