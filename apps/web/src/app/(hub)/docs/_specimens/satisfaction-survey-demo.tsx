"use client"

import * as React from "react"
import { Button } from "@pbgo/ui/platform/button"
import { SatisfactionSurvey, type SatisfactionMark, type SatisfactionStep } from "@pbgo/ui/platform/satisfaction-survey"
import { SURVEY_TEXTS } from "@/lib/i18n/survey"

/**
 * The platform's survey in the corner of a stand-in page. A real page pins it with `fixed`; here `absolute` keeps it inside the stand-in page, where it floats over the page and moves nothing. Pick a face, write a word, send or
 * close it, and a button brings it back. `step` and `mark` are where the card opens.
 */
export function SatisfactionSurveyDemo({ step: first = "mark", mark: picked = null }: { step?: SatisfactionStep; mark?: SatisfactionMark | null }) {
  const [step, setStep] = React.useState<SatisfactionStep | null>(first)
  const [mark, setMark] = React.useState<SatisfactionMark | null>(picked)
  React.useEffect(() => {
    if (step !== "thanks") return
    const timer = setTimeout(() => setStep(null), 2000)
    return () => clearTimeout(timer)
  }, [step])

  return (
    <div className="relative flex h-96 flex-col overflow-hidden rounded-2xl border bg-background">
      <div className="p-4">
        <Button
          variant="outline"
          size="sm"
          disabled={step !== null}
          onClick={() => {
            setMark(null)
            setStep("mark")
          }}
        >
          Ask again
        </Button>
      </div>
      {step && (
        <div className="pointer-events-none absolute right-4 bottom-4">
          <SatisfactionSurvey
            texts={SURVEY_TEXTS.en}
            step={step}
            mark={mark}
            onMark={(value) => {
              setMark(value)
              setStep("comment")
            }}
            onSend={() => setStep("thanks")}
            onClose={() => setStep(null)}
          />
        </div>
      )}
    </div>
  )
}
