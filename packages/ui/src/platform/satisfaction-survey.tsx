"use client"

import * as React from "react"
import { Cancel01Icon, HappyIcon, NeutralIcon, Sad02Icon, SmileIcon, UnhappyIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "../utils"
import { Button } from "./button"

/** A mark, from 1 (not at all) to 5 (love it). */
export type SatisfactionMark = 1 | 2 | 3 | 4 | 5

/** Where the question is: a face to pick, a word to add once one is picked, then the thanks. */
export type SatisfactionStep = "mark" | "comment" | "thanks"

/** What the card says, in the member's language: the caller picks the language, the card only shows the words. */
export type SatisfactionTexts = {
  /** The question, which is also the card's accessible name. */
  question: string
  /** The name of each face, from 1 to 5, for a screen reader and the tooltip. */
  faces: readonly [string, string, string, string, string]
  /** The field of the optional word, its label and placeholder. */
  comment: string
  send: string
  close: string
  thanks: string
}

const FACES = [Sad02Icon, UnhappyIcon, NeutralIcon, SmileIcon, HappyIcon] as const
const MARKS: readonly SatisfactionMark[] = [1, 2, 3, 4, 5]
/** Each face wears its mood, red to green (`--mood-<n>`): its ink always, a tint of it under the pointer, and a stronger tint once picked. Written out whole, for Tailwind to find them. */
const MOODS = [
  "text-mood-1 hover:bg-mood-1/15 aria-checked:bg-mood-1/25 aria-checked:ring-mood-1/60",
  "text-mood-2 hover:bg-mood-2/15 aria-checked:bg-mood-2/25 aria-checked:ring-mood-2/60",
  "text-mood-3 hover:bg-mood-3/15 aria-checked:bg-mood-3/25 aria-checked:ring-mood-3/60",
  "text-mood-4 hover:bg-mood-4/15 aria-checked:bg-mood-4/25 aria-checked:ring-mood-4/60",
  "text-mood-5 hover:bg-mood-5/15 aria-checked:bg-mood-5/25 aria-checked:ring-mood-5/60",
] as const

type SatisfactionSurveyProps = {
  texts: SatisfactionTexts
  step: SatisfactionStep
  mark: SatisfactionMark | null
  onMark(mark: SatisfactionMark): void
  /** The word, possibly empty: the caller keeps only what is written. */
  onSend(comment: string): void
  onClose(): void
  /** The longest word kept. */
  maxLength?: number
  /** The language of `texts`, when it can differ from the page's. */
  lang?: string
  className?: string
}

/**
 * A small question of the platform, in the corner of the screen: five faces from not at all to love it, then, once one is picked, a field for a word (optional) and its Send, then a thanks that goes by itself. Not a window: the page stays
 * free under it and nothing moves for it (`fixed`, the bottom right, above the page and the social panel, under the cookie banner), and the cross closes it. The surface of a toast (`glass`, `nest-4xl/4`), whose boxes read
 * `rounded-nested`. The words and what happens come from the caller, which decides when it is asked (`PlatformSurvey` of the web app).
 */
function SatisfactionSurvey({ texts, step, mark, onMark, onSend, onClose, maxLength = 500, lang, className }: SatisfactionSurveyProps) {
  const [comment, setComment] = React.useState("")
  const title = React.useId()
  const field = React.useRef<HTMLTextAreaElement>(null)
  React.useEffect(() => {
    if (step === "comment") field.current?.focus({ preventScroll: true })
  }, [step])

  return (
    <section
      data-slot="satisfaction-survey"
      lang={lang}
      aria-labelledby={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose()
      }}
      className={cn(
        "platform ph-no-capture pointer-events-auto relative w-[min(20rem,calc(100vw-2rem))] animate-in border glass nest-4xl/4 text-foreground shadow-float duration-slow ease-standard fade-in-0 slide-in-from-bottom-4",
        className
      )}
    >
      {step === "thanks" ? (
        <p id={title} role="status" className="py-2 text-center text-sm">
          {texts.thanks}
        </p>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <h2 id={title} className="min-w-0 flex-1 pt-1.5 font-heading text-sm text-balance">
              {texts.question}
            </h2>
            <Button variant="ghost" size="icon-sm" className="-mt-0.5 -mr-0.5 shrink-0 rounded-nested" onClick={onClose} title={texts.close}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              <span className="sr-only">{texts.close}</span>
            </Button>
          </div>
          <div role="radiogroup" aria-labelledby={title} className="mt-3 grid grid-cols-5 gap-1.5">
            {MARKS.map((value, index) => {
              const on = mark === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={texts.faces[index]}
                  title={texts.faces[index]}
                  onClick={() => onMark(value)}
                  className={cn(
                    "grid h-11 cursor-pointer place-items-center rounded-nested bg-muted/50 ring-inset transition-[background-color,opacity] duration-fast outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:ring-1",
                    MOODS[index],
                    mark !== null && !on && "opacity-50 hover:opacity-100"
                  )}
                >
                  <HugeiconsIcon icon={FACES[index]!} strokeWidth={1.75} className="size-6" />
                </button>
              )
            })}
          </div>
          {step === "comment" && (
            <form
              className="mt-3 flex animate-in flex-col gap-2 duration-slow ease-standard fade-in-0"
              onSubmit={(event) => {
                event.preventDefault()
                onSend(comment)
              }}
            >
              <textarea
                ref={field}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={maxLength}
                rows={3}
                aria-label={texts.comment}
                placeholder={texts.comment}
                onKeyDown={(event) => {
                  // Enter sends, as in the chat; Shift+Enter goes to the line
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    onSend(comment)
                  }
                }}
                className="w-full resize-none rounded-nested border border-transparent bg-input/50 px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
              />
              <Button type="submit" className="self-end rounded-nested">
                {texts.send}
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  )
}

export { SatisfactionSurvey }
export type { SatisfactionSurveyProps }
