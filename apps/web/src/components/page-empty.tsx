import type { ReactNode } from "react"
import { DesertScene } from "@pbgo/ui/platform/desert-scene"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@pbgo/ui/platform/empty"

/** What a tab of the navbar says while it has nothing to list (Tables, Tournaments): the desert, a few words and one button (`children`), in the middle of a space that takes the height of the screen under the bar. */
export function PageEmpty({ heading, description, children }: { heading: string; description: string; children: ReactNode }) {
  return (
    <Empty className="p-0 md:min-h-[calc(100svh-var(--spacing-navbar)-8rem)] max-md:[html[data-tab-bar]_&]:min-h-[calc(100svh-18rem)]">
      <EmptyHeader>
        <EmptyMedia>
          <DesertScene />
        </EmptyMedia>
        <EmptyTitle className="text-2xl">{heading}</EmptyTitle>
        <EmptyDescription className="text-base">{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>{children}</EmptyContent>
    </Empty>
  )
}
