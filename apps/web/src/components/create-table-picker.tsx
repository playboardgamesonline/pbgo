"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Add01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { isGameSlug } from "@pbgo/analytics"
import { trackClient } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import type { ComboboxOption } from "@pbgo/ui/platform/combobox"
import { GameSelect } from "@pbgo/ui/platform/game-select"
import { createHref } from "@/lib/create-table"
import { useGamePageTexts, useHomeTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** A button that creates a table from a page that is no game's: it opens the panel of the games (`GameSelect`), and the one that is picked leads to where a table of it is created (`createHref`). */
export function CreateTablePicker({ games }: { games: readonly ComboboxOption[] }) {
  const router = useRouter()
  const locale = useSiteLocale()
  const label = useGamePageTexts().createTitle
  const t = useHomeTexts()
  const [picked, setPicked] = useState<string[]>([])
  return (
    <GameSelect
      options={games}
      value={picked}
      onValueChange={(next) => {
        setPicked(next)
        const game = next[0]
        if (!game) return
        if (isGameSlug(game)) trackClient("game_page_clicked", { game, target: "create_table" })
        router.push(createHref(game, locale))
      }}
      max={1}
      searchPlaceholder={t.searchGames}
      empty={t.noMatch}
      aria-label={t.games}
    >
      <Button size="xl">
        <HugeiconsIcon icon={Add01Icon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
        {label}
      </Button>
    </GameSelect>
  )
}
