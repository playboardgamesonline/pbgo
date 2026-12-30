import { pictureUrl, type CatalogGame } from "@pbgo/catalog"

/** How wide the image CDN is asked for a thumbnail of a game: a few dozen pixels on the page, twice that for a sharp one on a dense screen. */
const THUMB_WIDTH = 240

/**
 * The picture of a game for `CoverTile`, as the hub's cards choose it (PLT-114) and sized for a small frame: the cover, else the background, which fill the frame (`picture`); else the logo, else the icon, contained on it (`logo`); none for a game with none of them.
 * `width` is for a frame larger than a thumbnail, in the pixels of a dense screen.
 */
export function gameThumb(game: Pick<CatalogGame, "pictures">, width = THUMB_WIDTH): { picture?: string; logo?: string } {
  const picture = pictureUrl(game, "cover", width) ?? pictureUrl(game, "background", width)
  if (picture) return { picture }
  const logo = pictureUrl(game, "logo", width) ?? pictureUrl(game, "icon", width)
  return logo ? { logo } : {}
}
