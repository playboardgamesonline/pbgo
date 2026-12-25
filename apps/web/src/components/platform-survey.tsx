"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { useAccount } from "@pbgo/accounts/client"
import { SURVEY_COMMENT_MAX, type PlatformSurveyContext } from "@pbgo/analytics"
import { trackSurvey, useConsentSettled, useReporting } from "@pbgo/analytics/client"
import {
  platformDayActive,
  platformSurveyAnswered,
  platformSurveyShown,
  readPlatformSurveyMemory,
  shouldAskPlatformSurvey,
  writePlatformSurveyMemory,
} from "@pbgo/core/lib/platform-survey"
import { readRatingMemory } from "@pbgo/core/lib/session-rating"
import { SatisfactionSurvey, type SatisfactionMark, type SatisfactionStep } from "@pbgo/ui/platform/satisfaction-survey"
import { localeOfPath } from "@/lib/i18n/locales"
import { useCookieLocale } from "@/lib/i18n/site-locale"
import { SURVEY_TEXTS } from "@/lib/i18n/survey"
import { useQueue } from "@/lib/matchmaking"

/** How long a member is on the hub before the question comes: they came to do something, which comes first. */
const ASK_DELAY = 20_000
/** How long the thanks stay before the corner is empty again. */
const THANKS_FOR = 2_000

/** The pages it never comes up on: the sign-in and its steps, the legal pages and the docs (read, not used), the settings (a window of their own). */
const QUIET_PAGES = ["/login", "/signup", "/auth", "/logout", "/legal", "/privacy", "/terms", "/docs", "/me/settings", "/settings"]
const quietPage = (path: string) => QUIET_PAGES.some((page) => path === page || path.startsWith(`${page}/`))
/** On a phone the card would cover the foot of the home's play zone, its Play button: there it waits for another page. */
const PHONE = "(max-width: 767px)"
const coversPlay = (path: string) => path === "/play" && window.matchMedia(PHONE).matches

/**
 * How a member likes the platform, asked now and then in the bottom right corner of the hub (the layout mounts it once). Only a signed-in member, only on the hub (never on a game's screen, so never during a game and never to a
 * spectator), only after a real use on this device (games finished, days of use), then months apart, and never again after it is left unanswered twice in a row (`shouldAskPlatformSurvey`). It waits for the cookie banner to be
 * answered and for a search to end, so that it is never the second card on the screen, and it never comes up within days of the rating of a game. Nothing moves for it: it floats (`SatisfactionSurvey`). The answer goes to the
 * PostHog survey "Platform: member satisfaction (CSAT)" with the consent every event has (`trackSurvey`): the face as soon as it is picked, then the answer once more, with the word if one was written, when it is sent or closed.
 */
export function PlatformSurvey() {
  const state = useAccount()
  const pathname = usePathname()
  const reporting = useReporting()
  const settled = useConsentSettled()
  const searching = useQueue() !== null
  const locale = useCookieLocale()
  const member = state.status === "signed-in" ? state.account.id : null

  const [step, setStep] = useState<SatisfactionStep | null>(null)
  const [mark, setMark] = useState<SatisfactionMark | null>(null)
  const context = useRef<PlatformSurveyContext | null>(null)
  const submission = useRef<string | null>(null)
  // One question per visit at the most
  const [asked, setAsked] = useState(false)

  // A day the member opened the hub counts toward the use the question waits for
  useEffect(() => {
    if (member) writePlatformSurveyMemory(platformDayActive(readPlatformSurveyMemory(), Date.now()))
  }, [member])

    const ready = !!member && reporting && settled && !searching && !quietPage(localeOfPath(pathname).path) && !asked
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => {
      if (document.visibilityState !== "visible" || coversPlay(pathname)) return
      const now = Date.now()
      const memory = readPlatformSurveyMemory()
      if (!shouldAskPlatformSurvey(memory, now, readRatingMemory().last)) return
      setAsked(true)
      context.current = { survey: "platform", locale, games: memory.games, active_days: memory.days, first_time: memory.asked === null }
      writePlatformSurveyMemory(platformSurveyShown(memory, now))
      setStep("mark")
      trackSurvey("survey shown", context.current)
    }, ASK_DELAY)
    return () => clearTimeout(timer)
  }, [ready, locale, pathname])

  useEffect(() => {
    if (step !== "thanks") return
    const timer = setTimeout(() => setStep(null), THANKS_FOR)
    return () => clearTimeout(timer)
  }, [step])

  function give(value: SatisfactionMark) {
    if (!context.current) return
    if (mark === null) writePlatformSurveyMemory(platformSurveyAnswered(readPlatformSurveyMemory()))
    submission.current ??= crypto.randomUUID()
    setMark(value)
    setStep("comment")
    trackSurvey("survey sent", { ...context.current, rating: value, submission: submission.current, completed: false })
  }

  function finish(comment?: string) {
    if (!context.current || mark === null || !submission.current) return
    trackSurvey("survey sent", { ...context.current, rating: mark, ...(comment ? { comment } : {}), submission: submission.current, completed: true })
  }

  if (!step) return null
  return (
    <div className="pointer-events-none fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 sm:right-6 sm:bottom-6">
      <SatisfactionSurvey
        texts={SURVEY_TEXTS[locale]}
        lang={locale}
        step={step}
        mark={mark}
        maxLength={SURVEY_COMMENT_MAX}
        onMark={give}
        onSend={(comment) => {
          finish(comment)
          setStep("thanks")
        }}
        onClose={() => {
          if (mark === null && context.current) trackSurvey("survey dismissed", context.current)
          else finish()
          setStep(null)
        }}
      />
    </div>
  )
}
