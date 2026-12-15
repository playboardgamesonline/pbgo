import type { ReactNode } from "react"
import Link from "next/link"
import { Button } from "@pbgo/ui/platform/button"
import { LanguageLinks } from "@/components/language-links"
import { ListPageHeader } from "@/components/list-page-header"
import { PublisherCall } from "@/components/publisher-call"
import { SiteFooter } from "@/components/site-footer"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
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
  return <p className="text-lg text-pretty text-muted-foreground">{content}</p>
}

/**
 * The About page, in one of the hub's languages (`/about`, `/fr/about`…, `ABOUT_TEXTS`): under the title, what the site is in one line; then a few short paragraphs in the first person, with no heading (a site
 * to play with one's friends, what it takes from Board Game Arena and Tabletop Simulator, how a game starts, and the one person behind an unofficial side project), the way to the changelog, the invitation to the
 * publishers (`PublisherCall`) and the page in the other languages. The page's language is said on its root (`lang`) and its direction on `<main>`: the footer keeps its own layout (its letters are a picture).
 */
export function AboutView({ locale }: { locale: SiteLocale }) {
  const t = ABOUT_TEXTS[locale]
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={t.title} description={t.lead} />
        <div className="mx-auto flex w-full max-w-reading flex-col gap-6 px-gutter pt-4 pb-section">
          {t.paragraphs.map((text) => (
            <Paragraph key={text} text={text} />
          ))}
          <div className="pt-2">
            <Button asChild variant="outline">
              <Link href={localizedPath("/changelog", locale)}>{t.changelog}</Link>
            </Button>
          </div>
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
