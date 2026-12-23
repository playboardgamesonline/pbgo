"use client"

import { AnimatePresence, motion } from "motion/react"
import { fade } from "../../lib/motion-preference"
import { useMotion } from "../../lib/use-motion"

/** What a card held up to be read says: its name, and what it does, in the game's words */
export type CardNoteText = { title: string; text: string }

/**
 * The words of a card held up in the middle of the screen (`CardFocus` of `@pbgo/table`), written at its right, for a card that prints a picture and no text. The player asked for it by pressing the card, so it is not the aid that tells a
 * card's power above the hand (`card-powers`) and does not follow its switch. A board mounts it in the `overlay` of `GameHud` with the words of the card it holds up, null when none is. Placed from the height of the screen of the game, as
 * the card is sized (its container, so that a phone held upright, whose screen is drawn turned, reads the same). It takes no press: a press anywhere lays the card back.
 */
export function CardNote({ note }: { note: CardNoteText | null }) {
  const mode = useMotion()
  return (
    <div className="pointer-events-none absolute inset-0 z-10 [container-type:size]">
      <AnimatePresence>
        {note && (
          <motion.div
            key={note.title}
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: fade(mode, 0.2), delay: fade(mode, 0.15) } }}
            exit={{ opacity: 0, transition: { duration: fade(mode, 0.12) } }}
            className="absolute top-1/2 left-[calc(50%+27cqh)] flex w-72 -translate-y-1/2 flex-col gap-3 text-foreground short:w-44 short:gap-1.5"
          >
            <p className="font-display text-2xl leading-tight font-semibold text-balance short:text-base">{note.title}</p>
            <p className="font-sans text-base leading-snug text-pretty text-foreground/85 short:text-xs">{note.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
