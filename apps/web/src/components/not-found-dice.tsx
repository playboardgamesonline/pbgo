"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"
import dice from "./not-found/dice.webp"
import table from "./not-found/table.webp"

const FILM = new URL("./not-found/throw.mp4", import.meta.url).href

/** When the throw begins in the film, in seconds. Before it, the dice at rest leave the table: for a visitor who asks for another throw. */
const THROWN = 0.4

/** How long the table waits for a film that does not come, in milliseconds: then the dice are there, with no throw. */
const PATIENCE = 4000

/** Plays the film from `from`. `refused` is for a browser that does not: a phone that saves its battery plays nothing by itself. */
function play(film: HTMLVideoElement, from: number, refused: () => void) {
  film.currentTime = from
  film.play().catch(() => film.paused && refused())
}

/**
 * The number of the 404, which three ten-sided dice make: they are thrown on the page as it opens, and stop on 4, 0 and 4. A pointer that comes onto them, a press or a key throws them again, for the same number.
 *
 * It is a film on black (`scripts/visuals/notfound.py`), of which the page takes the light alone (`lighten`): the picture of the empty table, then the film, then the dice at rest, a sharper picture of its last one. A visitor who asks for less
 * motion, and a browser that does not play the film, have the dice at rest and nothing else.
 * It is as large as `--die` says, how high a die lies: the film is 10 of them wide and 6 high, and the middle of the dice is 2.6 over its foot. The box is the room of the three dice at rest, 4.75 by 1.45, and the table goes past it, under
 * what is round.
 */
export function NotFoundDice({ again }: { again: string }) {
  const film = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [rest, setRest] = useState(false)

  useEffect(() => {
    const video = film.current
    if (reduced || !video) return
    let late: ReturnType<typeof setTimeout>
    // In a tab that was opened behind another one, the dice wait to be seen
    const start = () => {
      if (document.hidden) return
      document.removeEventListener("visibilitychange", start)
      play(video, THROWN, () => setRest(true))
      late = setTimeout(() => {
        if (video.readyState >= video.HAVE_FUTURE_DATA) return
        video.pause()
        setRest(true)
      }, PATIENCE)
    }
    document.addEventListener("visibilitychange", start)
    start()
    return () => {
      document.removeEventListener("visibilitychange", start)
      clearTimeout(late)
      video.pause()
    }
  }, [reduced])

  const roll = () => {
    if (rest && film.current) play(film.current, 0, () => setRest(true))
  }

  return (
    <div className="relative h-[calc(var(--die)*1.45)] w-[calc(var(--die)*4.75)]">
      <div className="pointer-events-none absolute bottom-[calc(var(--die)*-1.875)] left-1/2 -z-10 aspect-5/3 w-[calc(var(--die)*10)] -translate-x-1/2 mask-t-from-85% mix-blend-lighten">
        <video ref={film} src={FILM} poster={table.src} muted playsInline preload="none" aria-hidden="true" onPlaying={() => setRest(false)} onEnded={() => setRest(true)} className="size-full motion-reduce:hidden" />
        <Image
          src={dice}
          alt="404"
          unoptimized
          loading="eager"
          className={cn("absolute inset-x-0 bottom-0 w-full", rest ? "transition-opacity duration-slow ease-standard" : "opacity-0 motion-reduce:opacity-100 noscript:opacity-100")}
        />
      </div>
      <button
        type="button"
        aria-label={again}
        onClick={roll}
        onPointerEnter={(event) => event.pointerType === "mouse" && roll()}
        className="absolute inset-0 cursor-pointer rounded-tile outline-none focus-visible:ring-3 focus-visible:ring-ring/30 motion-reduce:hidden"
      />
    </div>
  )
}
