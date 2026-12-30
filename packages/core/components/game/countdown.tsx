"use client"

import { useEffect, useState } from "react"
import { useMotion } from "../../lib/use-motion"

/**
 * The last seconds before everybody may play, counted big in the middle of the board: 3, 2, 1. `endsAt` is where the count ends on the page's own clock (the `deadlineAt` of the board, `performance.now()`), so that every player of the table sees
 * the same number at the same time; null draws nothing, and so does a count that is over. It goes in the `overlay` of `GameHud`, in the game's display font, over a soft dark of the game's own.
 */
export function Countdown({ endsAt }: { endsAt: number | null }) {
  const [left, setLeft] = useState(0)
  const still = useMotion() === "reduced"
  useEffect(() => {
    if (endsAt === null) return
    let timer: ReturnType<typeof setTimeout>
    const tell = () => {
      const time = endsAt - performance.now()
      const whole = Math.max(0, Math.ceil(time / 1000))
      setLeft(whole)
      if (whole > 0) timer = setTimeout(tell, time - (whole - 1) * 1000 + 5)
    }
    timer = setTimeout(tell, 0)
    return () => {
      clearTimeout(timer)
      setLeft(0)
    }
  }, [endsAt])
  if (endsAt === null || left === 0) return null
  return (
    <div role="timer" aria-live="assertive" className="pointer-events-none absolute inset-0 grid place-items-center rail:pr-(--rail) rail:pl-(--rail-mirror)">
      <span className="col-start-1 row-start-1 size-[min(70vh,70vw)] rounded-full bg-[radial-gradient(closest-side,var(--surface-dark),transparent)] opacity-80" />
      <span key={left} className={`relative col-start-1 row-start-1 font-display text-[min(38vh,38vw)] leading-none text-foreground tabular-nums ${still ? "" : "animate-in fade-in zoom-in-150 duration-300"}`}>
        {left}
      </span>
    </div>
  )
}
