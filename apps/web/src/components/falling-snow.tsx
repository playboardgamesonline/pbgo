"use client"

import { useEffect, useRef } from "react"
import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { flakeAt, flakeCount } from "@/lib/snow"

/** Drawn at twice the pixels of the page at the most: a soft flake gains nothing from a third one. */
const MOST_DENSITY = 2

/** The pixels of the picture every flake is drawn from. */
const SPRITE = 32

/** One flake, solid in its middle and soft at its edge, drawn once and laid at every size. */
function softFlake(color: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas")
  sprite.width = SPRITE
  sprite.height = SPRITE
  const context = sprite.getContext("2d")
  if (!context) return sprite
  const half = SPRITE / 2
  const shade = context.createRadialGradient(half, half, 0, half, half, half)
  shade.addColorStop(0.3, "white")
  shade.addColorStop(1, "transparent")
  context.fillStyle = shade
  context.fillRect(0, 0, SPRITE, SPRITE)
  // The gradient gives the edge, the colour of the text gives the hue
  context.globalCompositeOperation = "source-in"
  context.fillStyle = color
  context.fillRect(0, 0, SPRITE, SPRITE)
  return sprite
}

/**
 * Snow that falls over the box it is laid in, in the colour of its text: a canvas, since a hundred elements that move would cost more. It takes no pointer, stops by itself in a tab that is not in view, and there is none for a visitor who asks for less motion.
 */
export function FallingSnow({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context || still) return

    let width = 0
    let height = 0
    const density = Math.min(window.devicePixelRatio || 1, MOST_DENSITY)
    const sprite = softFlake(getComputedStyle(canvas).color)
    const measure = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)

    let frame = requestAnimationFrame(function draw(now) {
      context.setTransform(density, 0, 0, density, 0, 0)
      context.clearRect(0, 0, width, height)
      for (let index = 0; index < flakeCount(width, height); index++) {
        const flake = flakeAt(index, now / 1000, width, height)
        const size = flake.radius * 4
        context.globalAlpha = flake.opacity
        context.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size)
      }
      frame = requestAnimationFrame(draw)
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [still])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}
