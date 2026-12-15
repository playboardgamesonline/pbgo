"use client"

import { AnimatePresence, motion } from "motion/react"
import { useEffect } from "react"
import { useAid } from "../../lib/aids-store"
import { useOptionalBinding } from "../../lib/binding-context"
import { clearCardHints, useCardHint } from "./card-hint"

/**
 * Draws the hint of the card a player looks at or picked (`showCardHint`): above the viewer's hand at the bottom left of the screen, in the game's fonts and
 * colours, as plain text on the table like the ticker (no panel, no shadow). It never takes the pointer, so it hides nothing that can be pressed. It is the kit's aid `card-powers`: a player who switched it off
 * in this game (its menu, or their settings) sees none (`useAid`).
 */
export function CardHintHost() {
  const on = useAid(useOptionalBinding()?.SLUG ?? "", "card-powers")
  const shown = useCardHint()
  const hint = on ? shown : null
  useEffect(() => clearCardHints, [])
  return (
    <div className="pointer-events-none absolute bottom-[var(--card-hint-bottom,31%)] left-[max(1.5rem,env(safe-area-inset-left))] z-10 short:left-[max(1rem,env(safe-area-inset-left))]">
      <AnimatePresence>
        {hint && (
          <motion.div
            key={hint.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            role="status"
            className="flex max-w-sm flex-col gap-1.5 font-sans text-foreground short:max-w-72 short:gap-1"
          >
            <p className="flex items-center gap-2 font-display text-xl leading-none font-semibold short:text-base">
              {hint.icon && (
                // eslint-disable-next-line @next/next/no-img-element -- a small pictogram of the game's Sanity project, already sized by its CDN
                <img src={hint.icon} alt="" aria-hidden className="size-6 shrink-0 object-contain short:size-5" />
              )}
              {hint.title}
            </p>
            <p className="text-sm leading-snug whitespace-pre-line text-foreground/80 short:text-xs">{hint.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
