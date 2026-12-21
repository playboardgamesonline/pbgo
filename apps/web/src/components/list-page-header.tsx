import type { ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"

/**
 * The head of a page of the navbar that lists something (Games, Tables, Tournaments): its title, big and centred at the top of the page (`page-title`: 8rem on a desktop), a few words under it when the page has something to say first
 * (`description`), and then the search bar of what the page lists, which is `children` (`PageSearch`, with the filters of the page: they differ from one page to the next; Pricing and About, which list nothing to search, have none), on the page's black, flat. `pt-navbar` keeps the title clear of the fixed bar, whose backdrop runs under it. The results are the next section of the page, with the id `results` that the search scrolls to.
 * `className` is the room round the title and what it holds, and `titleClassName` the title's own (the career, whose content is dense, has its title higher, a size smaller and more room under it).
 * With `searchOnTop`, a member's phone with the tab bar (`data-tab-bar`, the flag `web-app-install`) has no title to see: the search stands at the very top, in the row of the member's picture, at its right (that row gives it its place: `SiteSocial`).
 */
/** The head of a page whose search is at the very top on a member's phone: no room for the bar above it, the title and the description out of sight, the search at the right of the picture of the fixed row (its 0.75rem margin, the picture's 3rem and a 1rem gap) */
const TOP =
  "max-md:[html[data-tab-bar]_&]:pt-0 max-md:[html[data-tab-bar]_&]:[&>div]:gap-0 max-md:[html[data-tab-bar]_&]:[&>div]:pt-5 max-md:[html[data-tab-bar]_&]:[&>div]:pr-3 max-md:[html[data-tab-bar]_&]:[&>div]:pb-2 max-md:[html[data-tab-bar]_&]:[&>div]:pl-20 max-md:[html[data-tab-bar]_&]:[&>div>div:first-child]:sr-only"

export function ListPageHeader({ title, description, className, titleClassName, searchOnTop = false, children }: { title: string; description?: string; className?: string; titleClassName?: string; searchOnTop?: boolean; children?: ReactNode }) {
  return (
    <section className={cn("pt-navbar", searchOnTop && TOP)}>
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
