import { createElement, type ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import type { ChangelogEntry } from "@pbgo/catalog/changelog"
import { entryDay, entryText } from "@/lib/i18n/changelog"
import { SITE_LOCALES } from "@/lib/i18n/locales"
import { AboutView } from "./about-view"
import { ChangelogView } from "./changelog-view"

// About's timeline is the head of the changelog, word for word: the same days and the same paragraphs, in the page's language, both read from the platform's Sanity project
// through the one `getChangelog`, so an entry published in the Studio reaches both pages at once. The entries here are made up: four, so that About must leave the oldest out,
// one of them written in English alone, which every language then reads.
const ENTRIES: ChangelogEntry[] = [
  { id: "2026-12-20", date: "2026-12-20", hello: { en: "Good evening!", fr: "Bonsoir !" }, text: { en: "Two new games & a \"quieter\" table.", fr: "Deux nouveaux jeux et une table « plus calme »." }, bye: { en: "See you soon!", fr: "À très vite !" } },
  { id: "2026-12-19", date: "2026-12-19", hello: { en: "Hello again!" }, text: { en: "Smoother cards." }, bye: { en: "Have fun." } },
  { id: "2026-12-18", date: "2026-12-18", hello: { en: "Hi!", ja: "こんにちは！" }, text: { en: "Sounds at the end of a round.", ja: "ラウンドの終わりに音が鳴ります。" }, bye: { en: "Bye!", ja: "またね！" } },
  { id: "2026-12-17", date: "2026-12-17", hello: { en: "Hey!" }, text: { en: "We're open." }, bye: { en: "See you at the table." } },
]

vi.mock("@pbgo/catalog/server", () => ({ getChangelog: async () => ENTRIES, getArticles: async () => [] }))
// The footer reads the router (its language links), which a test has not: it is not what is compared here.
vi.mock("@/components/site-footer", () => ({ SiteFooter: () => null }))

/** A page as the server writes it: its view awaited (it reads the changelog), then rendered. */
const html = async (view: Promise<ReactElement>) => renderToStaticMarkup(await view)
/** The days a page writes in its `<time>` elements, in its order. */
const daysOf = (markup: string) => [...markup.matchAll(/<time dateTime="([^"]+)"[^>]*>([^<]*)<\/time>/g)].map((m) => ({ date: m[1], day: m[2] }))
/** A text as React writes it in the markup (quotes and ampersands escaped). */
const escape = (text: string) => renderToStaticMarkup(createElement("span", null, text)).slice(6, -7)

describe("About's latest entries", () => {
  for (const locale of SITE_LOCALES) {
    it(`are the three newest of /changelog, word for word (${locale})`, async () => {
      const about = await html(AboutView({ locale }))
      const changelog = await html(ChangelogView({ locale }))
      const latest = ENTRIES.slice(0, 3)
      // The same three days, in the order of the head of the changelog
      expect(daysOf(about)).toEqual(latest.map((e) => ({ date: e.date, day: escape(entryDay(e.date, locale)) })))
      for (const entry of latest) {
        // The whole paragraph, greeting and sign-off included, on both pages
        const text = escape(entryText(entry, locale))
        expect(changelog).toContain(text)
        expect(about).toContain(text)
      }
      // Nothing older than the three
      expect(about).not.toContain(escape(entryText(ENTRIES[3]!, locale)))
    })
  }

  it("are each in the page's language, else in English", () => {
    expect(entryText(ENTRIES[0]!, "fr")).toBe("Bonsoir ! Deux nouveaux jeux et une table « plus calme ». À très vite !")
    expect(entryText(ENTRIES[2]!, "ja")).toBe("こんにちは！ラウンドの終わりに音が鳴ります。またね！")
    expect(entryText(ENTRIES[1]!, "de")).toBe("Hello again! Smoother cards. Have fun.")
  })
})
