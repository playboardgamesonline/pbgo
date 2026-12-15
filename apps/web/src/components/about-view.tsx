import type { ReactNode } from "react"
import Link from "next/link"
import { Button } from "@pbgo/ui/platform/button"
import { Card } from "@pbgo/ui/platform/card"
import { Separator } from "@pbgo/ui/platform/separator"
import { LanguageLinks } from "@/components/language-links"
import { ListPageHeader } from "@/components/list-page-header"
import { PublisherCall } from "@/components/publisher-call"
import { SiteFooter } from "@/components/site-footer"
import { ABOUT_TEXTS, type AboutSection } from "@/lib/i18n/about"
import { CHANGELOG, entryDay } from "@/lib/i18n/changelog"
import { directionOf, localizedPath, type SiteLocale } from "@/lib/i18n/locales"
import { AUTHOR } from "@/site"

/** A paragraph of the page, with `{author}` as the link to the author's site, under the name the footer writes. */
function Paragraph({ text }: { text: string }) {
  const parts = text.split("{author}")
  const content: ReactNode[] = parts.flatMap((part, index) =>
    index === 0
      ? [part]
      : [
          <a key={index} href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">
            {AUTHOR.name}
          </a>,
          part,
        ],
  )
  return <p className="text-pretty text-muted-foreground">{content}</p>
}

function Section({ section, children }: { section: AboutSection; children?: ReactNode }) {
  return (
    <section id={section.id} aria-labelledby={`${section.id}-title`} className="flex scroll-mt-navbar flex-col gap-4">
      <h2 id={`${section.id}-title`} className="font-heading text-2xl text-balance">
        {section.heading}
      </h2>
      {section.paragraphs.map((text) => (
        <Paragraph key={text} text={text} />
      ))}
      {children}
    </section>
  )
}

/**
 * The About page, in one of the hub's languages (`/about`, `/fr/about`…, `ABOUT_TEXTS`): under the title, what the site is in one line; then why it exists (playing with friends from a distance, the closeness of a
 * real table), how it works, that it is an unofficial side project with the wish to become official with the publishers (and the invitation to write, `PublisherCall`), who makes it, what the site holds to, the
 * latest entry of the changelog, and the page in the other languages. A column at the reading width, the sections apart and a hairline between them, like the legal pages. The page's language is said on its root
 * (`lang`, `dir`): the document is the hub's, in English.
 */
export function AboutView({ locale }: { locale: SiteLocale }) {
  const t = ABOUT_TEXTS[locale]
  const latest = CHANGELOG[0]
  const changelog = localizedPath("/changelog", locale)
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      {/* The text runs the way its language is written; the footer keeps its own layout (its letters are a picture) */}
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={t.title} description={t.lead} />
        <div className="mx-auto flex w-full max-w-reading flex-col gap-10 px-gutter pt-4 pb-section">
          <Section section={t.idea} />
          <Separator />
          <Section section={t.how} />
          <Separator />
          <Section section={t.unofficial} />
          <Separator />
          <Section section={t.who} />
          <Separator />
          <section id={t.principles.id} aria-labelledby={`${t.principles.id}-title`} className="flex scroll-mt-navbar flex-col gap-4">
            <h2 id={`${t.principles.id}-title`} className="font-heading text-2xl text-balance">
              {t.principles.heading}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {t.principles.items.map((item) => (
                <li key={item.lead} className="flex">
                  <Card size="sm" className="w-full gap-1 px-(--card-spacing)">
                    <span className="text-base text-foreground">{item.lead}</span>
                    <span className="text-muted-foreground">{item.text}</span>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
          {latest && (
            <>
              <Separator />
              <section id="whats-new" aria-labelledby="whats-new-title" className="flex scroll-mt-navbar flex-col gap-4">
                <h2 id="whats-new-title" className="font-heading text-2xl text-balance">
                  {t.whatsNew.heading}
                </h2>
                <Link href={`${changelog}#${latest.id}`} className="group">
                  <Card size="sm" className="gap-2 px-(--card-spacing)">
                    <span className="text-muted-foreground">{entryDay(latest.date, locale)}</span>
                    <span className="text-lg text-foreground group-hover:underline group-hover:underline-offset-4">{latest.texts[locale].title}</span>
                    <span className="line-clamp-2 text-muted-foreground">{latest.texts[locale].intro}</span>
                  </Card>
                </Link>
                <div>
                  <Button asChild variant="outline">
                    <Link href={changelog}>{t.whatsNew.link}</Link>
                  </Button>
                </div>
              </section>
            </>
          )}
        </div>
        <div className="mx-auto flex w-full max-w-page flex-col gap-section px-gutter pb-section">
          <PublisherCall texts={t.publisher} />
          <LanguageLinks path="/about" locale={locale} />
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
