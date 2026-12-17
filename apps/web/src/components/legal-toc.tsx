"use client"

import { useEffect, useState } from "react"
import { cn } from "@pbgo/ui/utils"

/**
 * The side menu of a legal page: its sections, stuck under the navbar, the one being read marked with a light background as the page scrolls (a scroll spy). The section being read is the last
 * whose title has gone above a line a little under the navbar; at the foot of the page it is the last one, which may be too short to reach that line. Its links, like the footer's, have no
 * underline: a light background under the pointer, the keyboard, and on the current section.
 */
export function LegalToc({ label, sections }: { label: string; sections: readonly { id: string; title: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id)

  useEffect(() => {
    const ids = sections.map((section) => section.id)
    let frame = 0
    const measure = () => {
      frame = 0
      const navbar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--spacing-navbar")) || 0
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const line = navbar * rem + window.innerHeight * 0.2
      const atFoot = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current = ids[0]
      for (const id of ids) {
        const element = document.getElementById(id)
        if (element && element.getBoundingClientRect().top <= line) current = id
      }
      setActive(atFoot ? ids[ids.length - 1] : current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [sections])

  return (
    <nav aria-label={label} className="-mx-2 flex flex-col gap-0.5">
      {sections.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          aria-current={section.id === active ? "location" : undefined}
          onClick={() => setActive(section.id)}
          className={cn(
            "rounded-lg px-2 py-1.5 transition-colors focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none",
            section.id === active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          )}
        >
          {section.title}
        </a>
      ))}
    </nav>
  )
}
