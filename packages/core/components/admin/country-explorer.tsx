"use client"

import { cn } from "@pbgo/ui/utils"
import * as React from "react"

export type ExplorerCountry = { code: string; name: string; people: number; flag: React.ReactNode }

/**
 * Ties a map and a list of the same countries together: the country under the pointer, on either of them, stands out on both, and the map says its name, its count and its share beside the pointer. The two are drawn on the server and handed in
 * whole; what stands for a country in them carries `data-country`.
 */
export function CountryExplorer({ countries, map, list, className }: { countries: ExplorerCountry[]; map: React.ReactNode; list: React.ReactNode; className?: string }) {
  const root = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const [at, setAt] = React.useState<{ code: string; x: number; y: number; onMap: boolean } | null>(null)
  const code = at?.code ?? null
  const onMap = at?.onMap ?? false
  const total = countries.reduce((n, c) => n + c.people, 0)
  const shown = countries.find((c) => c.code === code)

  React.useEffect(() => {
    const box = root.current
    if (!box || !code) return
    const marks = [...box.querySelectorAll<Element>(`[data-country="${CSS.escape(code)}"]`)]
    box.dataset.active = ""
    for (const m of marks) m.setAttribute("data-on", "")
    // From the map, the country's row comes into view in the list, which alone scrolls
    const list = scroller.current
    const row = onMap ? marks.find((m): m is HTMLElement => m instanceof HTMLElement && !!list?.contains(m)) : undefined
    if (list && row) {
      const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
      if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top - list.clientHeight / 2
    }
    return () => {
      delete box.dataset.active
      for (const m of marks) m.removeAttribute("data-on")
    }
  }, [code, onMap])

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = (event.target as Element).closest("[data-country]")
    if (!target) return setAt(null)
    const box = event.currentTarget.getBoundingClientRect()
    setAt({ code: target.getAttribute("data-country")!, x: event.clientX - box.left, y: event.clientY - box.top, onMap: target instanceof SVGElement })
  }

  return (
    <div ref={root} className={cn("group/countries relative", className)} onPointerMove={move} onPointerLeave={() => setAt(null)}>
      <div className="lg:col-span-2">{map}</div>
      <div ref={scroller} className="max-h-96 overflow-y-auto pr-2">
        {list}
      </div>
      {at?.onMap && shown && (
        <div className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full items-center gap-2.5 rounded-lg bg-popover px-3 py-2 text-sm whitespace-nowrap shadow-float ring-1 ring-border" style={{ left: at.x, top: at.y - 12 }}>
          {shown.flag}
          {shown.name}
          <span className="tabular-nums">{shown.people.toLocaleString("en-GB")}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{Math.round((shown.people / total) * 100) || "<1"}%</span>
        </div>
      )}
    </div>
  )
}
