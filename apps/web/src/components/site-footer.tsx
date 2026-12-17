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
 * out, from edge to edge of the window) with, at their middle, the call to install the app (`FooterCall`: a sentence and a big button named for the visitor's system) and, alone under them and centred, what the site is not: the finest print of the page (`fine-print`), a little
 * apart from the letters (`mt-3`), with the language of the site at the right of that last row (`LanguageLinks`, an outlined button whose edge lines up with the right of the legal links' text). Each text has 4px of padding of its own (`p-1`) and the row 20px (`p-5`), so the texts are 24px from the edges of the window, like the
 * navbar's, and no more.
 * `locale` is the page's language (`/fr/about`…): the footer's words follow it, its links still lead to the English legal pages, which have no other language yet.
 */
export function SiteFooter({ className, locale = "en" }: { className?: string; locale?: SiteLocale }) {
  const t = CHROME_TEXTS[locale]
  const legalTitle = { "/legal/privacy": t.legal.privacy, "/legal/cookies": t.legal.cookies, "/legal/terms": t.legal.terms } as const
  const link = "p-1 underline-offset-4 hover:text-foreground hover:underline"
  return (
    <footer className={cn("w-full pb-5", className)}>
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
        {/* The call of the footer, over the letters, a little above their middle (where their ink is, since they fade out toward their foot): install the app */}
        <div className="absolute inset-0 flex items-center justify-center px-5 pb-[2%] sm:pb-[6%]">
          <FooterCall locale={locale} />
        </div>
      </div>
      {/* The last row: what the site is not, centred, and the language at the right, its edge on the right edge of the legal links' text */}
      <div className="mt-3 flex flex-col items-center gap-3 px-6 sm:grid sm:grid-cols-[1fr_auto_1fr]">
        <p className="p-1 text-center fine-print sm:col-start-2">
          {t.finePrint}
        </p>
        <LanguageLinks className="self-end sm:justify-self-end" />
      </div>
    </footer>
  )
}
