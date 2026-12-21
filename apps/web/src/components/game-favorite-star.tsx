"use client"

import { FAVORITES_MAX } from "@pbgo/accounts"
import { FavoriteStar } from "@pbgo/ui/platform/favorite-star"
import { toast } from "@pbgo/ui/platform/sonner"
import { toggleFavorite, useFavoriteGames } from "@/lib/favorite-games"
import { FAVORITE_TEXTS } from "@/lib/i18n/favorites"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** The star of a game's card for a signed-in member (`FavoriteStar`): filled when the game is one of their favourites, a press adding or removing it. Nothing for a guest, nor before the page knows who the visitor is. */
export function GameFavoriteStar({ slug, className }: { slug: string; className?: string }) {
  const { status, slugs } = useFavoriteGames()
  const words = FAVORITE_TEXTS[useSiteLocale()]
  if (status !== "member") return null
  const on = slugs.includes(slug)
  return (
    <FavoriteStar
      on={on}
      label={on ? words.remove : words.add}
      className={className}
      onToggle={async () => {
        const change = await toggleFavorite(slug)
        if (change === "full") toast(words.full(FAVORITES_MAX))
        else if (change === "failed") toast.error(words.failed)
      }}
    />
  )
}
