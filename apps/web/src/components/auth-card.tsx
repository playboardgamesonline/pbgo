"use client"

import type { ComponentProps } from "react"
import Link from "next/link"
import { Logo } from "@pbgo/ui/platform/logo"
import { cn } from "@pbgo/ui/utils"
import { useHrefIn } from "@/lib/i18n/site-locale"
import { SITE_NAME } from "@/site"

/** The card of the sign-in pages (`AuthShell`), black over the covers behind it: the logo at its top, which leads home (these pages have no navbar), then what the page asks. */
export function AuthCard({ className, children, ...props }: ComponentProps<"section">) {
  const hrefIn = useHrefIn()
  return (
    <section className={cn("w-full max-w-md rounded-4xl border bg-background p-8 shadow-float sm:p-10", className)} {...props}>
      <Link href={hrefIn("/")} aria-label={SITE_NAME} className="mx-auto mb-6 flex w-fit rounded-lg text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
        <Logo className="h-12" />
      </Link>
      {children}
    </section>
  )
}
