import { cardPicture, pictureUrl, type CatalogEntry, type CatalogGame } from "@pbgo/catalog"
import { isNewGame } from "@pbgo/catalog/filter"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"
import { LIVE_GAMES_IN_BETA } from "@/site"

/** "2–5 players", "2 players", "2+ players" (a game whose maximum is not known). The platform speaks English; a game's own pages are localized by the game. */
export function playersLabel(players: { min: number; max: number | null } | undefined | null, locale: "en" | "fr" = "en"): string | undefined {
  if (!players) return undefined
  const { min, max } = players
  if (locale === "fr") {
    if (max === null) return `${min}+ joueurs`
    return min === max ? `${max} joueur${max > 1 ? "s" : ""}` : `${min}–${max} joueurs`
  }
  if (max === null) return `${min}+ players`
  return min === max ? `${max} player${max > 1 ? "s" : ""}` : `${min}–${max} players`
}

/** "30 min": a game gives its duration as one figure, in minutes. A figure it does not have is undefined. */
export function durationLabel(minutes: number | undefined | null): string | undefined {
  return minutes === undefined || minutes === null ? undefined : `${minutes} min`
}

/**
 * The picture of a game's card, as `GameCardVisual` (`@pbgo/ui/platform/game-card`) takes it, from the image CDN of the platform's Sanity project (PLT-114):
 * the one that `cardPicture` of the catalog chooses. A cover, else a background, fills the frame (`picture`) with nothing over it; a game that has neither
 * has its logo, else its icon, contained on the plain frame (`logo`); a game with none of them leaves the frame plain. Never two, so the card is told what to
 * draw and chooses nothing. The head of a game's page draws other pictures (`heroPicture`).
 */
export function gamePicture(game: CatalogGame): { picture?: string; logo?: string } {
  const drawn = cardPicture(game)
  if (!drawn) return {}
  return drawn.fills ? { picture: drawn.url } : { logo: drawn.url }
}

/** How wide the image CDN is asked for the pictures of a game's page head: its background across a wide screen, and its logo, drawn at 24rem at the most (twice that for a sharp one on a dense screen). The CDN never makes a picture bigger than its file. */
const HERO_BACKGROUND_WIDTH = 2400
const HERO_LOGO_WIDTH = 800

/**
 * The pictures of the head of a game's page: its background, which is the page's own across the whole width, and its logo, which stands in place of its name. Both are sized for that (`pictureUrl`), not as the card has them. Only the logo: a game that has
 * an icon and no logo has no picture of its name, and the head writes it. A picture the game does not have is left out.
 */
export function heroPicture(game: CatalogGame): { logo?: string; background?: string } {
  return { logo: pictureUrl(game, "logo", HERO_LOGO_WIDTH) ?? undefined, background: pictureUrl(game, "background", HERO_BACKGROUND_WIDTH) ?? undefined }
}

/** The clip of a game's page head (`GameClip`): the first clip of its gallery, with its poster; null when the gallery has none. */
export function clipOf(game: CatalogGame): { video: string; poster: string | null } | null {
  const clip = game.gallery.find((item) => item.kind === "video")
  return clip?.kind === "video" ? { video: clip.url, poster: clip.poster } : null
}

/**
 * Props of the hub's `GameCard` for an entry of the catalog, the same for every game: what its game in the Studio says (its name, its picture,
 * its players and its duration), then the card's variant, the one thing the registry decides: a live game is a "play" card, any other
 * a "Coming soon" one, and a live game wears the "Beta" badge while `LIVE_GAMES_IN_BETA` says so. The `order` of the Studio and the rest only sort the list, the card shows none of them. It goes to `/game/<slug>` like
 * every card: every game of the catalog has a page there, whose button enters the game when it is live.
 */
export function catalogCardProps(entry: CatalogEntry): GameCardProps {
  const { game } = entry
  return {
    variant: entry.live ? "play" : "soon",
    beta: entry.live && LIVE_GAMES_IN_BETA,
    href: `/game/${entry.slug}`,
    name: game.name,
    ...gamePicture(game),
    players: playersLabel(game.players),
    duration: durationLabel(game.duration),
  }
}

/** How wide the image CDN is asked for the picture of a suggestion of the search field: 96px, twice that for a dense screen. */
const SUGGESTION_PICTURE_WIDTH = 192

/**
 * What a suggestion of the search field of the home draws of a game (`GameSearchBox`): its cover, else its background, filling a small 4:3 frame, else its logo or its icon contained on it (none: a
 * plain frame), its players, its duration and its age in one line ("2–8 players · 45 min · Ages 8+"), and a badge beside its name: "Coming soon" for a game to come, "New" for a live game added in the last
 * `NEW_GAME_DAYS` days (`isNewGame`, at `now`, the moment the page is rendered), "Beta" for any other live game while `LIVE_GAMES_IN_BETA` says so.
 */
export function suggestionProps(entry: CatalogEntry, now: Date): { picture?: string; pictureFills?: boolean; detail?: string; badge?: string } {
  const { game } = entry
  const filling = pictureUrl(game, "cover", SUGGESTION_PICTURE_WIDTH) ?? pictureUrl(game, "background", SUGGESTION_PICTURE_WIDTH)
  const picture = filling ?? pictureUrl(game, "logo", SUGGESTION_PICTURE_WIDTH) ?? pictureUrl(game, "icon", SUGGESTION_PICTURE_WIDTH) ?? undefined
  const detail = [playersLabel(game.players), durationLabel(game.duration), game.age === null ? undefined : `Ages ${game.age}+`].filter(Boolean).join(" · ") || undefined
  const badge = !entry.live ? "Coming soon" : isNewGame(game, now) ? "New" : LIVE_GAMES_IN_BETA ? "Beta" : undefined
  return { picture, pictureFills: filling !== null, detail, badge }
}
