"use client"

import * as React from "react"
import { CookieBanner } from "@pbgo/ui/platform/cookie-banner"
import { ACCEPT_ALL, REJECT_OPTIONAL, type Answer } from "./consent"
import type { Locale } from "./events"
import { reserveSpace } from "./reserve"
import { BANNER_TEXTS } from "./texts"

/**
 * The language of the banner: English, whoever the visitor is. The site, the hub and its legal pages, is in English only for now (the
 * owner, 2026-11-01), so the banner no longer follows the visitor's language (`pbgo-locale`, then the browser's). The drafts of the other
 * languages stay in `texts.ts`, and so do `pickLocale` and its tests (`locale.ts`), for the language pass (PLT-32): the day they come, this is
 * the line that reads the visitor's language again.
 */
const BANNER_LANGUAGE: Locale = "en"

type ConsentBannerProps = {
  /** The visitor already answered and asked to see the banner again: it then has a way out that keeps the answer. */
  reopened: boolean
  /** What they answered, for the switches of the choices to open on it (none yet: all off). */
  current?: Answer
  onChoose(answer: Answer): void
  onClose(): void
}

/**
 * The banner, in English. Mounted only in the browser, after the stored answer was read, so nothing here has to match what the server
 * rendered.
 *
 * The banner floats over the bottom of the screen, above everything, on every page: it takes no room from the page, which keeps its whole height (the owner's
 * call, 2026-12-05: a page that shrank for it moved under the visitor). Its height is still published (`reserveSpace`, `pad: false`) for the few `fixed` things
 * anchored to the bottom (the toasts, the social dock, a game's buttons), which keep their distance from the card, and for the member's home, whose Play button is at the foot of the
 * screen and which keeps the banner's room (`apps/web/src/app/(hub)/home/page.tsx`). Done before the first paint.
 *
 * `ph-no-capture`: the answer is reported by the `cookie_consent` event, once it holds. Autocapture of the click itself would add
 * a second event, and for a refusal after an acceptance it would go out under the identity that is being given up.
 */
export function ConsentBanner({ reopened, current = REJECT_OPTIONAL, onChoose, onClose }: ConsentBannerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => (root.current ? reserveSpace(root.current, document.body, { pad: false }) : undefined), [])
  return (
    <CookieBanner
      ref={root}
      texts={BANNER_TEXTS[BANNER_LANGUAGE]}
      lang={BANNER_LANGUAGE}
      moreHref="/legal/cookies"
      preferences={current}
      onAccept={() => onChoose(ACCEPT_ALL)}
      onRefuse={() => onChoose(REJECT_OPTIONAL)}
      // The two switches of the choices: analytics, which the recordings hang on, and marketing, which no tool follows yet
      onSave={onChoose}
      onClose={reopened ? onClose : undefined}
      className="ph-no-capture"
    />
  )
}
