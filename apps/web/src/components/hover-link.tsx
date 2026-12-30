"use client"

import { type ComponentProps, useState } from "react"
import Link from "next/link"

/**
 * A link that asks for its page when the pointer, a finger or the keyboard comes onto it, and not as soon as it is on the screen, as `Link` does: the one link of the hub's pages. `Link` alone
 * asks again for every link on the screen each time the page is drawn again (`router.refresh`, which `LiveRefresh` calls while a page of tables is open), and those requests were an eighth of the site's. The page is asked for once each time the pointer comes: it is let go of when the pointer leaves.
 */
export function HoverLink({ onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [near, setNear] = useState(false)
  return (
    <Link
      {...props}
      prefetch={near ? null : false}
      onPointerEnter={(event) => {
        setNear(true)
        onPointerEnter?.(event)
      }}
      onPointerLeave={(event) => {
        setNear(false)
        onPointerLeave?.(event)
      }}
      onFocus={(event) => {
        setNear(true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        setNear(false)
        onBlur?.(event)
      }}
    />
  )
}
