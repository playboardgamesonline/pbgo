import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { CHANGELOG, entryDay, entryText } from "@/lib/i18n/changelog"
import { SITE_LOCALES } from "@/lib/i18n/locales"
import { AboutView } from "./about-view"
import { ChangelogView } from "./changelog-view"

// The footer reads the router (its language links), which a test has not: it is not what is compared here.
vi.mock("@/components/site-footer", () => ({ SiteFooter: () => null }))

// About's timeline is the head of the changelog, word for word: the same days and the same paragraphs, in the page's language, read from the one array (`CHANGELOG`), so a new entry reaches both pages at once.

/** The days a page writes in its `<time>` elements, in its order. */
const daysOf = (markup: string) => [...markup.matchAll(/<time dateTime="([^"]+)"[^>]*>([^<]*)<\/time>/g)].map((m) => ({ date: m[1], day: m[2] }))

/** A text as React writes it in the markup (quotes and ampersands escaped). */
const escape = (text: string) => renderToStaticMarkup(createElement("span", null, text)).slice(6, -7)

describe("About's latest entries", () => {
  for (const locale of SITE_LOCALES) {
    it(`are the three newest of /changelog, word for word (${locale})`, () => {
      const about = renderToStaticMarkup(createElement(AboutView, { locale }))
      const changelog = renderToStaticMarkup(createElement(ChangelogView, { locale }))
      const latest = CHANGELOG.slice(0, 3)
      // The same three days, in the same order as the head of the changelog (whose side list repeats each day).
      expect(daysOf(about).map((e) => e.date)).toEqual(latest.map((e) => e.date))
      expect(daysOf(about).map((e) => e.day)).toEqual(latest.map((e) => escape(entryDay(e.date, locale))))
      for (const entry of latest) {
        // The whole paragraph, greeting and sign-off included, on both pages.
        const text = escape(entryText(entry, locale))
        expect(changelog).toContain(text)
        expect(about).toContain(text)
      }
      // Nothing older than the three.
      for (const entry of CHANGELOG.slice(3)) expect(about).not.toContain(escape(entryText(entry, locale)))
    })
  }
})
