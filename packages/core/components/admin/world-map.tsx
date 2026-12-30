import "server-only"
import { cn } from "@pbgo/ui/utils"
import { countryName } from "../../lib/local-hours"
import { COUNTRY_DOTS, COUNTRY_PATHS, UNCODED, WORLD_SIZE } from "../../lib/world-map"

/** The strengths of the one hue of the map, from a single person to the most. */
const STEPS = ["fill-series-1/30", "fill-series-1/45", "fill-series-1/60", "fill-series-1/80", "fill-series-1"] as const

/** The step of a count: by its logarithm, so that a country with a hundred people does not make every other one look empty. */
const stepOf = (people: number, max: number) => (max <= 1 ? STEPS.length - 1 : Math.min(STEPS.length - 1, Math.floor((Math.log(people) / Math.log(max)) * STEPS.length)))

/** The world, each country in one hue, the stronger the more people it has; its name and its count under the pointer. A country too small to be drawn is a dot when somebody is there. */
export function WorldMap({ counts, className }: { counts: readonly { key: string; people: number }[]; className?: string }) {
  const by = new Map(counts.map((c) => [c.key, c.people]))
  const max = Math.max(1, ...by.values())
  const title = (code: string, people: number) => `${countryName(code)}: ${people.toLocaleString("en-GB")}`
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <svg viewBox={`0 0 ${WORLD_SIZE.width} ${WORLD_SIZE.height}`} role="img" aria-label="Map of the players by country" className="w-full stroke-card stroke-[0.75]">
        <path d={UNCODED} className="fill-muted" />
        {Object.entries(COUNTRY_PATHS).map(([code, d]) => {
          const people = by.get(code) ?? 0
          return people ? (
            <path key={code} d={d} className={cn("transition-opacity hover:opacity-80", STEPS[stepOf(people, max)])}>
              <title>{title(code, people)}</title>
            </path>
          ) : (
            <path key={code} d={d} className="fill-muted" />
          )
        })}
        {Object.entries(COUNTRY_DOTS).map(([code, [x, y]]) => {
          const people = by.get(code)
          return people ? (
            <circle key={code} cx={x} cy={y} r={5} className={STEPS[stepOf(people, max)]}>
              <title>{title(code, people)}</title>
            </circle>
          ) : null
        })}
      </svg>
      <figcaption className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
        1
        <span className="flex gap-0.5" aria-hidden="true">
          {["bg-series-1/30", "bg-series-1/45", "bg-series-1/60", "bg-series-1/80", "bg-series-1"].map((c) => (
            <span key={c} className={cn("h-2 w-5 first:rounded-l-full last:rounded-r-full", c)} />
          ))}
        </span>
        {max.toLocaleString("en-GB")}
      </figcaption>
    </figure>
  )
}
