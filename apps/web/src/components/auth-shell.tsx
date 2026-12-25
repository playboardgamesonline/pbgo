import type { ReactNode } from "react"
import Link from "next/link"
import { cn } from "@pbgo/ui/utils"
import { Logo } from "@pbgo/ui/platform/logo"
import { AuthBackdrop, ChristmasNight } from "@/components/auth-backdrop"
import { AuthFooter } from "@/components/auth-footer"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { isChristmasSeason } from "@/lib/season"
import { SITE_NAME } from "@/site"

/**
 * The page of the sign-in and the sign-up, the way a game launcher has it: no navbar (`currentOf` of the header draws none on these two addresses), the logo alone at the top left, leading home, the card in the middle of the page on the
 * page's black with the brand's lettering behind it (`AuthBackdrop`), and the quiet foot of the page (`AuthFooter`). The page is as tall as the window (the cookie banner floats over it), and grows when the card is taller than that.
 * During the holidays (`isChristmasSeason`) the lettering gives its place to the season's night (`ChristmasNight`). The pages are drawn per request, so it comes and goes by itself.
 * Both pages put their card in it, so the two stay the same page.
 */
export function AuthShell({ children, locale = "en" }: { children: ReactNode; locale?: SiteLocale }) {
  const festive = isChristmasSeason(new Date())
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden">
      {!festive && <AuthBackdrop />}
      <div className="relative flex flex-1 flex-col">
        {/* The night stops over the foot of the page where that is under the card: its small text is not read on snow */}
        {festive && <ChristmasNight />}
        {/* On a computer the logo is beside the card and, from `xl`, so is the foot, in a narrow column: they take no height, and the card has the height of the window */}
        <header className="px-gutter pt-gutter lg:absolute lg:start-0 lg:top-0">
          <Link href={hrefIn("/", locale)} aria-label={SITE_NAME} className="inline-flex rounded-lg text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
            <Logo className="h-10" />
          </Link>
        </header>
        {/* The card is a little above the middle: of the height it leaves, three parts are over it and five under it. Upright, the fir is under the card, which leaves it some room */}
        <main className={cn("flex flex-1 flex-col items-center px-gutter py-6 before:flex-3 after:flex-5", festive && "max-xl:portrait:pb-48")}>{children}</main>
      </div>
      <div className={cn("xl:absolute xl:start-0 xl:bottom-0 xl:max-w-sm", festive && "max-xl:pt-4")}>
        <AuthFooter locale={locale} />
      </div>
    </div>
  )
}
