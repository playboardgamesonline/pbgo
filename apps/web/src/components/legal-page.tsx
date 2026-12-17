import type { ReactNode } from "react"
import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import type { LegalSectionText } from "@/components/legal-text"
import { LegalToc } from "@/components/legal-toc"
import { LEGAL_WORDS, legalDate } from "@/lib/i18n/legal"
import { localizedPath } from "@/lib/i18n/locales"
import { LEGAL_TEXTS } from "@/lib/legal"
import { LEGAL_LOCALES, type LegalDocId, type LegalLocale } from "@/lib/legal-pages"

/**
 * The frame of a legal page (Privacy at `/privacy`, its cookies a section of it, Terms at `/terms`, and the notice at `/legal`), in the way of the legal pages of Notion and Arc: the hub's navbar
 * over it (no tab marked) and its footer under it, which links the two pages, and between them, from `lg`, the sections of the page in a side menu stuck under the bar, the one being read marked as
 * the page scrolls (`LegalToc`), then the page: its title, the day its text last changed, what it is for, and its sections, numbered, each with an anchor, its title a question (as Dia's) and, beside it
 * from `xl` (above it below), what it means in one plain sentence (`tldr`, as PostHog's). The text is at a reading measure; the pieces it is written with are `legal-text.tsx`, and the texts `lib/legal/`.
 */
export function LegalFrame({
  locale,
  title,
  updated,
  draft = false,
  intro,
  sections,
}: {
  locale: LegalLocale
  title: string
  updated?: string
  draft?: boolean
  intro?: ReactNode
  sections: readonly LegalSectionText[]
}) {
  const words = LEGAL_WORDS[locale]
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1 pt-navbar">
        <div className="mx-auto grid w-full max-w-page gap-x-16 px-gutter pt-12 pb-section lg:grid-cols-[15rem_minmax(0,1fr)] lg:pt-section">
          <aside className="hidden lg:block">
            {sections.length > 1 && (
              <div className="sticky top-[calc(var(--spacing-navbar)+var(--spacing-section))] pb-8 text-sm">
                <LegalToc label={words.onThisPage} sections={sections.map(({ id, title }) => ({ id, title }))} />
              </div>
            )}
          </aside>

          <article className="flex max-w-5xl min-w-0 flex-col gap-12">
            <header className="flex max-w-2xl flex-col gap-5">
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

            <div className="flex flex-col gap-12">
              {sections.map((section, index) => (
                <section key={section.id} id={section.id} className="grid scroll-mt-navbar gap-4 xl:grid-cols-[minmax(0,42rem)_15rem] xl:gap-x-12">
                  <h2 className="font-heading text-xl xl:col-span-2">
                    {sections.length > 1 && <span className="mr-2 text-muted-foreground tabular-nums">{index + 1}.</span>}
                    {section.title}
                  </h2>
                  {section.tldr && (
                    <aside className="flex flex-col gap-1 border-l pl-4 text-sm xl:col-start-2 xl:row-start-2 xl:self-start">
                      <p className="font-medium text-foreground">{words.inShort}</p>
                      <p className="text-muted-foreground">{section.tldr}</p>
                    </aside>
                  )}
                  <div className="flex flex-col gap-4 leading-relaxed text-muted-foreground xl:col-start-1 xl:row-start-2">{section.body}</div>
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

/** One of the two legal pages in a language, its text from `lib/legal/`. */
export function LegalView({ doc, locale }: { doc: LegalDocId; locale: LegalLocale }) {
  const text = LEGAL_TEXTS[doc][locale]
  return (
    <LegalFrame
      locale={locale}
      title={text.title}
      updated={text.updated}
      draft={text.draft}
      intro={text.intro}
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
  const path = `/${doc}`
  const languages: Record<string, string> = Object.fromEntries(LEGAL_LOCALES.map((other) => [other, localizedPath(path, other)]))
  languages["x-default"] = path
  return {
    title: text.title,
    description: text.description,
    alternates: { canonical: localizedPath(path, locale), languages },
    ...(text.draft ? { robots: { index: false } } : {}),
  }
}
