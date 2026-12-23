import type { ReactNode } from "react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { cn } from "@pbgo/ui/utils"

/** A row of the member's space on a phone that leads somewhere: the class of its link or its button, whose content is `SpaceRowContent`. */
export const SPACE_ROW = "flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset active:bg-muted/50"

/** What a row says: its icon, its label and, when it opens another screen (`leads`), the arrow that says so. */
export function SpaceRowContent({ icon, label, leads = true }: { icon: IconSvgElement; label: string; leads?: boolean }) {
  return (
    <>
      <HugeiconsIcon icon={icon} strokeWidth={2} className={cn("size-5 shrink-0", leads && "text-muted-foreground")} aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {leads && <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />}
    </>
  )
}

/** Rows that go together, in one card with a hairline between them, under a quiet label when they have one. */
export function SpaceRows({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <p className="px-4 text-sm text-muted-foreground">{label}</p>}
      <div className="flex flex-col divide-y overflow-hidden rounded-2xl bg-card text-card-foreground shadow-surface">{children}</div>
    </div>
  )
}
