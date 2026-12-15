import { Fragment } from "react"
import { CreditLink } from "@pbgo/ui/platform/credit-link"
import { cn } from "@pbgo/ui/utils"
import type { GamePage } from "@/lib/game-page"
import { BggButton } from "./bgg-button"

// The credits of a game, in the head of its page under the buttons, small and quiet (14px, the muted text): the people and the publishers, then the year the game came out, packed in one line that wraps, with no label and a "·" after each term but the last. The labels (Designer, Artist, Publisher, each in the plural when there are
// several, and Released) are not drawn: a screen reader still has them, before each term, and does not read the dots. At the end of the line comes BoardGameGeek's "Powered by BGG" logo, as small and as quiet, a small link that
// leads to the game's page there (`BggButton`: BoardGameGeek's own "Powered by BGG" logo, the credit it asks for the figures it gives the catalog), there only when the Studio has the game's id. There is no link to buy the game: the platform has no shop yet (the owner, 2026-12-15), so the Studio's `buyUrl` is read and not drawn. A publisher is a link to its website, with its logo before its name (on a small light plate), else the icon of that site, the two being one link. Nothing is drawn when the Studio has none of it: nothing stands in for what is missing.

export type GameCreditsProps = Pick<GamePage, "facts" | "bgg"> & { className?: string }

export function GameCredits({ facts, bgg, className }: GameCreditsProps) {
  if (facts.length === 0 && !bgg) return null

  return (
    <div role="group" aria-label="Credits" data-slot="game-credits" className={cn("flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground/60", className)}>
      {facts.length > 0 && (
        <ul className="flex flex-wrap">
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
