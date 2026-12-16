"use client"

import { type RefObject, useEffect } from "react"

/**
 * The edges of a list that scrolls fade where there is more past them, so that a row cut by an edge reads as "scroll for more" and not as a fault: the list says `data-more-above` and `data-more-below` while it can scroll that way,
 * and `SCROLL_EDGES` fades those edges. Read again as it scrolls and as it or its rows change size.
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const read = () => {
      box.toggleAttribute("data-more-above", box.scrollTop > 1)
      box.toggleAttribute("data-more-below", box.scrollTop + box.clientHeight < box.scrollHeight - 1)
    }
    read()
    box.addEventListener("scroll", read, { passive: true })
    const sizes = new ResizeObserver(read)
    sizes.observe(box)
    for (const child of Array.from(box.children)) sizes.observe(child)
    return () => {
      box.removeEventListener("scroll", read)
      sizes.disconnect()
    }
  }, [ref])
}

/** The fade of the edges of a list that `useScrollEdges` reads: 1.5rem at the top, at the foot, or both */
export const SCROLL_EDGES =
  "data-[more-below]:[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)] data-[more-above]:[mask-image:linear-gradient(to_bottom,transparent,black_1.5rem)] data-[more-above]:data-[more-below]:[mask-image:linear-gradient(to_bottom,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]"
