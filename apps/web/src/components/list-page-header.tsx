import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@pbgo/ui/utils"

/**
 * The head of a page of the navbar that lists something (Games, Tables, Tournaments): its title, big and centred at the top of the page (`page-title`: 8rem on a desktop), a few words under it when the page has something to say first
 * (`description`), and then the search bar of what the page lists, which is `children` (`PageSearch`, with the filters of the page: they differ from one page to the next; Pricing and About, which list nothing to search, have none), on the page's black, flat. `pt-navbar` keeps the title clear of the fixed bar, whose backdrop runs under it. The results are the next section of the page, with the id `results` that the search scrolls to.
 * A page that is a tab of the bar (`tab`: Games, Tables, Tournaments, Career) does not repeat its name from `md`, where the bar writes the current tab out: the title is left to a screen reader (and to the search engines), and the search, or what the page lists, starts under the bar, the search with some air over it.
 * On a phone with no tab bar the bar is folded in the logo's menu and says nothing of the page, so the title is drawn there.
 * `className` is the room round the title and what it holds.
 * With `searchScreen`, a member's phone with the tab bar (`data-tab-bar`, the flag `web-app-install`) draws no head at all: the search is a screen of its own, opened by a round button at the top right (`PhoneSearch`), and the page starts with what it lists.
 * `phoneHead="none"` is the same for a page with nothing to search (the career, whose tab says where the member is): its title is left to a screen reader. On the other pages the head only stands closer to the row there.
 * `back` is the way back to the list the page belongs to (a shelf's, to the games), a text link at the top of the page on a phone, where the bar has no room for its island.
 */
/** The head of a page whose search is a screen of its own on a member's phone (`PhoneSearch`): not drawn, and only the room of the fixed row of the member's picture is left above the page */
const SCREEN = "max-md:[html[data-tab-bar]_&]:pt-20 max-md:[html[data-tab-bar]_&]:[&>div]:hidden"
/** The head of a page of the bar from `md`, which has said its name already: no title, and the search with some air under the bar */
const TAB = "md:pt-12 md:pb-6"
const NO_HEAD = "max-md:[html[data-tab-bar]_&]:pt-20 max-md:[html[data-tab-bar]_&]:[&>div]:sr-only"

export function ListPageHeader({ title, description, className, tab = false, searchScreen = false, phoneHead, back, children }: { title: string; description?: string; className?: string; tab?: boolean; searchScreen?: boolean; phoneHead?: "none"; back?: { href: string; label: string; text: string }; children?: ReactNode }) {
  return (
    <section className={cn("pt-navbar", searchScreen && SCREEN, phoneHead === "none" && NO_HEAD)}>
      {back && (
        <Link href={back.href} aria-label={back.label} className="mx-gutter mt-2 inline-flex items-center gap-1.5 text-sm text-foreground underline-offset-4 hover:underline sm:hidden">
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" aria-hidden="true" />
          {back.text}
        </Link>
      )}
      <div className={cn("mx-auto flex w-full max-w-page flex-col items-center gap-8 px-gutter pt-section pb-12 text-center max-md:[html[data-tab-bar]_&]:pt-8", tab && TAB, tab && !children && "md:p-0", className)}>
        <div className={cn("flex flex-col items-center gap-4", tab && "md:sr-only")}>
          <h1 className="page-title">{title}</h1>
          {description && <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>}
        </div>
        {children && <div className="w-full">{children}</div>}
      </div>
    </section>
  )
}
