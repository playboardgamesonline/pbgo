"use client"

import { AnimatePresence, motion } from "motion/react"
import { noticeShade } from "../../lib/announcement-settings"
import { useOptionalBinding } from "../../lib/binding-context"
import { EASE_STANDARD, fade } from "../../lib/motion-preference"
import { useMotion } from "../../lib/use-motion"

/**
 * The shade behind a notice, the one of the announcements (`noticeShade`), for as long as `show`: from the top edge of the screen, or a band around a line that stands at `middle` of its height. It lies on the table alone, under the corners of the HUD and
 * the column of information, and stays from a notice to the next one.
 */
export function NoticeShade({ show, middle }: { show: boolean; middle?: number }) {
  const mode = useMotion()
  const { opacity, ...style } = noticeShade(useOptionalBinding()?.UI_THEME?.announcement, middle)
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={middle ?? "top"}
          aria-hidden
          data-hud="notice-shade"
          data-at={middle === undefined ? "top" : "middle"}
          className="pointer-events-none absolute inset-0 z-[1]"
          style={style}
          initial={{ opacity: 0 }}
          animate={{ opacity: Number(opacity) }}
          exit={{ opacity: 0 }}
          transition={{ duration: fade(mode, 0.35), ease: EASE_STANDARD }}
        />
      )}
    </AnimatePresence>
  )
}
