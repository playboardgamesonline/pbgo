import type { ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"

/**
 * The head of a page of the navbar that lists something (Games, Tables, Tournaments): its title, big and centred at the top of the page (`page-title`: 8rem on a desktop), a few words under it when the page has something to say first
 * (`description`), and then the search bar of what the page lists, which is `children` (`PageSearch`, with the filters of the page: they differ from one page to the next; Pricing and About, which list nothing to search, have none), on the page's black, flat. `pt-navbar` keeps the title clear of the fixed bar, whose backdrop runs under it. The results are the next section of the page, with the id `results` that the search scrolls to.
 * `className` is the room round the title and what it holds, and `titleClassName` the title's own (the career, whose content is dense, has its title higher, a size smaller and more room under it).
 * With `searchScreen`, a member's phone with the tab bar (`data-tab-bar`, the flag `web-app-install`) draws no head at all: the search is a screen of its own, opened by a round button at the top right (`PhoneSearch`), and the page starts with what it lists.
 */
/** The head of a page whose search is a screen of its own on a member's phone (`PhoneSearch`): not drawn, and only the room of the fixed row of the member's picture is left above the page */
const SCREEN = "max-md:[html[data-tab-bar]_&]:pt-20 max-md:[html[data-tab-bar]_&]:[&>div]:hidden"

export function ListPageHeader({ title, description, className, titleClassName, searchScreen = false, children }: { title: string; description?: string; className?: string; titleClassName?: string; searchScreen?: boolean; children?: ReactNode }) {
  return (
    <section className={cn("pt-navbar", searchScreen && SCREEN)}>
      <div className={cn("mx-auto flex w-full max-w-page flex-col items-center gap-8 px-gutter pt-section pb-12 text-center", className)}>
        <div className="flex flex-col items-center gap-4">
          <h1 className={cn("page-title", titleClassName)}>{title}</h1>
          {description && <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>}
        </div>
        {children && <div className="w-full max-w-3xl">{children}</div>}
      </div>
    </section>
  )
}
