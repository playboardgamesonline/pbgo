import * as React from "react"
import still from "../platform/crown.png"
import tilted from "../platform/crown-tilted.png"
import { cn } from "../utils"
import turning from "./crown-turn.webp"

/**
 * The crown of the player whose turn it is, for the screen around the table: the 3D crown of the boards (`TurnCrown` of `@pbgo/table`: its shape, its matcap and the tone mapping of the canvas, seen from 12 degrees above) filmed while it turns, on a transparent ground (`crown-turn.webp`: a fifth of a turn, 36 frames in
 * 1.8 s, which loops without a seam since the crown has five points). When the crown of the boards changes, this film is made again. `still`: the picture of the same crown that does not move, where motion is reduced. Decorative: the caller says whose turn it is in words. `className` gives its size and its place.
 */
function TurnCrown({ still: calm = false, className, ...props }: { still?: boolean } & Omit<React.ComponentProps<"img">, "src" | "alt" | "width" | "height">) {
  const picture = calm ? still : turning
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the package is framework-free, and the film is 72px wide for every size it is drawn at
    <img data-slot="turn-crown" src={picture.src} width={picture.width} height={picture.height} alt="" aria-hidden="true" draggable={false} className={cn("pointer-events-none size-6 max-w-none object-contain", className)} {...props} />
  )
}

/** The address of the picture of the same crown worn beside a name, for what is drawn outside the page (the share picture): seen from 26 degrees above, one of its points toward the reader, leaning 18 degrees to the right. */
const CROWN_SRC: string = tilted.src

export { CROWN_SRC, TurnCrown }
