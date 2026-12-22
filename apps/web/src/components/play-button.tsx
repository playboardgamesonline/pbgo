"use client"

import { useRef } from "react"
import Link from "next/link"
import { ArrowDown01Icon, Cancel01Icon, DiceIcon, PlayIcon, SlidersHorizontalIcon, TrophyIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import type { AgeRefusal } from "@pbgo/accounts"
import { useAccount } from "@pbgo/accounts/client"
import { DropdownMenuItem } from "@pbgo/ui/platform/dropdown-menu"
import { MorphMenu } from "@pbgo/ui/platform/morph-menu"
import { NavbarAction, NavbarActionMenu } from "@pbgo/ui/platform/navbar"
import { QueueButton, QueueTimer } from "@pbgo/ui/platform/queue"
import type { QueueMode } from "@pbgo/ui/queue"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import { leaveQueue, startSearch, useQueue, useQueueSeconds } from "@/lib/matchmaking"
import { useAgeGate } from "./age-gate"
import { useCreateHref } from "@/lib/create-table"
import { useSitDown } from "./sit-down"

// The one button of a game's page that makes the visitor look for a table of that game, "Play", with a play icon at its left and an arrow at its right. A press unrolls the two kinds of table, Normal and Ranked, each with a line that says what it is, and the one picked starts the search: it sits the visitor
// at a table of the game, a public lobby that waits or one they open (`startSearch` of `lib/matchmaking.ts`, where the search is kept for every page of the hub), and the button becomes a counter of the time they wait with a cross that stops it (`QueueButton`). A visitor looks for tables through one
// search at a time: the button counts when that search has this game among its games, whichever page and kind began it (the signed-in home searches several games at once), and on any other search the button starts a search of this game, in place of the first. The social panel shows the same wait
// and says which kind it is. Normal is for anybody; a ranked table is for members, and the server says so to a guest, who is offered the way to sign in, with no nickname asked for it. A game for adults (PLT-125) asks the visitor first: `refusal` is what the page knows of the visitor's age for this game
// (`AgeStates`), and a press tells a guest to sign in, a visitor who is too young that they are not old enough, and asks a member for their date of birth before the search begins (the server decides all the same: `guard` asks again when it says the date is missing). A guest who looks for a normal
// table sits down under a nickname that is asked once. A game that cannot be played yet has the button disabled.

/** The kinds of table, in the order the menu has them. */
const KINDS: readonly QueueMode[] = ["normal", "ranked"]

const ICONS: Record<QueueMode, IconSvgElement> = { normal: DiceIcon, ranked: TrophyIcon }

export function PlayButton({ slug, name, disabled, refusal = null, label = "Play", compact = false, className }: { slug: string; name: string; disabled?: boolean; refusal?: AgeRefusal | null; label?: string; /** Of the button of the head */ className?: string; /** The round button of the page's bar on a phone (`GamePhoneBar`): the icon alone, the same menu with a custom game after the two kinds, and the time waited with a cross while it searches */ compact?: boolean }) {
  const words = useUiWords()
  // The kind picked in the menu of the bar: the search starts once the bar is itself again, since its counter takes the place of the button the menu came from
  const picked = useRef<QueueMode | null>(null)
  const queue = useQueue()
  const account = useAccount()
  const { guard, demand, fail, dialog: ageDialog } = useAgeGate()
  const { sitDown, dialog: nicknameDialog } = useSitDown(slug, account.status === "signed-in")
  const waiting = queue?.games.some((game) => game.slug === slug) ? queue : null
  const seconds = useQueueSeconds(waiting)

  async function search(mode: QueueMode) {
    if (!(await demand(refusal))) return
    // A member sits down as their account and a guest under a nickname, asked once; a guest is not asked one for a ranked table, which the server refuses them
    const who = mode === "normal" ? await sitDown() : {}
    if (who === null) return
    try {
      await guard(() => startSearch([{ slug, name }], mode, who))
    } catch (error) {
      fail(error)
    }
  }

  // The search starts once the menu is the button again, since it is the button that becomes the counter
  const closed = () => {
    const mode = picked.current
    picked.current = null
    if (mode) void search(mode)
  }

  if (compact) {
    return (
      <>
        {waiting ? (
          <NavbarAction aria-label={words.queue.stop} onClick={() => void leaveQueue()} className="w-auto gap-1.5 px-3 text-sm">
            <QueueTimer seconds={seconds} />
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-4" aria-hidden="true" />
          </NavbarAction>
        ) : (
          <NavbarActionMenu
            // Wide enough for the line of each kind to be one line, in every language
            className="w-72"
            onClosed={closed}
            trigger={
              <NavbarAction aria-label={label} disabled={disabled}>
                <HugeiconsIcon icon={PlayIcon} strokeWidth={2} className="size-5" aria-hidden="true" />
              </NavbarAction>
            }
          >
            <KindItems
              onPick={(mode) => {
                picked.current = mode
              }}
            />
            <CustomItem slug={slug} />
          </NavbarActionMenu>
        )}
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
        disabled={disabled}
        // A press opens the menu: it is the item picked that starts the search
        onSearch={() => {}}
        onCancel={leaveQueue}
        className={className}
        around={(button) => (
          // The button itself turns into the menu, as wide as it is where it takes the width of a phone
          <MorphMenu trigger={button} onClosed={closed} className="w-(--radix-dropdown-menu-trigger-width) min-w-80">
            <KindItems
              onPick={(mode) => {
                picked.current = mode
              }}
            />
            {/* The head has no "Create" on a phone: the menu leads there */}
            <CustomItem slug={slug} className="sm:hidden" />
          </MorphMenu>
        )}
      >
        <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
        {label}
        <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
      </QueueButton>
      {ageDialog}
      {nicknameDialog}
    </>
  )
}

/** The two kinds of table, a row each. */
function KindItems({ onPick }: { onPick: (mode: QueueMode) => void }) {
  const words = useUiWords()
  return KINDS.map((kind) => (
    <DropdownMenuItem key={kind} onSelect={() => onPick(kind)} className="items-start py-2.5">
      <KindRow icon={ICONS[kind]} name={words.modes[kind]} hint={words.modeHints[kind]} />
    </DropdownMenuItem>
  ))
}

/** A custom game is a table of the visitor's own: the space that opens one, as the button "Create" of the head. */
function CustomItem({ slug, className }: { slug: string; className?: string }) {
  const words = useUiWords()
  const href = useCreateHref(slug)
  return (
    <DropdownMenuItem asChild className={cn("items-start py-2.5", className)}>
      <Link href={href} data-cta="create_table" data-cta-game={slug}>
        <KindRow icon={SlidersHorizontalIcon} name={words.play.custom} hint={words.modeHints.custom} />
      </Link>
    </DropdownMenuItem>
  )
}

/** A kind of table in the menu: its icon, its name and a line that says what it is. */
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
