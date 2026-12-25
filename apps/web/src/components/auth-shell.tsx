import type { ReactNode } from "react"
import Link from "next/link"
import { Logo } from "@pbgo/ui/platform/logo"
import { AuthBackdrop } from "@/components/auth-backdrop"
import { AuthFooter } from "@/components/auth-footer"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { SITE_NAME } from "@/site"

/**
 * The page of the sign-in and the sign-up, the way a game launcher has it: no navbar (`currentOf` of the header draws none on these two addresses), the logo alone at the top left, leading home, on a black tile that keeps it clear of the covers, the card a little above the middle of the page on the
 * page's black with the covers of the games drifting behind it (`AuthBackdrop`), and the quiet foot of the page (`AuthFooter`). The page is as tall as the window (the cookie banner floats over it), and grows when the card is taller than that.
 * Both pages put their card in it, so the two stay the same page.
 */
export function AuthShell({ children, locale = "en" }: { children: ReactNode; locale?: SiteLocale }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <AuthBackdrop />
      {/* On a computer the logo is beside the card and takes no height, so that the card and the foot fit the window */}
      <header className="px-gutter pt-gutter lg:absolute lg:top-0 lg:left-0">
        <Link href={hrefIn("/", locale)} aria-label={SITE_NAME} className="inline-flex rounded-tile bg-background p-3 text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          <Logo className="h-10" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-gutter py-6">{children}</main>
      <AuthFooter locale={locale} />
    </div>
  )
}
