import * as React from "react"
import { cn } from "../utils"
import crown from "./crown.png"

/**
 * The gold crown of the tables, worn over the picture of the player who opened a table or leads a group. It is a picture of the 3D crown that turns over the player of the turn on a board (`TurnCrown` of `@pbgo/table`: its shape, its matcap and the tone mapping of the canvas, seen straight from the front, with a
 * point in front), so that a crown is the same thing in the hub and in a game: when that one changes, this picture is made again. Decorative: the caller says who leads in words. `className` gives its size and its place.
 */
function Crown({ className, ...props }: Omit<React.ComponentProps<"img">, "src" | "alt" | "width" | "height">) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the package is framework-free, and the picture is 144px wide for every size it is drawn at
    <img data-slot="crown" src={crown.src} width={crown.width} height={crown.height} alt="" aria-hidden="true" draggable={false} className={cn("pointer-events-none size-5 max-w-none object-contain", className)} {...props} />
  )
}

export { Crown }
