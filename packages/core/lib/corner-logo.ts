/** The box the logo of a game is drawn in at the top left of its screen, in pixels: wide logos and square ones cover the same `area`, so that neither looks smaller than the other */
export const CORNER_LOGO = { area: 7500, maxWidth: 176, maxHeight: 80 } as const

/** How tall a logo is drawn, from the size of its picture, which Sanity writes in its address (`…-1200x400.png`, and `rect=x,y,width,height` when it is cropped in the Studio): the height at which it covers `CORNER_LOGO.area`, inside the box; the height of a logo twice as wide as tall when the address does not say */
export function cornerLogoHeight(src: string): number {
  const size = /[?&]rect=\d+(?:,|%2C)\d+(?:,|%2C)(\d+)(?:,|%2C)(\d+)/i.exec(src) ?? /-(\d+)x(\d+)\.\w+(?:\?|$)/.exec(src)
  const ratio = size && Number(size[2]) > 0 ? Number(size[1]) / Number(size[2]) : 2
  if (!(ratio > 0)) return cornerLogoHeight("")
  return Math.round(Math.min(CORNER_LOGO.maxHeight, CORNER_LOGO.maxWidth / ratio, Math.sqrt(CORNER_LOGO.area / ratio)))
}

/** The address of a logo that comes with the code of a game that has no Sanity project yet (`SETTINGS_DEFAULTS.logo`), from what the import of the picture gives: its size is written in it, as Sanity writes it, so that it is drawn as large as any other */
export const bundledLogo = (picture: string | { src: string; width: number; height: number }): string => (typeof picture === "string" ? picture : `${picture.src}?rect=0,0,${picture.width},${picture.height}`)
