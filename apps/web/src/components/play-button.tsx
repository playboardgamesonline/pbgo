"use client"

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react"
import { ArrowDown01Icon, Cancel01Icon, DiceIcon, PlayIcon, SlidersHorizontalIcon, TrophyIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import type { AgeRefusal } from "@pbgo/accounts"
import { useAccount } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { SEARCH_HASH } from "@pbgo/core/lib/site-url"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@pbgo/ui/platform/dropdown-menu"
import { NavbarMainAction } from "@pbgo/ui/platform/navbar"
import { QueueButton, QueueTimer } from "@pbgo/ui/platform/queue"
import type { QueueCriteria, QueueMode } from "@pbgo/ui/queue"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { PLAY_ZONE_MODES, type PlayZoneMode } from "@pbgo/ui/play-zone"
import { showLobby } from "@/lib/create-table"
import { OPEN_TO_ANYONE } from "@pbgo/core/lib/table-settings"
import { leaveQueue, startSearch, useQueue, useQueueSeconds } from "@/lib/matchmaking"
import { useAgeGate } from "./age-gate"
import { useOpenTable } from "./open-table"
import { PlaySheet, type PlaySetup } from "./play-sheet"
import { useSitDown } from "./sit-down"

// The one button of a game's page that makes the visitor look for a table of that game, "Play", with a play icon at its left and an arrow at its right. A press unrolls the three kinds of play, Normal, Ranked and Custom, each with a line that says what it is. Custom opens a table of the visitor's own at once, as a table is by default (`useOpenTable`), and the page scrolls to its lobby, where they invite and set it; a visitor who sits at a table already is led to their lobby. Normal and Ranked start the search: it sits the visitor
// at a table of the game, a public lobby that waits or one they open (`startSearch` of `lib/matchmaking.ts`, where the search is kept for every page of the hub), and the button becomes a counter of the time they wait with a cross that stops it (`QueueButton`). A visitor looks for tables through one
// search at a time: the button counts when that search has this game among its games, whichever page and kind began it (the signed-in home searches several games at once), and on any other search the button starts a search of this game, in place of the first. The social panel shows the same wait
// and says which kind it is. Normal is for anybody; a ranked table is for members, and the server says so to a guest, who is offered the way to sign in, with no nickname asked for it. A game for adults (PLT-125) asks the visitor first: `refusal` is what the page knows of the visitor's age for this game
// (`AgeStates`), and a press tells a guest to sign in, a visitor who is too young that they are not old enough, and asks a member for their date of birth before the search begins (the server decides all the same: `guard` asks again when it says the date is missing). A guest who looks for a normal
// table sits down under a nickname that is asked once. A game that cannot be played yet has the button disabled.
// On a phone the button is the large one of the bar at the foot of the page (`setup`): a press opens a sheet with the three kinds of play and what each lets the visitor choose (`PlaySheet`), and the search starts once the sheet has left.

const ICONS: Record<PlayZoneMode, IconSvgElement> = { normal: DiceIcon, ranked: TrophyIcon, custom: SlidersHorizontalIcon }

export function PlayButton({ slug, name, disabled, refusal = null, label = "Play", setup, bar = false }: { slug: string; name: string; disabled?: boolean; refusal?: AgeRefusal | null; label?: string; /** What the game is played with and whether the visitor sits at a table of it: what Custom opens a table with, and what the sheet of a phone offers (`PlaySheet`) */ setup: PlaySetup; /** The button of the bar at the foot of the page on a phone (`GameFootBar`), which opens the sheet: its icon and its word on white, and the time waited with a cross while it searches */ bar?: boolean }) {
  const words = useUiWords()
  // The kind picked in the menu
  const picked = useRef<PlayZoneMode | null>(null)
  const [open, setOpen] = useState(false)
  const queue = useQueue()
  const account = useAccount()
  const { guard, demand, fail, dialog: ageDialog } = useAgeGate()
  const { sitDown, dialog: nicknameDialog } = useSitDown(slug, account.status === "signed-in")
  const { ask, opening, dialogs: tableDialogs } = useOpenTable(slug, account.status === "signed-in", setup)
  const waiting = queue?.games.some((game) => game.slug === slug) ? queue : null
  const seconds = useQueueSeconds(waiting)

  async function search(mode: QueueMode, criteria?: QueueCriteria) {
    if (!(await demand(refusal))) return
    // A member sits down as their account and a guest under a nickname, asked once; a guest is not asked one for a ranked table, which the server refuses them
    const who = mode === "normal" ? await sitDown() : {}
    if (who === null) return
    try {
      await guard(() => startSearch([{ slug, name }], mode, who, criteria ? { [slug]: criteria } : {}))
    } catch (error) {
      fail(error)
    }
  }

  // The page was opened to look for a table at once (`searchPath`: a player whose others have all left their game). The mark goes from the address with the first button that reads it, so that a reload starts nothing
  const onArrival = useEffectEvent(() => void search("normal"))
  useEffect(() => {
    if (disabled || account.status === "loading" || window.location.hash !== SEARCH_HASH) return
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)
    onArrival()
  }, [disabled, account.status])

  // The lobby of the table that Custom opened is the visitor's once the page has been asked again: the page scrolls to it then, when it is drawn
  const { seated } = setup
  const toLobby = useRef(false)
  useEffect(() => {
    if (!seated || !toLobby.current) return
    toLobby.current = false
    showLobby()
  }, [seated])

  async function openTable() {
    trackClient("game_page_clicked", { game: slug, target: "create_table" })
    if (seated) return showLobby()
    toLobby.current = true
    if (!(await ask({ slug, access: OPEN_TO_ANYONE, seats: null, settings: null }))) toLobby.current = false
  }

  // The search starts once the menu has left, since it is the button that becomes the counter, and the page goes to the lobby once the focus is back on the button, which would hold it there
  const closed = () => {
    const mode = picked.current
    picked.current = null
    if (mode === "custom") void openTable()
    else if (mode) void search(mode)
  }

  const close = useCallback(() => setOpen(false), [])

  if (bar) {
    return (
      <>
        {waiting ? (
          <NavbarMainAction quiet aria-label={words.queue.stop} onClick={() => void leaveQueue()}>
            <QueueTimer seconds={seconds} />
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-4" aria-hidden="true" />
          </NavbarMainAction>
        ) : (
          <NavbarMainAction disabled={disabled} aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <HugeiconsIcon icon={PlayIcon} strokeWidth={2} className="size-5" aria-hidden="true" />
            {label}
          </NavbarMainAction>
        )}
        <PlaySheet open={open} onClose={close} slug={slug} name={name} signedIn={account.status === "signed-in"} setup={setup} onSearch={(mode, criteria) => void search(mode, criteria)} />
        {ageDialog}
        {nicknameDialog}
      </>
    )
  }

  return (
    <>
      <QueueButton
        searching={waiting !== null}
        seconds={seconds}
        disabled={disabled || opening}
        // A press opens the menu: it is the item picked that starts the search or opens the table
        onSearch={() => {}}
        onCancel={leaveQueue}
        around={(button) => (
          // The menu drops under the button, which stays: it is there on the press, with the quick fade of every menu
          <DropdownMenu>
            <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
            <DropdownMenuContent sideOffset={8} className="min-w-80" onCloseAutoFocus={closed}>
              <KindItems
                onPick={(mode) => {
                  picked.current = mode
                }}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      >
        <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
        {label}
        <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
      </QueueButton>
      {ageDialog}
      {nicknameDialog}
      {tableDialogs}
    </>
  )
}

/** The three kinds of play, a row each, in the order of the switch of the home. */
function KindItems({ onPick }: { onPick: (mode: PlayZoneMode) => void }) {
  const words = useUiWords()
  return PLAY_ZONE_MODES.map((kind) => (
    <DropdownMenuItem key={kind} onSelect={() => onPick(kind)} className="items-start py-2.5">
      <KindRow icon={ICONS[kind]} name={kind === "custom" ? words.play.custom : words.modes[kind]} hint={words.modeHints[kind]} />
    </DropdownMenuItem>
  ))
}

/** A kind of play in the menu: its icon, its name and a line that says what it is. */
function KindRow({ icon, name, hint }: { icon: IconSvgElement; name: string; hint: string }) {
  return (
    <>
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" className="mt-0.5" />
      <span className="flex flex-col items-start gap-0.5">
        <span className="text-base">{name}</span>
        <span className="text-sm text-muted-foreground">{hint}</span>
      </span>
    </>
  )
}
