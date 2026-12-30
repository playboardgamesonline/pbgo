import "server-only"
import { cn } from "@pbgo/ui/utils"
import { countryName } from "../../lib/local-hours"
import { COUNTRY_DOTS, COUNTRY_PATHS, UNCODED, WORLD_SIZE } from "../../lib/world-map"

/** The strengths of the one hue of the map, from a single person to the most. */
const STEPS = ["fill-series-1/30", "fill-series-1/45", "fill-series-1/60", "fill-series-1/80", "fill-series-1"] as const

/** A country with somebody in it: the one under the pointer, or reached with the keyboard, is outlined and the others step back. */
const MARK = "transition-opacity duration-base ease-standard group-data-active/countries:opacity-40 data-on:stroke-foreground data-on:stroke-[1.5] group-data-active/countries:data-on:opacity-100 [a:focus-visible>&]:stroke-foreground"

/** The step of a count: by its logarithm, so that a country with a hundred people does not make every other one look empty. */
const stepOf = (people: number, max: number) => (max <= 1 ? STEPS.length - 1 : Math.min(STEPS.length - 1, Math.floor((Math.log(people) / Math.log(max)) * STEPS.length)))

/** The world, each country in one hue, the stronger the more people it has; pressed, it leads to its players. `CountryExplorer` says the one under the pointer. A country too small to be drawn is a dot when somebody is there. */
export function WorldMap({ counts, href, className }: { counts: readonly { key: string; people: number }[]; /** Where a press on a country leads */ href: (code: string) => string; className?: string }) {
  const by = new Map(counts.map((c) => [c.key, c.people]))
  const max = Math.max(1, ...by.values())
  const title = (code: string, people: number) => `${countryName(code)}: ${people.toLocaleString("en-GB")}`
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <svg viewBox={`0 0 ${WORLD_SIZE.width} ${WORLD_SIZE.height}`} role="group" aria-label="Map of the players by country" className="w-full stroke-card stroke-[0.75]">
        <path d={UNCODED} className="fill-muted" />
        {Object.entries(COUNTRY_PATHS).map(([code, d]) => {
          const people = by.get(code) ?? 0
          return people ? (
            <a key={code} href={href(code)} aria-label={title(code, people)} className="outline-none">
              <path d={d} data-country={code} className={cn(MARK, STEPS[stepOf(people, max)])} />
            </a>
          ) : (
            <path key={code} d={d} className="fill-muted" />
          )
        })}
        {Object.entries(COUNTRY_DOTS).map(([code, [x, y]]) => {
          const people = by.get(code)
          return people ? (
            <a key={code} href={href(code)} aria-label={title(code, people)} className="outline-none">
              <circle cx={x} cy={y} r={5} data-country={code} className={cn(MARK, STEPS[stepOf(people, max)])} />
            </a>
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
