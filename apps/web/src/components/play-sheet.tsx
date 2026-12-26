"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { AnyProvider } from "@pbgo/accounts"
import { trackClient } from "@pbgo/analytics/client"
import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { Button } from "@pbgo/ui/platform/button"
import type { LanguageOption } from "@pbgo/ui/platform/lobby-access"
import { LobbyPlayerCount, LobbySettings, type ExpansionOption, type HelperOption, type ModeOption } from "@pbgo/ui/platform/lobby-settings"
import { ModeSwitch } from "@pbgo/ui/platform/mode-switch"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { PLAY_ZONE_MODES, type PlayZoneMode } from "@pbgo/ui/play-zone"
import type { QueueCriteria, QueueMode } from "@pbgo/ui/queue"
import type { Rank } from "@pbgo/ui/ranks"
import { cn } from "@pbgo/ui/utils"
import { showLobby } from "@/lib/create-table"
import { ageRefusalOf } from "@/lib/expansion-locks"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { directionOf } from "@/lib/i18n/locales"
import { useGamePageTexts, useHomeTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { criteriaOf, USUAL_SEARCH, type SearchSettings } from "@/lib/search-criteria"
import { loginHref, useAgeGate } from "./age-gate"
import { RankProgress } from "./rank-progress"
import { TableCreator } from "./table-creator"

/** What the sheet offers of a game: how many may play, what it can be played with, the visitor's rank in it (none for a guest) and whether they sit at a table of it already. */
export type PlaySetup = {
  range: { min: number; max: number }
  expansions: readonly ExpansionOption[]
  helpers: readonly HelperOption[]
  modes: readonly ModeOption[]
  languages: readonly LanguageOption[]
  rank: { rank: Rank | null; progress: { points: number; needed: number } | null } | null
  seated: boolean
  /** What the sign-in offers, for a guest who opens a table (`TableCreator`). */
  providers: readonly AnyProvider[] | null
}

/**
 * What the big "Play" of a game's page opens on a phone: a sheet with the switch of the three kinds of play and, under it, what each lets the visitor choose. Normal and Ranked look for a table (`onSearch`, once the sheet has left, since its button is what becomes the counter): the most players at it, its speed, which
 * Ranked does not have, and its expansions; Ranked says the member's rank first, and tells a guest to sign in. Custom is the space that opens a table of one's own (`TableCreator`), whose sheet leaves for the lobby once it is open; a visitor who sits at a table already is led to it.
 * The three kinds are drawn on one another and one is shown, so the sheet has one height, the switch does not move under the finger that presses it, and what was set stays set.
 */
export function PlaySheet({ open, onClose, slug, name, signedIn, setup, onSearch }: { open: boolean; onClose: () => void; slug: string; name: string; signedIn: boolean; setup: PlaySetup; onSearch: (mode: QueueMode, criteria: QueueCriteria | undefined) => void }) {
  const words = useUiWords()
  const locale = useSiteLocale()
  const t = useGamePageTexts()
  const { demand, dialog } = useAgeGate()
  const [mode, setMode] = useState<PlayZoneMode>("normal")
  const [settings, setSettings] = useState<Record<QueueMode, SearchSettings>>({ normal: USUAL_SEARCH, ranked: USUAL_SEARCH })
  // What is done once the sheet has left: a search, or the way to the lobby
  const then = useRef<(() => void) | null>(null)
  const leaveFor = (next: () => void) => {
    then.current = next
    onClose()
  }

  // The table that Custom opened is the visitor's once the page has been asked again: the sheet leaves for it
  const { seated } = setup
  const wasSeated = useRef(seated)
  useEffect(() => {
    if (open && seated && !wasSeated.current) {
      then.current = showLobby
      onClose()
    }
    wasSeated.current = seated
  }, [open, seated, onClose])

  const search = (kind: QueueMode) => leaveFor(() => onSearch(kind, criteriaOf(kind, settings[kind], setup.range)))
  const pick = (next: PlayZoneMode) => {
    if (next === "custom") trackClient("game_page_clicked", { game: slug, target: "create_table" })
    setMode(next)
  }

  const searchPane = (kind: QueueMode) => (
    <SearchPane
      kind={kind}
      setup={setup}
      settings={settings[kind]}
      onChange={(value) => setSettings((all) => ({ ...all, [kind]: { ...all[kind], ...value } }))}
      onLockedPick={(lock) => void demand(ageRefusalOf(lock))}
    >
      <Button size="2xl" className="w-full" onClick={() => search(kind)}>
        <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
        {t.play}
      </Button>
    </SearchPane>
  )

  return (
    <BottomSheet
      fit
      open={open}
      title={name}
      showTitle
      onClose={onClose}
      onClosed={() => {
        const next = then.current
        then.current = null
        next?.()
      }}
    >
      {/* The sheet is drawn outside the page, whose language and direction it says again */}
      <div lang={locale} dir={directionOf(locale)} className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-gutter pt-3">
          <ModeSwitch aria-label={words.play.whatToPlay} options={PLAY_ZONE_MODES.map((value) => ({ value, label: value === "custom" ? words.play.custom : words.modes[value] }))} value={mode} onValueChange={pick} />
          <p className="mt-3 text-center text-sm text-balance text-muted-foreground">{words.modeHints[mode]}</p>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)]">
          <Pane shown={mode === "normal"}>{searchPane("normal")}</Pane>
          <Pane shown={mode === "ranked"}>
            {signedIn ? (
              searchPane("ranked")
            ) : (
              <>
                <p className="flex flex-1 items-center justify-center py-8 text-center text-balance">{t.rankedMembers}</p>
                <Foot>
                  <Button size="2xl" className="w-full" onClick={() => window.location.assign(loginHref())}>
                    {CHROME_TEXTS[locale].signIn}
                  </Button>
                </Foot>
              </>
            )}
          </Pane>
          <Pane shown={mode === "custom"}>
            {seated ? (
              <Foot>
                <Button size="2xl" className="w-full" onClick={() => leaveFor(showLobby)}>
                  {words.table.yourLobby}
                </Button>
              </Foot>
            ) : (
              <TableCreator slug={slug} live range={setup.range} expansions={setup.expansions} helpers={setup.helpers} modes={setup.modes} languages={setup.languages} signedIn={signedIn} providers={setup.providers} flat sheet bare className="h-auto flex-1 overflow-visible py-0 [--card-spacing:--spacing(3)] *:data-[slot=card-footer]:px-0" />
            )}
          </Pane>
        </div>
      </div>
      {dialog}
    </BottomSheet>
  )
}

/** One kind of play in the sheet: the three share one place, and the ones that are not shown keep their room and what was set in them. */
function Pane({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div inert={!shown} className={cn("col-start-1 row-start-1 flex min-h-0 flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-gutter pt-6", !shown && "invisible")}>
      {children}
    </div>
  )
}

/** The foot of a kind of play: its big button, which stays in view. */
function Foot({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 mt-auto bg-linear-to-t from-background from-60% to-transparent pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
}

/** What a search asks of the table it looks for. `children` is its button. */
function SearchPane({ kind, setup, settings, onChange, onLockedPick, children }: { kind: QueueMode; setup: PlaySetup; settings: SearchSettings; onChange: (value: Partial<SearchSettings>) => void; onLockedPick: (kind: string | undefined) => void; children: ReactNode }) {
  const home = useHomeTexts()
  const locale = useSiteLocale()
  const { range, rank } = setup
  return (
    <>
      {kind === "ranked" && rank && (
        <div className="mb-6 flex flex-col rounded-2xl bg-card p-4">
          <RankProgress rank={rank.rank} progress={rank.progress} locale={locale} />
        </div>
      )}
      {/* The controls reach 12px out of the column of their titles, as far as the big button */}
      <LobbySettings
        className="px-3"
        editable
        speed={kind === "normal"}
        beforeSpeed={range.max > range.min ? <LobbyPlayerCount title={home.maxPlayers} label={home.maxPlayersLabel} range={range} count={settings.maxPlayers ?? range.max} onCountChange={(maxPlayers) => onChange({ maxPlayers })} /> : undefined}
        pace={settings.pace}
        chosen={settings.expansions}
        expansions={setup.expansions}
        onChange={({ pace, expansions }) => onChange({ pace, expansions })}
        onLockedPick={(_id, lock) => onLockedPick(lock.kind)}
      />
      <Foot>{children}</Foot>
    </>
  )
}
