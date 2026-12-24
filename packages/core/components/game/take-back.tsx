"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Undo02Icon } from "@hugeicons/core-free-icons"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { EASE_STANDARD } from "@pbgo/ui/motion"
import { cn } from "@pbgo/ui/utils"
import { useApi } from "../../lib/binding-context"
import { INFO_MOMENT } from "../../lib/info-moment"
import { fade, travel } from "../../lib/motion-preference"
import { TAKE_BACK_MS } from "../../lib/take-back"
import { useMotion } from "../../lib/use-motion"
import { useText } from "../skin-provider"
import { useGame } from "./context"
import { InfoMomentView } from "./info-moment"
import { NoticeShade } from "./notice-shade"
import { PlayerAvatar } from "./player-seat"
import { useTableLine } from "./table-line"
import { PlayerName } from "./ticker"

/** At the left of the chat's field (22rem wide, 1.25rem from the edge), and beside it when the dock of the social panel pushes it aside; in the band of the notices on a short viewport */
const BY_THE_CHAT = cn(
  "pointer-events-none absolute right-[24.25rem] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 flex transition-[right] duration-slow ease-standard motion-reduce:transition-none",
  "group-has-[[data-slot=social-dock][data-state=open]]/hud:right-[45.5rem]",
  "rail:right-[calc(var(--rail)+5.75rem)] rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:right-[calc(var(--rail)+26.75rem)]",
  "short:inset-x-0 short:top-(--notice) short:bottom-auto short:-translate-y-1/2 short:justify-center",
)

/**
 * Taking a move back (`lib/take-back.ts`), on every board (`GameHud` draws it): once the viewer has made a move that can be undone, a button for the few seconds that it can, with a ring that empties, and Ctrl+Z (Cmd+Z on a Mac). It goes as soon as
 * somebody moves. It stands at the foot of the screen, at the left of the chat's field: by the viewer's hand, where the move was made, and over nobody's cards; on a phone held sideways, whose foot is all hand, in the band of the notices.
 * When another player takes theirs back, a line of that band says so, since cards have just moved the wrong way.
 */
export function TakeBack() {
  const { game } = useGame()
  const line = useTableLine()
  const mode = useMotion()
  const t = useText()
  const { takeBack, version, meId } = game
  // The time is over for this version of the table: the table says so itself, but only when it is read again
  const [spent, setSpent] = useState(-1)
  const shown = takeBack && spent !== version ? takeBack : null
  const offered = shown?.state === "open" && !!line
  const taken = shown?.state === "taken" && shown.playerId !== meId ? shown.playerId : null

  const visible = !!shown
  const receivedAt = line?.receivedAt
  const inMs = takeBack?.inMs ?? 0
  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => setSpent(version), Math.max(0, inMs - (performance.now() - (receivedAt ?? performance.now()))))
    return () => clearTimeout(timer)
  }, [visible, version, inMs, receivedAt])

  return (
    <>
      <div className={BY_THE_CHAT} style={{ "--notice": `${INFO_MOMENT.top * 100}%` } as React.CSSProperties}>
        <AnimatePresence>{offered && <TakeBackButton key={`open-${version}`} code={game.code} inMs={shown.inMs} onUpdate={line.onUpdate} />}</AnimatePresence>
      </div>
      <NoticeShade show={!!taken} />
      <div className="pointer-events-none absolute right-(--rail,0px) left-(--rail-mirror,0px) z-30 flex -translate-y-1/2 justify-center px-4" style={{ top: `${INFO_MOMENT.top * 100}%` }}>
        <AnimatePresence>
          {taken && (
            <InfoMomentView
              key={`taken-${version}`}
              moment={{ key: `taken-${version}`, by: taken, text: t("tookBack") }}
              avatar={<PlayerAvatar playerId={taken} size="md" />}
              name={<PlayerName id={taken} />}
              motion={mode}
              className="ph-mask"
            />
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

const RADIUS = 15
const LENGTH = 2 * Math.PI * RADIUS

function TakeBackButton({ code, inMs, onUpdate }: { code: string; inMs: number; onUpdate: NonNullable<ReturnType<typeof useTableLine>>["onUpdate"] }) {
  const t = useText()
  const api = useApi()
  const mode = useMotion()
  const [sending, setSending] = useState(false)
  // A lock of its own: the state is drawn a frame after the press
  const sent = useRef(false)
  // The time it came with: a table read again meanwhile does not start the ring over
  const [left] = useState(inMs)

  const press = useCallback(async () => {
    if (sent.current) return
    sent.current = true
    setSending(true)
    try {
      onUpdate(await api.takeBack(code))
    } catch (error) {
      toast.error((error as Error).message)
      await api.read(code).then(onUpdate, () => {})
      sent.current = false
      setSending(false)
    }
  }, [api, code, onUpdate])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "z" || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return
      // In a field, it undoes what is being written
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]")) return
      event.preventDefault()
      void press()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [press])

  return (
    <motion.button
      type="button"
      data-hud="take-back"
      disabled={sending}
      onClick={() => void press()}
      initial={{ opacity: 0, y: travel(mode, 12) }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: travel(mode, 8) }}
      transition={{ duration: fade(mode, 0.25), ease: EASE_STANDARD }}
      className="group/undo pointer-events-auto flex h-11 cursor-pointer items-center gap-2.5 rounded-full bg-black/60 pr-5 pl-1.5 font-display text-base text-foreground backdrop-blur transition-colors outline-none hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-foreground/60 disabled:cursor-default disabled:opacity-60 motion-reduce:transition-none short:h-10 short:text-sm"
    >
      <span aria-hidden className="relative grid size-8 place-items-center">
        <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90">
          <circle cx="18" cy="18" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2.5" />
          <motion.circle
            cx="18"
            cy="18"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={LENGTH}
            initial={{ strokeDashoffset: LENGTH * (1 - Math.min(1, left / TAKE_BACK_MS)) }}
            animate={{ strokeDashoffset: LENGTH }}
            transition={{ duration: left / 1000, ease: "linear" }}
          />
        </svg>
        <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} className="size-4" />
      </span>
      {t("takeBack")}
    </motion.button>
  )
}
