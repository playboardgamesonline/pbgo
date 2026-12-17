import Link from "next/link"
import { Wordmark } from "@pbgo/ui/platform/wordmark"
import { cn } from "@pbgo/ui/utils"
import { FooterCall } from "@/components/install-app"
import { LanguageLinks } from "@/components/language-links"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import type { SiteLocale } from "@/lib/i18n/locales"
import { LEGAL_PAGES } from "@/lib/legal-pages"
import { AUTHOR, COPYRIGHT_YEAR, SITE_NAME } from "@/site"

/**
 * The footer of the hub's own pages (the home, the list of games, a game's page and the pages of the other tabs), as wide as the site, with no
 * margin of its own and no maximum width (a page that wants room above it gives it a `className`, as a game's page does under its last line). From the top: one row with the copyright and who built the site on the left and the legal pages on the right (the
 * pages of `LEGAL_PAGES`: Privacy Policy, Cookie Policy and Terms of Use, each a page of its own under `/legal`; the choice of the cookie
 * banner is reopened from the Cookie Policy and from a game's settings menu, the footer has no link of its own for it), then the name of the brand as big letters (`Wordmark`, in the faces of the logo, fading
 * out, from edge to edge of the window) with, at their middle, the call to install the app or to make an account (`FooterCall`) and, alone under them and centred, what the site is not: the finest print of the page (`fine-print`), a little
 * apart from the letters (`mt-3`). Each text has 4px of padding of its own (`p-1`) and the row 20px (`p-5`), so the texts are 24px from the edges of the window, like the
 * navbar's, and no more.
 * Above all of it, the languages of the site (`LanguageLinks`), on every page that has the footer.
 * `locale` is the page's language (`/fr/about`…): the footer's words follow it, its links still lead to the English legal pages, which have no other language yet.
 */
export function SiteFooter({ className, locale = "en" }: { className?: string; locale?: SiteLocale }) {
  const t = CHROME_TEXTS[locale]
  const legalTitle = { "/legal/privacy": t.legal.privacy, "/legal/cookies": t.legal.cookies, "/legal/terms": t.legal.terms } as const
  const link = "p-1 underline-offset-4 hover:text-foreground hover:underline"
  return (
    <footer className={cn("w-full pb-5", className)}>
      <LanguageLinks />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 p-5 text-sm text-muted-foreground">
        <p className="p-1">
          © {COPYRIGHT_YEAR} {SITE_NAME} <span aria-hidden="true">·</span> {t.builtBy}{" "}
          <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
            {AUTHOR.name}
          </a>
        </p>
        <nav aria-label={t.legal.label} className="flex flex-wrap items-center gap-x-3">
          {LEGAL_PAGES.map((page) => (
            <Link key={page.href} href={page.href} className={link}>
              {legalTitle[page.href]}
            </Link>
          ))}
        </nav>
      </div>
      <div className="relative">
        <Wordmark />
        {/* The call of the footer, at the middle of the letters: install the app, or make an account */}
        <div className="absolute inset-0 flex items-center justify-center">
          <FooterCall locale={locale} />
        </div>
      </div>
      <p className="mx-5 mt-3 p-1 text-center fine-print">
        {t.finePrint}
      </p>
    </footer>
  )
}
