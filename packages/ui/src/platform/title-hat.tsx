"use client"

import * as React from "react"
import { cn } from "../utils"
import hat from "./title/hat.webp"

/** The letters no taller than an "e", on which the hat sits lower. */
const LOW = /[acegmnopqrsuvwxyzа-я]/

/** The letter at the right end of the first line that is drawn: a phone may cut the text in two, and Arabic starts there. */
function rightmostLetter(line: HTMLElement) {
  const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let found: { letter: string; box: DOMRect } | undefined
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    // The letters that a piece stands for are not drawn
    if (node.parentElement !== line) continue
    const text = node.textContent ?? ""
    for (let i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const box = range.getBoundingClientRect()
      const lower = found && box.top > found.box.top + found.box.height / 2
      if (box.width && !lower && (!found || box.right > found.box.right)) found = { letter: text[i], box }
    }
  }
  return found
}

/** The hat of Christmas, worn by the letter at the right end of the first line of its parent, which is positioned (`relative`). It is drawn once the page knows where that letter is. */
function TitleHat({ className, ...props }: Omit<React.ComponentProps<"span">, "children" | "aria-hidden" | "ref">) {
  const root = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const mark = root.current
    const line = mark?.parentElement
    if (!mark || !line) return
    const place = () => {
      const worn = rightmostLetter(line)
      if (!worn) return
      const from = line.getBoundingClientRect()
      mark.style.left = `${worn.box.left + worn.box.width / 2 - from.left}px`
      mark.style.top = `${worn.box.top + worn.box.height / 2 - from.top}px`
      mark.dataset.tall = String(!LOW.test(worn.letter))
      mark.dataset.placed = "true"
    }
    place()
    void document.fonts?.ready.then(place)
    const watch = new ResizeObserver(place)
    watch.observe(line)
    return () => watch.disconnect()
  }, [])

  return (
    <span ref={root} data-slot="title-hat" aria-hidden="true" className={cn("title-hat", className)} {...props}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the package is framework-free, and the picture is made at the one size the title needs */}
      <img src={hat.src} width={256} height={256} alt="" draggable={false} />
    </span>
  )
}

export { TitleHat }
