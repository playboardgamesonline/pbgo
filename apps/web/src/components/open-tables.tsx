"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import type { AnyProvider } from "@pbgo/accounts"
import { trackClient } from "@pbgo/analytics/client"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@pbgo/ui/platform/empty"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { DesertScene } from "@pbgo/ui/platform/desert-scene"
import { LobbyDetail, LobbyMainButton, type LobbyDetailProps } from "@pbgo/ui/platform/lobby-panel"
import { TableEntries, TableEntry, type TableEntryProps } from "@pbgo/ui/platform/table-entry"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { ArrowRight01Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@pbgo/ui/utils"
import { CreateLink } from "./create-link"
import { useInviteFriend } from "./invitation-actions"
import { useJoinTable } from "./join-table"
import { useGamePageTexts } from "@/lib/i18n/site-locale"

// The open tables of a game and the panel that goes with them, in one container: a card with two sides, on the left the tables as rows, on the right the panel, which shows the details of the row that is selected. The visitor's own table is the first row, whatever it
// is (a lobby they opened or joined, or a game they play), and it is the selected one when nothing else is picked, so that the panel shows it; a visitor who sits at no table has no row of their own and the panel is the space to open one (`lobby`). A press on another row picks it
// and a second press, the button of the details, or Escape puts it down, which gives the panel back to the visitor's own table. The panel is a step lighter than the container (`--card-bar`, opaque) and casts a light shadow on the list (`shadow-float`, from `lg`: the list is above it, so the shadow falls behind the rows); the row that is selected has the same grey and runs into the panel, over the shadow, so that the two read as one: the list says which, and the panel what.
// Both sides are as tall as the container, which the panel's content sets (the list takes that height and adds nothing to it, `lg:h-0 lg:min-h-full`), and the list scrolls inside, with no scrollbar beside the panel (a fade at its foot says there is more), so that the row that is selected can run into it. On a narrow screen the panel is above the list, and is not drawn while it has only the space to open a table to show (`creates`: a button under the list leads to the page that is that space), so a row that is picked brings it into view. Which rows there are,
// and what they say, is the page's (`GamePlay`). The title, "Tables" with the number of rows in a pill, stands over the container, as the titles of the page's other sections do. The page may give the panel a name to be reached by (`lobbyId`: Custom in the menu of the Play at the top of a game's page scrolls to it); the specimens do not, since a name is one per page.

// What the row that is selected wears from `lg`, when the panel is beside the list. It has the grey of the panel and runs into it, over the room that the list keeps at its right (the padding that it takes there keeps what it says where it was), with no
// corner on that side. Where its top and its foot meet the panel the corner is concave, a quarter of a circle as big as the room between two rows (`size-2`) in the same grey, so that the row and the panel are one shape, as a tab is with its sheet.
const RUNS_INTO_THE_PANEL = [
  "data-[selected]:bg-(--card-bar) data-[selected]:hover:bg-(--card-bar)",
  "lg:data-[selected]:relative lg:data-[selected]:-mr-4 lg:data-[selected]:rounded-r-none lg:data-[selected]:pr-4",
  "lg:data-[selected]:before:absolute lg:data-[selected]:before:right-0 lg:data-[selected]:before:bottom-full lg:data-[selected]:before:size-2 lg:data-[selected]:before:content-[''] lg:data-[selected]:before:bg-[radial-gradient(circle_at_top_left,transparent_calc(0.5rem_-_0.5px),var(--card-bar)_0.5rem)]",
  "lg:data-[selected]:after:absolute lg:data-[selected]:after:top-full lg:data-[selected]:after:right-0 lg:data-[selected]:after:size-2 lg:data-[selected]:after:content-[''] lg:data-[selected]:after:bg-[radial-gradient(circle_at_bottom_left,transparent_calc(0.5rem_-_0.5px),var(--card-bar)_0.5rem)]",
].join(" ")

/**
 * A row of the list and the details that it opens, both worded by the page. `own` is the visitor's own table: the first row, selected while nothing else is. `joinable` is a table that waits and has a seat free (`code` is its code): the page sits the visitor down at it itself,
 * with the plus of a free seat and with the main button of its details, and takes them to its page, instead of leading them there to do it.
 */
export type OpenTableRow = { id: string; code?: string; own?: boolean; joinable?: boolean; entry: Omit<TableEntryProps, "selected" | "onSelect" | "controls">; detail: Omit<LobbyDetailProps, "onClose"> }

export function OpenTables({
  slug,
  signedIn,
  providers = null,
  rows,
  lobby,
  creates = false,
  createHref,
  emptyTitle,
  emptyDescription,
  lobbyId,
  defaultPickedId,
}: {
  /** The game the tables are of: a table is joined with its routes (`POST /api/<slug>/games/<code>/join`). */
  slug: string
  /** Whether the visitor has an account: the server sits them down as it, and no nickname is asked. */
  signedIn: boolean
  /** What the sign-in offers, for the window that offers an account to a guest who joins a table (`useAccountAsk`). None: nobody is asked. */
  providers?: readonly AnyProvider[] | null
  rows: readonly OpenTableRow[]
  /** What the panel shows when no row is picked: it is rendered by the server (the visitor's own table, or the space to open one), and draws no surface of its own (`flat`). */
  lobby: ReactNode
  /** `lobby` is the space to open a table, on a page that has another way to it under `lg`: there the list stands alone, with one button under it that leads to the page that opens a table (`CreateLink`), for a game that has tables (`createHref`). */
  creates?: boolean
  /** Where a table is opened: the empty state has a button that leads there. None: a game where no table can be opened has no button. */
  createHref?: string
  emptyTitle: string
  emptyDescription: string
  /** The `id` of the panel beside it, for a link to reach it: the rows say they control it. */
  lobbyId?: string
  /** The row that is picked when the page opens: the table of an invitation link, whose details the visitor came for. */
  defaultPickedId?: string
}) {
  const headingId = useId()
  const generatedPanelId = useId()
  const panelId = lobbyId ?? generatedPanelId
  const panel = useRef<HTMLDivElement>(null)
  // Sits the visitor down at a table that waits (PLT-106) and takes them to it: the Join button of a row, the plus of a free seat and the main button of the details all do it
  const { join: sit, joining, dialogs } = useJoinTable(slug, signedIn, { providers, resume: true })
  // "Invite a friend" in the menu of a free seat of the visitor's own table opens the picker (PLT-109)
  const picker = useInviteFriend()
  const [pickedId, setPickedId] = useState<string | null>(defaultPickedId ?? null)
  const t = useGamePageTexts()
  const words = useUiWords()
  const ownId = rows.find((row) => row.own)?.id ?? null
  // A visitor who has just sat down (Custom in the menu of Play opens a table while another is picked) is shown their own table
  const [lastOwnId, setLastOwnId] = useState(ownId)
  if (ownId !== lastOwnId) {
    setLastOwnId(ownId)
    if (ownId !== null) setPickedId(null)
  }
  // The visitor's own table is what the panel shows when nothing is picked, so it is never "picked" itself
  const picked = pickedId === null || pickedId === ownId ? null : (rows.find((row) => row.id === pickedId) ?? null)
  const selectedId = picked?.id ?? ownId

  // Escape puts the picked table down
  useEffect(() => {
    if (!picked) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickedId(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [picked])

  const pick = (id: string) => {
    const next = id === ownId || pickedId === id ? null : id
    setPickedId(next)
    // Another visitor's table, picked in the list (not the visitor's own, and not put down again)
    if (next !== null) trackClient("public_table_clicked", { game: slug, from: "game_page" })
    // Under `lg` the panel is above the list: bring it into view
    // (once it is drawn: it is not while it has only the space to open a table to show)
    if (next !== null && !window.matchMedia("(min-width: 1024px)").matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }))
  }

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-6 flex items-center gap-3 font-heading text-2xl">
        {t.tables}
        <Badge variant="secondary" className="h-6 px-2.5 text-sm">
          {rows.length}
        </Badge>
      </h2>
      <div className="grid overflow-hidden rounded-4xl bg-card text-card-foreground shadow-surface lg:grid-cols-12">
        <div className="flex min-h-0 flex-col lg:relative lg:z-20 lg:col-span-7 lg:h-0 lg:min-h-full xl:col-span-8">
          <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-2rem),transparent)] lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
            {rows.length > 0 ? (
              <TableEntries aria-label={t.tables}>
                {rows.map(({ id, code, joinable, entry }) => (
                  <TableEntry
                    key={id}
                    {...entry}
                    onJoin={joinable && code ? () => void sit(code) : undefined}
                    onCopyInvite={() => trackClient("invite_link_copied", { game: slug, from: "lobby" })}
                    onInvite={entry.mine && code ? () => picker.invite(slug, code) : undefined}
                    selected={id === selectedId}
                    controls={panelId}
                    onSelect={() => pick(id)}
                    className={RUNS_INTO_THE_PANEL}
                  />
                ))}
              </TableEntries>
            ) : (
              <Empty className="h-full p-6">
                <EmptyHeader>
                  <EmptyMedia>
                    <DesertScene />
                  </EmptyMedia>
                  <EmptyTitle>{emptyTitle}</EmptyTitle>
                  <EmptyDescription>{emptyDescription}</EmptyDescription>
                </EmptyHeader>
                {createHref && (
                  <EmptyContent className={cn(creates && "max-lg:hidden")}>
                    <Button variant="outline" asChild>
                      <a href={createHref}>{t.openTable}</a>
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            )}
          </div>
        </div>
        <div id={panelId} ref={panel} aria-live="polite" className={cn("relative z-10 order-first min-h-0 scroll-mt-navbar bg-(--card-bar) lg:order-none lg:col-span-5 lg:shadow-float xl:col-span-4", creates && !picked && "max-lg:hidden")}>
          {picked ? (
            <LobbyDetail
              key={picked.id}
              flat
              {...picked.detail}
              {...(picked.joinable && picked.code
                ? {
                    join: { onJoin: () => void sit(picked.code!) },
                    start: (
                      <LobbyMainButton type="button" disabled={joining} onClick={() => void sit(picked.code!)}>
                        {words.lobby.join}
                        <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
                      </LobbyMainButton>
                    ),
                  }
                : {})}
              onClose={() => setPickedId(null)}
            />
          ) : (
            lobby
          )}
        </div>
      </div>
      {creates && createHref && (
        <CreateLink slug={slug} variant="outline" size="xl" className="mt-4 w-full lg:hidden">
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
          {t.createTitle}
        </CreateLink>
      )}
      {dialogs}
      {picker.dialog}
    </section>
  )
}
