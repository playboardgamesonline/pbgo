"use client"

import { useRail } from "@pbgo/core/lib/use-rail"
import { useMatches } from "@/lib/use-matches"

/** A phone, upright or sideways: the compact layout of the games (`short`, `packages/core/styles/game.css`) and the screens before the board, which stand upright. */
const SMALL_SCREEN = "(max-height: 30rem), (max-width: 48rem)"

/** How wide the social panel is, in px, where nothing under it is wider. */
const PANEL_WIDTH = 320

/**
 * How the social dock stands on the screen of a game (`inGame`), for a member (`SiteSocial`) and for a guest (`GuestSocial`) alike. On a phone the closed dock is the picture alone (`pictureOnly`): the panel is opened from its menu. Elsewhere the panel
 * covers what is under it whole, the chat at the foot included: as wide as the chat where that is wider than the panel (the column of information and 3rem, or 22rem in a corner), and as near the foot of the window as its top is from the top.
 */
export function useGamePanel(inGame: boolean): { pictureOnly: boolean; openWidth: number; margin: number | undefined } {
  const smallScreen = useMatches(SMALL_SCREEN)
  const rail = useRail()
  return {
    pictureOnly: inGame && smallScreen,
    openWidth: !inGame || smallScreen ? PANEL_WIDTH : Math.max(PANEL_WIDTH, rail > 0 ? rail + 48 : 348),
    margin: !inGame ? undefined : smallScreen ? 24 : 40,
  }
}
