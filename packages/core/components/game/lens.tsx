"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { closeZoom, type LensCard, useLens } from "../../lib/lens"

/** How long the zoom takes to come out of the card and to go back to it, in milliseconds */
const MOVE = 260

/** The size the face has at the card it comes out of, as a share of its size once zoomed */
const SMALL = 0.15

export type LensProps = {
  /** The corner of the card, as CSS (`"4%"` by default; two radii for a narrow card, `"8.5% / 3%"`) */
  radius?: string
}

/**
 * The card the player clicked to read it, zoomed out of the place it lies into the middle of the screen, and laid back there by a click on it, a click anywhere else or Escape. It covers the table with a light veil while it is up, so the click that closes it never
 * plays anything. It is a page element in the layer of the HUD and draws again the canvas the table painted the face on, in that canvas's proportions, so it shows what the card shows, in the language and the fonts of the game. The same in every game: a board
 * says which card with `toggleZoom` of `lib/lens` and mounts `<Lens />` once in its HUD.
 */
export function Lens({ radius = "4%" }: LensProps) {
  const wanted = useLens()
  // the card drawn, which stays while it goes back to its place, and whether it is out (zoomed) or in (at the card)
  const [card, setCard] = useState<LensCard | null>(null)
  const [shown, setOut] = useState(false)
  // the zoom goes back to the card as soon as it is no longer wanted
  const out = shown && !!wanted
  useEffect(() => {
    if (wanted) {
      // drawn at the card on one frame, then out on the next, so that the transition runs
      let frame = requestAnimationFrame(() => {
        setOut(false)
        setCard(wanted)
        frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => setOut(true))))
      })
      return () => cancelAnimationFrame(frame)
    }
    const timer = window.setTimeout(() => setCard(null), MOVE)
    return () => window.clearTimeout(timer)
  }, [wanted])
  useEffect(() => {
    if (!wanted) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeZoom()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [wanted])
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const target = canvas.current
    const g = target?.getContext("2d")
    if (!card || !target || !g) return
    g.clearRect(0, 0, target.width, target.height)
    g.drawImage(card.face, 0, 0, target.width, target.height)
    if (card.notes) {
      const height = target.height * card.notes.height
      g.drawImage(card.notes.canvas, 0, card.notes.at === "top" ? 0 : target.height - height, target.width, height)
    }
  }, [card])
  if (!card) return null
  const width = card.face.width || 5
  const height = card.face.height || 7
  // at the card: the face small, its middle where the card was clicked; out: the face large, in the middle of the layer
  const at = { transform: `translate(calc(${card.from.x}px - 50vw), calc(${card.from.y}px - 50vh)) scale(${SMALL})` }
  return (
    <div className="absolute inset-0 z-30" onClick={closeZoom} role="presentation">
      <div className="absolute inset-0 bg-background/45 transition-opacity ease-out" style={{ opacity: out ? 1 : 0, transitionDuration: `${MOVE}ms` }} />
      <div aria-hidden className="absolute top-1/2 left-1/2 h-[min(40rem,72%)] -translate-x-1/2 -translate-y-1/2 cursor-zoom-out" style={{ aspectRatio: `${width} / ${height}` }}>
        <div className="size-full overflow-hidden shadow-2xl transition-transform ease-out motion-reduce:transition-none" style={{ borderRadius: radius, transitionDuration: `${MOVE}ms`, ...(out ? {} : at) }}>
          <canvas ref={canvas} width={width} height={height} className="size-full" />
        </div>
      </div>
    </div>
  )
}
