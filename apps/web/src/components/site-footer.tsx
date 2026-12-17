import Link from "next/link"
import { Wordmark } from "@pbgo/ui/platform/wordmark"
import { cn } from "@pbgo/ui/utils"
import { LanguageLinks } from "@/components/language-links"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { LEGAL_PAGES } from "@/lib/legal-pages"
import { AUTHOR, COPYRIGHT_YEAR, SITE_NAME } from "@/site"

/**
 * The footer of the hub's own pages (the home, the list of games, a game's page and the pages of the other tabs), as wide as the site, with no
 * margin of its own and no maximum width (a page that wants room above it gives it a `className`, as a game's page does under its last line). From the top: one row with the copyright and who built the site on the left and the legal pages on the right (the
 * pages of `LEGAL_PAGES`: Privacy (`/privacy`, its cookies a section of it) and Terms (`/terms`); the choice of the cookie
 * banner is reopened from the Cookie Policy and from a game's settings menu, the footer has no link of its own for it), then the name of the brand as big letters (`Wordmark`, in the faces of the logo, fading
 * out, from edge to edge of the window) and, alone under them and centred, what the site is not: the finest print of the page (`fine-print`), a little
 * apart from the letters (`mt-3`). Each text has 4px of padding of its own (`p-1`) and the row 20px (`p-5`), so the texts are 24px from the edges of the window, like the
 * navbar's, and no more.
 * Above all of it, the languages of the site (`LanguageLinks`), on every page that has the footer.
 * `locale` is the page's language (`/fr/about`…): the footer's words follow it, and its legal links lead to the page in that language where it is written (`hrefIn`), else to the English one.
 * A link of the footer is a word with no underline that takes a light fill under the pointer (`FOOTER_LINK`), as the menu of a legal page does.
 */
/** A link of the footer: no underline, a light fill under the pointer and on the keyboard's focus. */
export const FOOTER_LINK = "rounded-lg px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none"

export function SiteFooter({ className, locale = "en" }: { className?: string; locale?: SiteLocale }) {
  const t = CHROME_TEXTS[locale]
  return (
    <footer className={cn("w-full pb-5", className)}>
      <LanguageLinks />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 p-5 text-sm text-muted-foreground">
        <p className="py-1">
          © {COPYRIGHT_YEAR} {SITE_NAME} <span aria-hidden="true">·</span> {t.builtBy}{" "}
          <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
            {AUTHOR.name}
          </a>
        </p>
        <nav aria-label={t.legal.label} className="flex flex-wrap items-center gap-x-1">
          {LEGAL_PAGES.map((page) => (
            <Link key={page.href} href={hrefIn(page.href, locale)} className={FOOTER_LINK}>
              {t.legal[page.id]}
            </Link>
          ))}
        </nav>
      </div>
      <Wordmark />
      <p className="mx-5 mt-3 p-1 text-center fine-print">
        {t.finePrint}
      </p>
    </footer>
  )
}
