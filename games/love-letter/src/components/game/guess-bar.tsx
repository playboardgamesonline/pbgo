"use client"

import { CARDS, type CharacterKey, GUESSES } from "@love-letter/engine"
import { isMissing } from "@pbgo/core/lib/missing"
import { cn } from "@pbgo/ui/utils"
import type { ClientCatalog } from "../../lib/catalog"

type Props = {
  catalog: ClientCatalog
  disabled: boolean
  onGuess: (type: CharacterKey) => void
}

/**
 * What a Guard names, once its player is chosen: the nine values other than the Guard's, from the Spy (0) to the Princess (9), each a round disc with its number alone, in a row at the foot of the screen. Pressing a disc plays the Guard at once, naming that
 * character (the owner's call, 2026-12-05: no faces, no names, no button). The row is a page element in the layer of the HUD, above the room of the cookie banner, and keeps clear of the chat at the bottom right; a screen reader hears the name of each value.
 */
export function GuessBar({ catalog, disabled, onGuess }: Props) {
  const verb = isMissing(catalog.words.guess) ? catalog.words.play : catalog.words.guess
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-8">
      <div data-guess-bar role="group" aria-label={catalog.words.nameCharacter} className="pointer-events-auto flex items-center gap-3">
        {GUESSES.map((type) => (
          <button
            key={type}
            type="button"
            data-guess={type}
            disabled={disabled}
            aria-label={`${verb} · ${CARDS[type].value} · ${catalog.names[type]}`}
            onClick={() => onGuess(type)}
            className={cn(
              "flex size-14 items-center justify-center rounded-full border-2 border-primary bg-background/85 font-display text-2xl font-bold text-foreground shadow-lg outline-none",
              "transition-[transform,background-color,color] duration-150 ease-out",
              "enabled:hover:-translate-y-1 enabled:hover:bg-primary enabled:hover:text-primary-foreground enabled:active:translate-y-0",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
            )}
          >
            {CARDS[type].value}
          </button>
        ))}
      </div>
    </div>
  )
}
