import type { ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"
import { ListPageHeader } from "@/components/list-page-header"

// The height of the head from `md` (`--head`): the clearance under the bar (6.5rem), since the bar says the name of the page. What sticks under the head sticks at `top-(--head)`.
const HEAD = "md:[--head:var(--spacing-navbar)]"

/**
 * The frame of the pages of an account: the page in a column that does not stretch with the window, under the navbar and with no footer (the pages of the signed-in space and the profiles have none). The friends are not drawn
 * here: the bar of the games they are in is the navbar's, on every page of the hub (`SiteFriends`), this one included. The bar is the hub layout's, which marks the tab of the member's own pages (Profile, Career) and no tab on a public
 * profile. The column is the one block under the bar, whatever the page: 4rem above what it holds first (`pt-16`: the header of a profile; none for the career) and the foot of the page below it (`pb-section`), and what follows that first
 * part has its room above it as a margin of its own (`mt-6`, for the content of a profile). A page that is a tab of the bar (the career) has a `title`, which is the head of the pages of the tabs (`ListPageHeader tab`): from `md` the bar has said it, so it is there for a
 * screen reader alone and what the page holds starts a margin of its own under the bar. From `md` that room is pinned and the page scrolls under it: it is `--head` tall, which is also where what sticks under it sticks (`top-(--head)`),
 * and the foot of the page is 3.5rem there, the room that what sticks keeps at the foot of the window too (a window lower than what sticks, the head and that foot is for what sticks to scroll inside, never for the end of the page to push it up
 * under the head). On a member's phone with the tab bar (`data-tab-bar`) the column starts right under the top row, and the career has no title there either: its tab says it. `wide` is wider than the others, but not as wide as the hub's pages (its rows would stretch with a gap in the middle).
 */
export function AccountShell({ wide = false, title, children }: { wide?: boolean; title?: string; children: ReactNode }) {
  return (
    <main className={title ? HEAD : "pt-navbar"}>
      <div className={cn("mx-auto w-full px-gutter pb-section max-md:[html[data-tab-bar]_&]:pt-0", wide ? "max-w-7xl" : "max-w-5xl", title ? "lg:pb-14" : "pt-16")}>
        {title && (
          <div className="md:sticky md:top-0 md:z-20 md:h-(--head) md:overflow-hidden md:bg-background">
            <ListPageHeader title={title} tab phoneHead="none" />
          </div>
        )}
        {children}
      </div>
    </main>
  )
}
