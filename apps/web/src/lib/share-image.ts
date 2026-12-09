import picture from "./share-image.png"

/**
 * The picture a link to the site unfurls with, in a chat, a social network or a list of pinned links (`og:image`, `twitter:image`): the title of the home as the home draws it (`display-title`, with its coin, heart,
 * die and cards, still), its perks under it and the logo at the top left, on the page's black, 1200 × 630. It was taken from the home itself in a browser, so it is the platform's own look and nothing made up.
 * The hub's layout gives it to every page, and a page that writes its own `openGraph` (a game's, a shelf's) names it again when it has no picture of its own: Next replaces a page's `openGraph` whole.
 * A static import: Next serves it under `/_next/static/media/` with a hash of its content, so a new picture is a new address and the caches of the networks read it again.
 */
export const SHARE_IMAGE = {
  url: picture.src,
  width: picture.width,
  height: picture.height,
  alt: "Play your favorite board games online · Play Board Games Online",
} as const
