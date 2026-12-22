"use client"

import { Button } from "@pbgo/ui/platform/button"
import { FavoriteMark, FavoriteMarkIcon } from "@pbgo/ui/platform/favorite-mark"
import { toast } from "@pbgo/ui/platform/sonner"
import { toggleFavorite, useFavoriteGames } from "@/lib/favorite-games"
import { FAVORITE_TEXTS } from "@/lib/i18n/favorites"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** Whether a game is a favourite of the member, what its mark says and what a press on it does. */
export function useFavorite(slug: string) {
  const { status, slugs } = useFavoriteGames()
  const words = FAVORITE_TEXTS[useSiteLocale()]
  const on = slugs.includes(slug)
  const toggle = async () => {
    if (!(await toggleFavorite(slug))) toast.error(words.failed)
  }
  return { status, on, label: on ? words.remove : words.add, toggle }
}

/** The mark of a game's card for a signed-in member (`FavoriteMark`): the pink card when the game is one of their favourites, a press adding or removing it. Nothing for a guest, nor before the page knows who the visitor is. */
export function GameFavoriteMark({ slug, className }: { slug: string; className?: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status !== "member") return null
  return <FavoriteMark on={on} label={label} className={className} onToggle={toggle} />
}

/**
 * The mark of a game's page, for a member: a picto beside the big buttons of the head, as tall as they are, so that a game can be starred on a screen that cannot hover too, where a card shows no mark to press. It keeps its place from the first paint and is
 * off until the favourites are read; it goes when they cannot be.
 */
export function GameFavoriteButton({ slug, className }: { slug: string; className?: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status === "none") return null
  return (
    <Button type="button" variant="outline" size="icon-xl" className={className} aria-pressed={on} aria-label={label} title={label} disabled={status === "unknown"} onClick={toggle}>
      <FavoriteMarkIcon on={on} className="size-5" />
    </Button>
  )
}
