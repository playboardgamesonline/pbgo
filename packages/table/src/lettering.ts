"use client"

import { useOptionalSiteSettings } from "@pbgo/core/components/settings-provider"
import { useOptionalBinding } from "@pbgo/core/lib/binding-context"
import { type SettingsFiles, UPLOADED_ACCENT_FONT, UPLOADED_BODY_FONT, UPLOADED_TITLE_FONT } from "@pbgo/core/lib/settings"
import { useMemo } from "react"
import { PLATE_FONT } from "./seat/seat"
import { TABLE_FONT } from "./seat/table-text"

/** The weight of the lettering that lies on the table: the names on the plates, the counts, the pads, the sentences. The bold of the platform's own fonts */
export const LETTERING_WEIGHT = 700

/** The fonts of the lettering on the table, and its weight: the display font for the names, the counts and the pads, the body font for the sentences, and the accent font for what a board writes large in the game's own flourish (a card's name on its face), which is the display font where the game uploaded no accent */
export type Lettering = { display: string; body: string; accent: string; weight: number }

/** The lettering when a game uploaded a display font, a body font and an accent font, or not, and with the fonts it brings itself (`own`, `UI_THEME.lettering`), which an uploaded one goes before, but for its figures: the kit's own font follows each as its fallback (the display font follows the accent), so the lettering reads in it until the uploaded font has loaded, and for a game that uploaded none */
export function lettering({ display, body, accent = false, own }: { display: boolean; body: boolean; accent?: boolean; own?: { display?: string; body?: string; figures?: string } }): Lettering {
  const ownDisplay = own?.display ? `${own.display}, ${PLATE_FONT}` : PLATE_FONT
  const ownBody = own?.body ? `${own.body}, ${TABLE_FONT}` : TABLE_FONT
  const words = display ? `"${UPLOADED_TITLE_FONT}", ${ownDisplay}` : ownDisplay
  const displayFont = own?.figures ? `${own.figures}, ${words}` : words
  return {
    display: displayFont,
    body: body ? `"${UPLOADED_BODY_FONT}", ${ownBody}` : ownBody,
    accent: accent ? `"${UPLOADED_ACCENT_FONT}", ${displayFont}` : displayFont,
    weight: LETTERING_WEIGHT,
  }
}

/**
 * The lettering of a game's table from the font files it uploaded to its Sanity project (`settings`: `displayFontFile`, `bodyFontFile`, `accentFontFile`), which the page declares as `@font-face` under the platform's family names (`fontFaceCss` of core). Pure: `useLettering`
 * reads the game.
 */
export const letteringOf = (files: (Pick<SettingsFiles, "fontBody" | "fontDisplay"> & Partial<Pick<SettingsFiles, "fontAccent">>) | null | undefined): Lettering =>
  lettering({ display: !!files?.fontDisplay, body: !!files?.fontBody, accent: !!files?.fontAccent })

/** The lettering of the game shown: its uploaded fonts, else the fonts it brings, else the kit's own, so that every block that writes on the table writes the way its plates do */
export function useLettering(): Lettering {
  const files = useOptionalSiteSettings()?.files
  const own = useOptionalBinding()?.UI_THEME?.lettering
  const display = !!files?.fontDisplay
  const body = !!files?.fontBody
  const accent = !!files?.fontAccent
  // Only whether a font was uploaded decides the lettering: a new settings object with the same files is the same lettering
  return useMemo(() => lettering({ display, body, accent, own }), [display, body, accent, own])
}
