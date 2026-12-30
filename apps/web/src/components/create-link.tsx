"use client"

import type { ComponentProps } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { Button } from "@pbgo/ui/platform/button"
import { useCreateHref } from "@/lib/create-table"

/** A button that leads to where a table of the game is created: the space beside the open tables, or the page that is that space where there is no room for it (`useCreateHref`). It counts itself (`data-cta`). */
export function CreateLink({ slug, children, ...props }: Omit<ComponentProps<typeof Button>, "asChild"> & { slug: string }) {
  const href = useCreateHref(slug)
  return (
    <Button {...props} asChild>
      <Link href={href} data-cta="create_table" data-cta-game={slug}>
        {children}
      </Link>
    </Button>
  )
}
