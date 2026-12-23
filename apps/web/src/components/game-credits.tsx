import { Fragment } from "react"
import { CreditLink } from "@pbgo/ui/platform/credit-link"
import { cn } from "@pbgo/ui/utils"
import type { GamePage } from "@/lib/game-page"
import { BggButton } from "./bgg-button"

// The credits of a game, in the head of its page under the buttons, small and quiet (14px, the muted text): the people and the publishers, then the year the game came out, packed in one line that wraps, with no label and a "·" after each term but the last. The labels (Designer, Artist, Publisher, each in the plural when there are
// several, and Released) are not drawn: a screen reader still has them, before each term, and does not read the dots. At the end of the line comes BoardGameGeek's "Powered by BGG" logo, as small and as quiet, a small link that
// leads to the game's page there (no link to buy the game: the owner's decision, 2026-12-17) (`BggButton`: BoardGameGeek's own "Powered by BGG" logo, the credit it asks for the figures it gives the catalog), there only when the Studio has the game's id. A publisher is a link to its website, with its logo before its name (no plate: the Studio holds a version that reads on the dark page), else the icon of that site, and the arrow of a link to another site after it, all one link. Nothing is drawn when the Studio has none of it: nothing stands in for what is missing.

export type GameCreditsProps = Pick<GamePage, "facts" | "bgg"> & { slug: string; className?: string; label?: string }

export function GameCredits({ facts, bgg, className, label = "Credits" }: GameCreditsProps) {
  if (facts.length === 0 && !bgg) return null

  return (
    <div role="group" aria-label={label} data-slot="game-credits" className={cn("flex flex-wrap items-center gap-x-6 gap-y-4 text-sm text-muted-foreground/60", className)}>
      {facts.length > 0 && (
        <ul className="flex flex-wrap gap-y-2.5 leading-6">
          {facts.map((fact, index) => (
            <li key={fact.label} className="text-muted-foreground">
              <span className="sr-only">{fact.label}: </span>
              {fact.values.map((value, valueIndex) => (
                <Fragment key={`${value.text}-${valueIndex}`}>
                  {valueIndex > 0 && ", "}
                  {value.href ? (
                    <CreditLink href={value.href} icon={value.icon} logo={value.logo} className="text-muted-foreground">
                      {value.text}
                    </CreditLink>
                  ) : (
                    value.text
                  )}
                </Fragment>
              ))}
              {index < facts.length - 1 && (
                <span aria-hidden="true" className="px-2 text-muted-foreground/60">
                  ·
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {bgg && <BggButton href={bgg.href} />}
    </div>
  )
}
