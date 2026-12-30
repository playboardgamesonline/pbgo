"use client"

import { AnimatePresence, motion } from "motion/react"
import { useId, useState } from "react"
import { toast } from "sonner"
import { cn } from "@pbgo/ui/utils"
import { useApi } from "../../lib/binding-context"
import { EASE_STANDARD, fade, travel } from "../../lib/motion-preference"
import { restartOf, restartOpen } from "../../lib/restart"
import { nameList } from "../../lib/words"
import { useMotion } from "../../lib/use-motion"
import { useText, useWords } from "../skin-provider"
import { useGame } from "./context"
import { NoticeShade } from "./notice-shade"
import { useTableLine } from "./table-line"

const BUTTON =
  "h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm [text-shadow:none] transition-transform hover:scale-105 disabled:opacity-60 disabled:hover:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100 short:h-8 short:px-3 short:text-xs"

/**
 * The vote to start the game again (`POST …/restart`), at the top of the screen where the notices stand, for as long as it is open: who asks, and the two answers. A player who agreed reads how many have, and can call the vote off. When
 * nobody else is waited for any more (a player went away since), the one who agreed can say so again, which counts the table anew.
 */
export function RestartNotice() {
  const { game } = useGame()
  const line = useTableLine()
  const t = useText()
  const api = useApi()
  const motionMode = useMotion()
  const labelId = useId()
  const [sending, setSending] = useState(false)
  const open = !!line && restartOpen(game) && !!game.meId
  const { agreed, without, complete } = restartOf(game.players, game.present, game.replay)
  const mine = !!game.meId && agreed.includes(game.meId)
  const seated = game.players.filter((player) => !player.left && !without.includes(player.id)).length
  const words = useWords()
  const names = nameList(game.players.filter((player) => without.includes(player.id)).map((player) => player.nickname), words)
  // The one who asked is the first who voted, whatever their seat
  const asker = game.players.find((player) => player.id === game.replay.find((id) => agreed.includes(id)))

  async function answer(agree: boolean) {
    setSending(true)
    try {
      line?.onUpdate(await api.restart(game.code, agree, { answer: true }))
    } catch (failure) {
      toast.error(failure instanceof Error && failure.message ? failure.message : t("somethingWrong"))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <NoticeShade show={open} />
      <AnimatePresence>
        {open && (
          <motion.div
            data-hud="restart"
            role="group"
            aria-labelledby={labelId}
            initial={{ opacity: 0, y: -travel(motionMode, 20) }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -travel(motionMode, 20) }}
            transition={{ duration: fade(motionMode, 0.3), ease: EASE_STANDARD }}
            className={cn(
              "pointer-events-auto absolute top-[max(1.25rem,env(safe-area-inset-top))] left-[calc((100%-var(--rail,0px)+var(--rail-mirror,0px))/2)] z-30 flex max-w-[calc(100%-var(--rail,0px)-var(--rail-mirror,0px)-3rem)] -translate-x-1/2 items-center gap-3 font-display text-lg leading-tight font-semibold whitespace-nowrap text-foreground table-ink",
              "short:top-[max(0.75rem,env(safe-area-inset-top))] short:w-64 short:max-w-[calc(100%-26rem)] short:flex-wrap short:justify-center short:gap-1.5 short:text-center short:text-sm",
            )}
          >
            <span id={labelId} role="status" className="ph-mask min-w-0 truncate short:line-clamp-2 short:basis-full short:whitespace-normal">
              {mine ? t("restartVotes", { read: agreed.length, total: seated }) : t(without.length > 0 ? "restartAskedWithout" : "restartAsked", { name: asker?.nickname ?? "", names })}
            </span>
            {(!mine || complete) && (
              <button type="button" disabled={sending} onClick={() => void answer(true)} className={cn(BUTTON, "bg-foreground text-background")}>
                {t("restartAgree")}
              </button>
            )}
            <button type="button" disabled={sending} onClick={() => void answer(false)} className={cn(BUTTON, "bg-foreground/15 text-foreground")}>
              {t(mine ? "cancel" : "restartDecline")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
