"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"
import { useText } from "../skin-provider"
import { FeedbackWindow } from "./game-windows"

const BetaContext = createContext(false)

/** Tells the screen of a game whether the game is in beta (`isBetaGame` of the registry), which the app's layout of a game reads, since core never reads the registry. */
export function BetaProvider({ beta, children }: { beta: boolean; children: ReactNode }) {
  return <BetaContext.Provider value={beta}>{children}</BetaContext.Provider>
}

/** Whether the game shown is in beta: false outside a game's screen. */
export const useBeta = () => useContext(BetaContext)

/**
 * The invitation of a game in beta to say what one thinks of it: "Game in beta" and a short line, text laid on the table in the game's look (`table-ink`), under the logo at the top left. The whole of it is one button, which opens the
 * window of the feedback at once; the message goes where every feedback goes (the gamemaster's Feedback). `compact`, for a window with no column (a phone), stands beside the dock, aligned to the right, with fewer words on a phone. Nothing for a game out of the beta.
 */
export function BetaFeedback({ gameCode, compact = false }: { gameCode: string; compact?: boolean }) {
  const t = useText()
  const beta = useBeta()
  const [open, setOpen] = useState(false)
  if (!beta) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group/beta table-ink pointer-events-auto flex cursor-pointer flex-col gap-0.5 rounded-sm text-sm leading-snug text-foreground outline-offset-4 outline-foreground focus-visible:outline-2",
          compact ? "w-36 items-end text-right short:w-24 short:text-xs" : "w-44 items-start text-left",
        )}
      >
        <span className="font-semibold">{t("betaLabel")}</span>
        <span className="text-balance underline decoration-foreground/40 underline-offset-4 transition-colors group-hover/beta:decoration-foreground motion-reduce:transition-none">
          {compact ? (
            <>
              <span className="short:hidden">{t("betaFeedback")}</span>
              <span className="hidden short:inline">{t("feedbackButton")}</span>
            </>
          ) : (
            t("betaFeedback")
          )}
        </span>
      </button>
      <FeedbackWindow open={open} onOpenChange={setOpen} gameCode={gameCode} />
    </>
  )
}
