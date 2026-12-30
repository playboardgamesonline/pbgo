import { ExternalLinkIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { HoverLink as Link } from "@/components/hover-link"
import { Wordmark } from "@pbgo/ui/platform/wordmark"
import { cn } from "@pbgo/ui/utils"
import { FooterCall } from "@/components/install-app"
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
 * out, from edge to edge of the window) with, at their middle, the call to install the app (`FooterCall`: a sentence and a big button named for the visitor's system) and, alone under them and centred, what the site is not: the finest print of the page (`fine-print`), a little
 * apart from the letters (`mt-3`), with the language of the site at the right of that last row (`LanguageLinks`, an outlined button whose edge lines up with the right of the legal links' text). Each text has 4px of padding of its own (`p-1`) and the row 20px (`p-5`), so the texts are 24px from the edges of the window, like the
 * navbar's, and no more. On a phone (under `sm`) the copyright and the legal links are two lines, each centred, close to each other and with no padding above them.
 * `locale` is the page's language (`/fr/about`…): the footer's words follow it, and its legal links lead to the page in that language where it is written (`hrefIn`), else to the English one.
 * The legal links are plain words that a fully rounded light fill marks under the pointer (`FOOTER_LINK`), and who built the site is the one underlined link,
 * which opens in a new tab and shows a small arrow under the pointer (`AUTHOR_LINK`).
 * In the web app (`display-mode: standalone`, the `standalone:` variant of `globals.css`) there is no footer: an app has none, and its offer to install the app has no reason to be there.
 */
/** A legal link of the footer: no outline, a fully rounded light fill under the pointer and on the keyboard's focus. */
export const FOOTER_LINK = "rounded-full px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none"
/** Who built the site: an underlined link to another site, with an arrow that shows under the pointer. */
const AUTHOR_LINK = "group inline-flex items-center gap-0.5 text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"

export function SiteFooter({ className, locale = "en" }: { className?: string; locale?: SiteLocale }) {
  const t = CHROME_TEXTS[locale]
  return (
    <footer data-slot="site-footer" className={cn("w-full pb-5 standalone:hidden", className)}>
      <div className="flex flex-col items-center gap-x-8 gap-y-0 px-5 pb-5 pt-0 text-center text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:justify-between sm:gap-y-3 sm:pt-5 sm:text-left">
        <p className="sm:py-1">
          © {COPYRIGHT_YEAR} {SITE_NAME} <span aria-hidden="true">·</span> {t.builtBy}{" "}
          <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className={AUTHOR_LINK}>
            {AUTHOR.name}
            <HugeiconsIcon icon={ExternalLinkIcon} strokeWidth={2} aria-hidden="true" className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
          </a>
        </p>
        <nav aria-label={t.legal.label} className="flex flex-wrap items-center justify-center sm:-mr-2">
          {LEGAL_PAGES.map((page) => (
            <Link key={page.href} href={hrefIn(page.href, locale)} className={FOOTER_LINK}>
              {t.legal[page.id]}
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
