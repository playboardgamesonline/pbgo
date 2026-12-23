import { createElement } from "react"
import { cardPicture, pictureUrl, type CatalogEntry, type CatalogGame } from "@pbgo/catalog"
import { isNewGame } from "@pbgo/catalog/filter"
import { isBetaGame } from "@pbgo/games/registry"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"
import { GameFavoriteMark } from "@/components/game-favorite-mark"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"

/** "2–5 players", "2 players", "2+ players" (a game whose maximum is not known), in the page's language (`HUB_TEXTS`). */
export function playersLabel(players: { min: number; max: number | null } | undefined | null, locale: SiteLocale = "en"): string | undefined {
  if (!players) return undefined
  return HUB_TEXTS[locale].card.players(players.min, players.max)
}

/** "30 min": a game gives its duration as one figure, in minutes. A figure it does not have is undefined. */
export function durationLabel(minutes: number | undefined | null, locale: SiteLocale = "en"): string | undefined {
  return minutes === undefined || minutes === null ? undefined : HUB_TEXTS[locale].card.minutes(minutes)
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

/**
 * Props of the hub's `GameCard` for an entry of the catalog, the same for every game: what its game in the Studio says (its name, its picture,
 * its players and its duration), then the card's variant, the one thing the registry decides: a live game is a "play" card, any other
 * a "Coming soon" one, and a live game wears the "Beta" badge when its registry entry says `beta` (`isBetaGame`). The `order` of the Studio and the rest only sort the list, the card shows none of them. It goes to `/game/<slug>` like
 * every card: every game of the catalog has a page there, whose button enters the game when it is live.
 */
export function catalogCardProps(entry: CatalogEntry, locale: SiteLocale = "en"): GameCardProps {
  const { game } = entry
  const { card } = HUB_TEXTS[locale]
  return {
    variant: entry.live ? "play" : "soon",
    beta: entry.live && isBetaGame(entry.slug),
    href: hrefIn(`/game/${entry.slug}`, locale),
    name: game.name,
    ...gamePicture(game),
    badges: { soon: card.soon, beta: card.beta },
    players: playersLabel(game.players, locale),
    duration: durationLabel(game.duration, locale),
    short: { players: playersShort(game.players), duration: durationShort(game.duration) },
    // The mark of a favourite, just right of the name, for a signed-in member (drawn in the browser, which knows who it is)
    mark: createElement(GameFavoriteMark, { slug: entry.slug }),
  }
}

/** The players as a phone's card writes them, the same in every language, the icon saying what they are: "2–5", "2", "2+". */
export function playersShort(players: { min: number; max: number | null } | undefined | null): string | undefined {
  if (!players) return undefined
  if (players.max === null) return `${players.min}+`
  return players.max === players.min ? `${players.min}` : `${players.min}–${players.max}`
}

/** The duration as a phone's card writes it, in minutes with the sign of the minute: "20'". */
export function durationShort(minutes: number | undefined | null): string | undefined {
  return minutes == null ? undefined : `${minutes}'`
}

/** How wide the image CDN is asked for the picture of a suggestion of the search field: 96px, twice that for a dense screen. */
const SUGGESTION_PICTURE_WIDTH = 192

/**
 * What a suggestion of the search field of the home draws of a game (`GameSearchBox`): its cover, else its background, filling a small 4:3 frame, else its logo or its icon contained on it (none: a
 * plain frame), its players, its duration and its age in one line ("2–8 players · 45 min · Ages 8+"), and a badge beside its name: "Coming soon" for a game to come, "Beta" for a live game whose registry
 * entry says `beta` (`isBetaGame`), even one just added, "New" for any other live game added in the last `NEW_GAME_DAYS` days (`isNewGame`, at `now`, the moment the page is rendered).
 */
export function suggestionProps(entry: CatalogEntry, now: Date, locale: SiteLocale = "en"): { picture?: string; pictureFills?: boolean; detail?: string; badge?: string } {
  const { game } = entry
  const filling = pictureUrl(game, "cover", SUGGESTION_PICTURE_WIDTH) ?? pictureUrl(game, "background", SUGGESTION_PICTURE_WIDTH)
  const picture = filling ?? pictureUrl(game, "logo", SUGGESTION_PICTURE_WIDTH) ?? pictureUrl(game, "icon", SUGGESTION_PICTURE_WIDTH) ?? undefined
  const { card } = HUB_TEXTS[locale]
  const detail = [playersLabel(game.players, locale), durationLabel(game.duration, locale), game.age === null ? undefined : card.ages(game.age)].filter(Boolean).join(" · ") || undefined
  const badge = !entry.live ? card.soon : isBetaGame(entry.slug) ? card.beta : isNewGame(game, now) ? card.new : undefined
  return { picture, pictureFills: filling !== null, detail, badge }
}
