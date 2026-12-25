import type { ComponentProps } from "react"
import { cn } from "@pbgo/ui/utils"

/** The card of the sign-in pages (`AuthShell`), black over the lettering of the brand behind it (`AuthBackdrop`). */
export function AuthCard({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("w-full max-w-md rounded-4xl border bg-background p-8 shadow-float sm:p-10", className)} {...props} />
}
