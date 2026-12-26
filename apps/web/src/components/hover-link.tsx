"use client"

import { type ComponentProps, useState } from "react"
import Link from "next/link"

/**
 * A link that asks for its page when the pointer, a finger or the keyboard comes onto it, and not as soon as it is on the screen, as `Link` does: for the links that every page has (the navbar), whose pages the server draws for each visitor and which most visitors never press.
 */
export function HoverLink({ onPointerEnter, onFocus, ...props }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [near, setNear] = useState(false)
  return (
    <Link
      {...props}
      prefetch={near ? null : false}
      onPointerEnter={(event) => {
        setNear(true)
        onPointerEnter?.(event)
      }}
      onFocus={(event) => {
        setNear(true)
        onFocus?.(event)
      }}
    />
  )
}
