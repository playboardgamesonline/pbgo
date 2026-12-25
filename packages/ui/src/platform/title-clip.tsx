"use client"

import * as React from "react"
import { useReducedMotion } from "../reduced-motion"
import { CLIPS, frameAt, type ClipName } from "./title-clips"
import { rhythm, usePlayOnEnter } from "./title-play"

/** How long the page waits before it asks for a sheet, in milliseconds: what the visitor came for loads first. */
const LOAD_AFTER = 1500

/**
 * A 3D piece of the home's title, which plays its clip now and then and when the pointer comes onto it. The page shows its still picture at once; the sheet of the clip is asked for a little later, and never for a piece
 * that is not drawn (the cards on a phone) or a visitor who asks for less motion, who keeps the still. A clip starts and ends on the pose it stands in, so nothing jumps.
 * `first`: how long the page waits for the first play, and `every`: how long there is between two, in milliseconds.
 */
function TitleClip({ name, first, every }: { name: ClipName; first: number; every: number }) {
  const clip = CLIPS[name]
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLSpanElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const playNow = React.useRef<(() => void) | null>(null)
  const [moving, setMoving] = React.useState(false)
  usePlayOnEnter(root, playNow)

  React.useEffect(() => {
    const context = canvas.current?.getContext("2d")
    // The span holds nothing but pictures out of the flow: the room is its parent's, which is not drawn when the piece is left out
    if (reduced || !context || !root.current?.parentElement?.offsetWidth) return
    let frame = 0
    let move = 0
    let beat: ReturnType<typeof rhythm> | undefined
    let stopped = false
    const sheet = new Image()

    const draw = (index: number) => {
      const { width, height, columns } = clip
      context.clearRect(0, 0, width, height)
      context.drawImage(sheet, (index % columns) * width, Math.floor(index / columns) * height, width, height, 0, 0, width, height)
    }

    const play = () => {
      const from = performance.now()
      let shown = -1
      const step = (now: number) => {
        const at = frameAt(clip, move, (now - from) / 1000)
        if (at.frame !== shown) draw(at.frame)
        shown = at.frame
        if (at.over) {
          frame = 0
          move += 1
        } else frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }

    const load = setTimeout(async () => {
      sheet.src = clip.sheet
      try {
        await sheet.decode()
      } catch {
        // The sheet did not come: the still stays, which is a whole picture
        return
      }
      if (stopped) return
      draw(0)
      setMoving(true)
      beat = rhythm({ first: Math.max(0, first - LOAD_AFTER), every, busy: () => frame !== 0, start: play })
      playNow.current = beat.play
    }, LOAD_AFTER)

    return () => {
      stopped = true
      clearTimeout(load)
      beat?.stop()
      playNow.current = null
      cancelAnimationFrame(frame)
      setMoving(false)
    }
  }, [clip, reduced, first, every])

  return (
    <span ref={root} data-slot="title-clip" data-moving={moving} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- the package is framework-free, and the picture is made at the one size the title needs */}
      <img src={clip.still} width={clip.width} height={clip.height} alt="" draggable={false} />
      <canvas ref={canvas} width={clip.width} height={clip.height} />
    </span>
  )
}

export { TitleClip }
