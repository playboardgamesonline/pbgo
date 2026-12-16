"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { SURVEY_COMMENT_MAX, type SessionRatingContext } from "@pbgo/analytics"
import { trackSurvey, useReporting } from "@pbgo/analytics/client"
import { cn } from "@pbgo/ui/utils"
import { AnimatePresence, motion as animated } from "motion/react"
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { EASE_STANDARD, fade, travel, type Motion } from "../../lib/motion-preference"
import { countPlatformGame, platformSurveyRecent, readPlatformSurveyMemory } from "../../lib/platform-survey"
import { ratingAnswered, ratingShown, readRatingMemory, shouldAskRating, writeRatingMemory } from "../../lib/session-rating"
import { gameOverStyle, type GameOverTheme } from "../../lib/ui-theme"
import { useText } from "../skin-provider"

/** How long after the result card the question comes: the result is read first. */
const ASK_DELAY = 1600
/** How long the thanks stay before the corner is empty again. */
const THANKS_FOR = 1800

export type Mark = 1 | 2 | 3 | 4 | 5
const MARKS: readonly Mark[] = [1, 2, 3, 4, 5]

/** Where the question is: a mark to give, a word to add once it is given, then the thanks. */
export type RatingStep = "mark" | "comment" | "thanks"

const SMALL_BUTTON =
  "grid shrink-0 cursor-pointer place-items-center bg-current/10 transition-colors hover:bg-current/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none"

/**
 * The question of the end of a game, in the corner of the screen and in the game's look (the surface, ink and accent of its result card): five marks, then, once one is pressed, a field for a word and its Send. Not a window: the
 * board and the result stay free, and the corner is closed with its cross. Pure presentation, for the connected `SessionRating` and the design docs.
 */
export function SessionRatingCard({
  theme,
  motion,
  step,
  mark,
  onMark,
  onSend,
  onClose,
  className,
}: {
  theme: GameOverTheme
  motion: Motion
  step: RatingStep
  mark: Mark | null
  onMark: (mark: Mark) => void
  onSend: (comment: string) => void
  onClose: () => void
  className?: string
}) {
  const t = useText()
  const [comment, setComment] = useState("")
  const title = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (step === "comment") field.current?.focus({ preventScroll: true })
  }, [step])
  const lively = motion === "lively"
  return (
    <animated.section
      aria-labelledby={title}
      initial={{ opacity: 0, y: travel(motion, 16), scale: lively ? 0.97 : 1 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: travel(motion, 12) }}
      transition={lively ? { type: "spring", stiffness: 260, damping: 26 } : { duration: fade(motion, 0.25), ease: EASE_STANDARD }}
      className={cn("ph-no-capture pointer-events-auto relative w-[min(19rem,calc(100vw-2.5rem))] border p-4 font-sans tracking-[-0.01em] shadow-[0_10px_30px_rgb(0_0_0/35%)]", className)}
      style={{ ...gameOverStyle(theme), borderRadius: `min(${theme.radius}, 1.5rem)`, borderColor: "rgb(255 255 255 / 0.1)" } as CSSProperties}
    >
      {step === "thanks" ? (
        <p id={title} role="status" className="py-1 text-center text-sm font-semibold">
          {t("ratingThanks")}
        </p>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <h2 id={title} className="min-w-0 flex-1 pt-1.5 text-sm leading-snug font-semibold text-balance">
              {t("ratingQuestion")}
            </h2>
            <button type="button" aria-label={t("close")} title={t("close")} onClick={onClose} className={cn(SMALL_BUTTON, "size-8 rounded-full")}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3.5" />
            </button>
          </div>
          <div role="radiogroup" aria-labelledby={title} className="mt-3 grid grid-cols-5 gap-1.5">
            {MARKS.map((value) => {
              const on = mark === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onMark(value)}
                  className={cn(SMALL_BUTTON, "h-10 rounded-xl text-base font-semibold tabular-nums", on && "bg-foreground text-background hover:bg-foreground")}
                >
                  {value}
                </button>
              )
            })}
          </div>
          <div aria-hidden className="mt-1.5 flex justify-between text-xs opacity-55">
            <span>{t("ratingLow")}</span>
            <span>{t("ratingHigh")}</span>
          </div>
          {step === "comment" && (
            <form
              className="mt-3 flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                onSend(comment)
              }}
            >
              <textarea
                ref={field}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={SURVEY_COMMENT_MAX}
                rows={3}
                aria-label={t("ratingComment")}
                placeholder={t("ratingComment")}
                onKeyDown={(event) => {
                  // Enter sends, as in the chat; Shift+Enter goes to the line
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    onSend(comment)
                  }
                }}
                className="w-full resize-none rounded-xl bg-current/10 px-3 py-2 text-sm leading-snug text-current placeholder:text-current/50 focus:outline-2 focus:outline-current/40"
              />
              <button
                type="submit"
                className="h-9 cursor-pointer self-end rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition-[filter] hover:brightness-110 motion-reduce:transition-none"
              >
                {t("feedbackSend")}
              </button>
            </form>
          )}
        </>
      )}
    </animated.section>
  )
}

/** The words at the two ends of the marks, as the PostHog survey has them. */
export const SESSION_RATING_LABELS = { low: "Not at all", high: "Loved it" } as const

/**
 * The connected question: asked at the end of a game when this device has not been asked about this game yet, then rarely (`shouldAskRating`: days between two questions, weeks before the same game, never again after a few left
 * unanswered), and only on the pages that report, with the visitor's consent as every event has it (`trackSurvey`). A spectator is never asked. The answer goes to the PostHog survey "End of game: session rating": the mark as soon
 * as it is pressed, then the answer once more, with the word if one was written, when it is sent or the corner is closed.
 */
export function SessionRating({ game, code, players, ranked, member, theme, motion, enabled = true, tucked = false }: { game: string; code: string; players: number; ranked: boolean; member: boolean; theme: GameOverTheme; motion: Motion; enabled?: boolean; tucked?: boolean }) {
  const reporting = useReporting()
  const [step, setStep] = useState<RatingStep | null>(null)
  const [mark, setMark] = useState<Mark | null>(null)
  const firstTime = useRef(false)
  const submission = useRef<string | null>(null)
  // The rank is known a little after the card: the value of the moment of the answer is the one sent
  const live = useRef({ players, ranked, member })
  useEffect(() => {
    live.current = { players, ranked, member }
  }, [players, ranked, member])
  const context = (): SessionRatingContext => ({ survey: "session-rating", game, ...live.current, first_time: firstTime.current })

  // A game finished at a seat counts toward the use of the site that the platform's survey waits for (`platform-survey.ts`), whether this one asks or not
  useEffect(() => {
    if (enabled) countPlatformGame(code)
  }, [enabled, code])

  useEffect(() => {
    if (!enabled || !reporting) return
    const timer = setTimeout(() => {
      const now = Date.now()
      const memory = readRatingMemory()
      if (!shouldAskRating(memory, game, now)) return
      // Never right after the platform's survey: one question at a time, a few days apart
      if (platformSurveyRecent(readPlatformSurveyMemory(), now)) return
      firstTime.current = !memory.games[game]
      writeRatingMemory(ratingShown(memory, game, now))
      setStep("mark")
      trackSurvey("survey shown", context())
    }, ASK_DELAY)
    return () => clearTimeout(timer)
    // One question per table at the most
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the context is read when it is asked, not a reason to ask again
  }, [enabled, reporting, game, code])

  useEffect(() => {
    if (step !== "thanks") return
    const timer = setTimeout(() => setStep(null), THANKS_FOR)
    return () => clearTimeout(timer)
  }, [step])

  function give(value: Mark) {
    if (mark === null) writeRatingMemory(ratingAnswered(readRatingMemory(), game))
    submission.current ??= crypto.randomUUID()
    setMark(value)
    setStep("comment")
    trackSurvey("survey sent", { ...context(), rating: value, submission: submission.current, completed: false })
  }

  function finish(comment?: string) {
    if (mark === null || !submission.current) return
    trackSurvey("survey sent", { ...context(), rating: mark, ...(comment ? { comment } : {}), submission: submission.current, completed: true })
  }

  // On a short screen (a phone sideways, or turned) the card of the result fills the screen: the rating waits while it is open (`tucked`), then shows at the top left, over the log of the turns, clear of the results button and the chat
  return (
    <div className={cn("pointer-events-none fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 short:top-[max(0.75rem,env(safe-area-inset-top))] short:right-auto short:bottom-auto short:left-[max(1rem,env(safe-area-inset-left))]", tucked && "short:hidden")}>
      <AnimatePresence>
        {step && (
          <SessionRatingCard
            key="rating"
            theme={theme}
            motion={motion}
            step={step}
            mark={mark}
            onMark={give}
            onSend={(comment) => {
              finish(comment)
              setStep("thanks")
            }}
            onClose={() => {
              if (mark === null) trackSurvey("survey dismissed", context())
              else finish()
              setStep(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
