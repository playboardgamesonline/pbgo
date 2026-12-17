import type { ReactNode } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { cn } from "@pbgo/ui/utils"
import { SiteFooter } from "@/components/site-footer"
import type { LegalPoint, LegalSectionText } from "@/components/legal-text"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { LEGAL_WORDS, legalDate } from "@/lib/i18n/legal"
import { localizedPath } from "@/lib/i18n/locales"
import { LEGAL_TEXTS } from "@/lib/legal"
import { LEGAL_LOCALES, LEGAL_PAGES, type LegalDocId, type LegalHref, type LegalLocale } from "@/lib/legal-pages"

/**
 * The frame of a page of the legal section (the privacy policy, the cookie policy, the terms of use, and the notice), in the way of the legal pages of Notion and Arc: the hub's navbar over it
 * (no tab marked) and its footer under it, and between them a side menu stuck under the bar, from `lg`, with the three pages (the current one marked) and the sections of this one, then the page:
 * its title, the day its text last changed, what it is for, the few points that say the essentials (`summary`, as Arc's privacy policy opens on its promises), and its sections, numbered, each with
 * an anchor. On a phone the three pages are a row of links above the title. The text is at a reading measure; the pieces it is written with are `legal-text.tsx`, and the texts `lib/legal/`.
 */
export function LegalFrame({
  locale,
  current,
  title,
  updated,
  draft = false,
  intro,
  summary,
  sections,
}: {
  locale: LegalLocale
  current: LegalHref
  title: string
  updated?: string
  draft?: boolean
  intro?: ReactNode
  summary?: readonly LegalPoint[]
  sections: readonly LegalSectionText[]
}) {
  const words = LEGAL_WORDS[locale]
  const names = CHROME_TEXTS[locale].legal
  const pages = LEGAL_PAGES.map((page) => ({ ...page, title: names[page.id], href: localizedPath(page.href, locale), current: page.href === current }))
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1 pt-navbar">
        <div className="mx-auto grid w-full max-w-page gap-x-16 px-gutter pt-12 pb-section lg:grid-cols-[13rem_minmax(0,1fr)] lg:pt-section">
          <aside className="hidden lg:block">
            <div className="sticky top-navbar flex max-h-[calc(100svh-var(--spacing-navbar))] flex-col gap-8 overflow-y-auto pb-8 text-sm">
              <nav aria-label={words.legal} className="flex flex-col gap-1">
                <p className="pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{words.legal}</p>
                {pages.map((page) => (
                  <Link
                    key={page.id}
                    href={page.href}
                    aria-current={page.current ? "page" : undefined}
                    className={cn("rounded-md py-1 transition-colors", page.current ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                  >
                    {page.title}
                  </Link>
                ))}
              </nav>
              {sections.length > 1 && (
                <nav aria-label={words.onThisPage} className="flex flex-col gap-1">
                  <p className="pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{words.onThisPage}</p>
                  {sections.map((section) => (
                    <a key={section.id} href={`#${section.id}`} className="py-1 text-muted-foreground transition-colors hover:text-foreground">
                      {section.title}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          </aside>

          <article className="flex max-w-2xl min-w-0 flex-col gap-12">
            <nav aria-label={words.legal} className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:hidden">
              {pages.map((page) => (
                <Link key={page.id} href={page.href} aria-current={page.current ? "page" : undefined} className={page.current ? "text-foreground" : "text-muted-foreground hover:text-foreground"}>
                  {page.title}
                </Link>
              ))}
            </nav>

            <header className="flex flex-col gap-5">
              <h1 className="font-heading text-4xl tracking-tight text-balance md:text-5xl">{title}</h1>
              {(updated || draft) && (
                <p className="text-sm text-muted-foreground">
                  {updated && (
                    <>
                      {words.updated} {legalDate(updated, locale)}
                    </>
                  )}
                  {updated && draft && <span aria-hidden="true"> · </span>}
                  {draft && words.draft}
                </p>
              )}
              {intro && <div className="text-lg text-muted-foreground">{intro}</div>}
            </header>

            {summary && summary.length > 0 && (
              <section aria-label={words.inShort} className="grid gap-x-8 gap-y-6 border-y py-8 sm:grid-cols-2">
                {summary.map((point) => (
                  <div key={point.title} className="flex flex-col gap-1.5">
                    <h2 className="font-heading text-base">{point.title}</h2>
                    <p className="text-sm text-muted-foreground">{point.text}</p>
                  </div>
                ))}
              </section>
            )}

            <div className="flex flex-col gap-12">
              {sections.map((section, index) => (
                <section key={section.id} id={section.id} className="flex scroll-mt-navbar flex-col gap-4">
                  <h2 className="font-heading text-xl">
                    {sections.length > 1 && <span className="mr-2 text-muted-foreground tabular-nums">{index + 1}.</span>}
                    {section.title}
                  </h2>
                  <div className="flex flex-col gap-4 leading-relaxed text-muted-foreground">{section.body}</div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}

/** One of the three legal pages in a language, its text from `lib/legal/`. */
export function LegalView({ doc, locale }: { doc: LegalDocId; locale: LegalLocale }) {
  const text = LEGAL_TEXTS[doc][locale]
  return (
    <LegalFrame
      locale={locale}
      current={`/legal/${doc}`}
      title={text.title}
      updated={text.updated}
      draft={text.draft}
      intro={text.intro}
      summary={text.summary}
      sections={text.sections}
    />
  )
}

/**
 * The metadata of a legal page in a language: its title and description, its own address as canonical and the other languages it is written in as `hreflang` alternates. A draft stays out of the
 * search engines until the owner (or a lawyer) has read it (PLT-110).
 */
export function legalMetadata(doc: LegalDocId, locale: LegalLocale): Metadata {
  const text = LEGAL_TEXTS[doc][locale]
  const path = `/legal/${doc}`
  const languages: Record<string, string> = Object.fromEntries(LEGAL_LOCALES.map((other) => [other, localizedPath(path, other)]))
  languages["x-default"] = path
  return {
    title: text.title,
    description: text.description,
    alternates: { canonical: localizedPath(path, locale), languages },
    ...(text.draft ? { robots: { index: false } } : {}),
  }
}
