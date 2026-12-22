"use client"

import { Button } from "@pbgo/ui/platform/button"
import { FavoriteStar, FavoriteStarIcon } from "@pbgo/ui/platform/favorite-star"
import { toast } from "@pbgo/ui/platform/sonner"
import { toggleFavorite, useFavoriteGames } from "@/lib/favorite-games"
import { FAVORITE_TEXTS } from "@/lib/i18n/favorites"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** Whether a game is a favourite of the member, what its star says and what a press on it does. */
export function useFavorite(slug: string) {
  const { status, slugs } = useFavoriteGames()
  const words = FAVORITE_TEXTS[useSiteLocale()]
  const on = slugs.includes(slug)
  const toggle = async () => {
    if (!(await toggleFavorite(slug))) toast.error(words.failed)
  }
  return { status, on, label: on ? words.remove : words.add, toggle }
}

/** The star of a game's card for a signed-in member (`FavoriteStar`): filled when the game is one of their favourites, a press adding or removing it. Nothing for a guest, nor before the page knows who the visitor is. */
export function GameFavoriteStar({ slug, className }: { slug: string; className?: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status !== "member") return null
  return <FavoriteStar on={on} label={label} className={className} onToggle={toggle} />
}

/**
 * The star of a game's page, for a member: a picto beside the big buttons of the head, as tall as they are, so that a game can be starred on a screen that cannot hover too, where a card shows no star to press. It keeps its place from the first paint and is
 * off until the favourites are read; it goes when they cannot be.
 */
export function GameFavoriteButton({ slug, className }: { slug: string; className?: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status === "none") return null
  return (
    <Button type="button" variant="outline" size="icon-xl" className={className} aria-pressed={on} aria-label={label} title={label} disabled={status === "unknown"} onClick={toggle}>
      <FavoriteStarIcon on={on} className={on ? "size-5 text-piece-red" : "size-5"} />
    </Button>
  )
}
