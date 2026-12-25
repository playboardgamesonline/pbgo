import type { ComponentProps } from "react"
import { cn } from "@pbgo/ui/utils"

/** What a page of the sign-in asks (`AuthShell`), in the place of a card with none of its box: it lies on the black of the page, which `AuthBackdrop` keeps clear of the covers there. */
export function AuthCard({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("w-full max-w-md py-8 sm:p-10", className)} {...props} />
}
