import * as React from "react"
import type { Rank } from "../ranks"
import { cn } from "../utils"
import { CRESTS } from "./rank-crests"

// The emblem of a rank: the picture that stands for its tier, next to its name. Every tier has its crest, the owner's (`rank-crests.tsx`, one SVG a tier), drawn as it is, with no tile behind it; a division does not change it. A player with no rank has a plain dashed frame with a "?" in it,
// the stand-in the tiers had before their crests. It is decorative (the name of the rank is written beside it) and 4rem wide unless it is given another size. On a game's screen, whose stylesheet is not the platform's, it is given the colours of the crests as its style (`CREST_COLOURS`).

function RankEmblem({ rank, className, ...props }: Omit<React.ComponentProps<"span">, "children"> & { rank: Rank | null }) {
  if (rank) {
    const Crest = CRESTS[rank.tier]
    return (
      <span data-slot="rank-emblem" data-tier={rank.tier} aria-hidden="true" className={cn("flex size-16 shrink-0 items-center justify-center", className)} {...props}>
        <Crest className="size-full" />
      </span>
    )
  }
  return (
    <span
      data-slot="rank-emblem"
      aria-hidden="true"
      className={cn("flex size-16 shrink-0 items-center justify-center rounded-2xl border border-dashed font-heading text-3xl text-muted-foreground", className)}
      {...props}
    >
      ?
    </span>
  )
}

export { RankEmblem }
