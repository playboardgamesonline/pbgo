import * as React from "react"

import { cn } from "../utils"

/** The keys that do what a control does, in a small frame at its end: "⌘ K". It is not drawn where there is no keyboard to press them on (a finger). */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return <kbd data-slot="kbd" className={cn("inline-flex h-6 shrink-0 items-center rounded-md border border-foreground/15 bg-foreground/5 px-1.5 font-sans text-xs whitespace-nowrap text-muted-foreground pointer-coarse:hidden", className)} {...props} />
}

export { Kbd }
