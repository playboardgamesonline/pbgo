import * as React from "react"
import { cn } from "../utils"

type CoverDriftProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The covers of the games, 4:3, at least 192 pixels wide. Each row holds all of them, in the same order from another one. None: nothing is drawn, and the covers fade in once they are there. */
  covers: readonly string[]
  /** How many rows. */
  rows?: number
  /** `sm` for the head of a window, `lg` for a whole page: larger covers (at least 352 pixels wide), and more of them in a row. */
  size?: "sm" | "lg"
}

/** The seconds a cover takes to give its place to the next: slow enough to be a background. */
const SECONDS_A_COVER = 7

/** Enough covers for one length of a row to be wider than the box: fewer are said again. */
const LEAST = { sm: 10, lg: 20 }

/**
 * Rows of covers laid across, tilted, that drift slowly, one row to the left and the next to the right, and fade into the surface toward the foot: a background for the head of a window, or for a page (`lg`), that speaks of the games. It fills the box its caller gives it (`absolute`, a height), is hidden from a screen reader and
 * takes no press. A row holds its covers twice and moves by one length, so that it has no end. With less motion it stands still.
 */
function CoverDrift({ covers, rows = 3, size = "sm", className, ...props }: CoverDriftProps) {
  const line = covers.length === 0 ? [] : Array.from({ length: Math.ceil(LEAST[size] / covers.length) }, () => covers).flat()
  return (
    // Left to right in every language: the rows are placed by their left edge
    <div data-slot="cover-drift" aria-hidden="true" dir="ltr" className={cn("pointer-events-none overflow-hidden mask-b-from-35% mask-b-to-100%", className)} {...props}>
      {line.length > 0 && (
        <div
          className={cn(
            "absolute flex -rotate-12 flex-col gap-2 opacity-70 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-slow",
            // Turned about its middle, a row goes down at the left by a tenth of its width: it starts that much higher
            size === "sm" ? "-inset-x-16 -top-14" : "-inset-x-32 -top-[calc(12vw+4rem)] gap-3",
          )}
        >
          {Array.from({ length: rows }, (_, row) => {
            // Another cover first on each row, so that no two rows show the same game one above the other
            const from = (row * 4) % line.length
            const covering = [...line.slice(from), ...line.slice(0, from)]
            return (
              <div
                key={row}
                className="flex w-max motion-safe:animate-[cover-drift_var(--drift)_linear_infinite]"
                style={{ "--drift": `${covering.length * SECONDS_A_COVER}s`, animationDirection: row % 2 === 1 ? "reverse" : "normal" } as React.CSSProperties}
              >
                {[...covering, ...covering].map((cover, index) => (
                  // eslint-disable-next-line @next/next/no-img-element -- the package is framework-free
                  <img key={index} src={cover} alt="" decoding="async" className={cn("mr-2 aspect-4/3 w-24 shrink-0 rounded-lg bg-muted object-cover", size === "lg" && "mr-3 w-32 rounded-2xl sm:w-44")} />
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export { CoverDrift }
export type { CoverDriftProps }
