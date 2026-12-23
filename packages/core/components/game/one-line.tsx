"use client"

import { useLayoutEffect, useRef } from "react"
import { cn } from "@pbgo/ui/utils"
import { lineScale } from "../../lib/line-scale"

/** What it holds on one line, whatever the language and the font of the game: its letters shrink a little when the line is longer than its box, and past that it goes on under itself, so that nothing is ever cut */
export function OneLine({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const outer = box.current
    const inner = line.current
    if (!outer || !inner) return
    const fit = () => {
      inner.style.fontSize = "1em"
      inner.style.width = "max-content"
      const { scale, wraps } = lineScale(outer.clientWidth, inner.offsetWidth)
      inner.style.fontSize = `${scale}em`
      // a line that wraps is as wide as its box
      inner.style.width = wraps ? "auto" : "max-content"
    }
    fit()
    // the box follows the window; a font or a picture that comes in later changes how long the line is
    const watcher = new ResizeObserver(fit)
    watcher.observe(outer)
    void document.fonts?.ready.then(fit)
    document.fonts?.addEventListener("loadingdone", fit)
    inner.addEventListener("load", fit, true)
    return () => {
      watcher.disconnect()
      document.fonts?.removeEventListener("loadingdone", fit)
      inner.removeEventListener("load", fit, true)
    }
  }, [children])
  return (
    <div ref={box} className={cn("w-full min-w-0", className)}>
      <div ref={line} className="flex w-max flex-wrap items-center rail:ml-auto gap-x-[0.5em] gap-y-1">
        {children}
      </div>
    </div>
  )
}
