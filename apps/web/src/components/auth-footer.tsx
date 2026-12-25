import Link from "next/link"
import { cn } from "@pbgo/ui/utils"
import { LEGAL_PAGES } from "@/lib/legal-pages"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { FOOTER_LINK } from "@/components/site-footer"
import { AUTHOR, COPYRIGHT_YEAR, SITE_NAME } from "@/site"

/**
 * The foot of the sign-in and the sign-up, quiet and at the left edge, in the way of a game launcher's: one line of small links, the legal pages (`LEGAL_PAGES`: Privacy, which holds the cookies and reopens the choice of the cookie
 * banner, and Terms), and under it, in the finest print of the platform (`fine-print`), the copyright, who built the site and what the site is not. It has no brand lettering of its own: `AuthBackdrop` is behind the page.
 * `low` brings it closer to the foot of a wide window, for a card that stands over it (the night of the holidays).
 */
export function AuthFooter({ locale = "en", low = false }: { locale?: SiteLocale; low?: boolean }) {
  const t = CHROME_TEXTS[locale]
  return (
    <footer className={cn("flex flex-col gap-2 px-gutter pb-gutter", low && "lg:landscape:pb-6")}>
      <nav aria-label={t.legal.label} className="-mx-2 flex flex-wrap gap-x-1 gap-y-1 text-sm">
        {LEGAL_PAGES.map((page) => (
          <Link key={page.href} href={hrefIn(page.href, locale)} className={FOOTER_LINK}>
            {t.legal[page.id]}
          </Link>
        ))}
      </nav>
      <p className="fine-print text-balance">
        © {COPYRIGHT_YEAR} {SITE_NAME} <span aria-hidden="true">·</span> {t.builtBy}{" "}
        <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
          {AUTHOR.name}
        </a>
        . {t.finePrint}
      </p>
    </footer>
  )
}
