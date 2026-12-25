import type { ReactNode } from "react"
import Link from "next/link"
import { Logo } from "@pbgo/ui/platform/logo"
import { AuthBackdrop } from "@/components/auth-backdrop"
import { AuthFooter } from "@/components/auth-footer"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { SITE_NAME } from "@/site"

/**
 * The page of the sign-in and the sign-up, the way a game launcher has it: no navbar (`currentOf` of the header draws none on these two addresses), the logo alone at the top left, leading home, the card in the middle of the page on the
 * page's black with the brand's lettering behind it (`AuthBackdrop`), and the quiet foot of the page (`AuthFooter`). The page is as tall as the window (the cookie banner floats over it), and grows when the card is taller than that.
 * Both pages put their card in it, so the two stay the same page.
 */
export function AuthShell({ children, locale = "en" }: { children: ReactNode; locale?: SiteLocale }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden lg:before:flex-1 lg:before:basis-0">
      <AuthBackdrop />
      {/* On a computer the logo is beside the card and takes no height, and the card is in the middle of the window, not of what the foot leaves: the empty room over it (`before`) is as tall as the foot's, and goes first when the card is tall */}
      <header className="px-gutter pt-gutter lg:absolute lg:top-0 lg:left-0">
        <Link href={hrefIn("/", locale)} aria-label={SITE_NAME} className="inline-flex rounded-lg text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          <Logo className="h-10" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-gutter py-6 lg:flex-none">{children}</main>
      <div className="lg:flex lg:flex-1 lg:basis-0 lg:flex-col lg:justify-end">
        <AuthFooter locale={locale} />
      </div>
    </div>
  )
}
