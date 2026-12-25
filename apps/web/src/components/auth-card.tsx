import type { ComponentProps } from "react"
import { cn } from "@pbgo/ui/utils"

/** The card of the sign-in pages (`AuthShell`), a black glass (`glass-clear`) that lets a little of what is behind it through (`AuthBackdrop`, `ChristmasNight`). */
export function AuthCard({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("w-full max-w-md rounded-4xl border glass-clear p-8 shadow-float sm:p-10", className)} {...props} />
}
