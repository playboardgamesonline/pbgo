import type { ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"

/**
 * The head of a page of the navbar that lists something (Games, Tables, Tournaments): its title, big and centred at the top of the page (`page-title`: 8rem on a desktop), a few words under it when the page has something to say first
 * (`description`), and then the search bar of what the page lists, which is `children` (`PageSearch`, with the filters of the page: they differ from one page to the next; Pricing and About, which list nothing to search, have none), on the page's black, flat. `pt-navbar` keeps the title clear of the fixed bar, whose backdrop runs under it. The results are the next section of the page, with the id `results` that the search scrolls to.
 * `className` is the room round the title and what it holds, and `titleClassName` the title's own (the career, whose content is dense, has its title higher, a size smaller and more room under it).
 */
export function ListPageHeader({
  title,
  description,
  className,
  titleClassName,
  searchClassName,
  children,
}: {
  title: string
  description?: string
  className?: string
  titleClassName?: string
  /** The width of the search, 48rem unless the page says otherwise (`/games`, whose search box with its filters and its big button is as wide as the home's: `max-w-hero-bar`). */
  searchClassName?: string
  children?: ReactNode
}) {
  return (
    <section className="pt-navbar">
      <div className={cn("mx-auto flex w-full max-w-page flex-col items-center gap-8 px-gutter pt-section pb-12 text-center", className)}>
        <div className="flex flex-col items-center gap-4">
          <h1 className={cn("page-title", titleClassName)}>{title}</h1>
          {description && <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>}
        </div>
        {children && <div className={cn("w-full max-w-3xl", searchClassName)}>{children}</div>}
      </div>
    </section>
  )
}
