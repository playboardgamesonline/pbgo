"use client"

import type { Role } from "@courtisans/engine"
import { AnimatePresence, motion } from "motion/react"
import { useCourtisans } from "./context"
import { RolePictogram } from "./pictograms"

/**
 * What the role of a card of the hand does, in the rulebook's words (the `effect` of its `role` in Sanity): shown while the card is under the
 * pointer or picked, so that a player who has not read the rules knows what a noble, a spy, an assassin or a guard does. A card with no role says nothing.
 */
export function RoleHint({ role }: { role: Role | null }) {
  const { catalog } = useCourtisans()
  const info = role ? catalog.roles[role] : null
  return (
    <AnimatePresence>
      {info && role && (
        <motion.div
          key={role}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.15 }}
          role="status"
          className="pointer-events-none flex max-w-sm flex-col gap-1.5 font-sans text-foreground short:max-w-72 short:gap-1"
        >
          <p className="flex items-center gap-2 font-display text-xl leading-none font-semibold short:text-base">
            <RolePictogram role={role} className="size-6 short:size-5" />
            {info.name}
          </p>
          <p className="text-sm leading-snug whitespace-pre-line text-foreground/80 short:text-xs">{info.effect}</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
