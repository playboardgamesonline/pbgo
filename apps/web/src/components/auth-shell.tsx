import type { ReactNode } from "react"
import { AuthBackdrop } from "@/components/auth-backdrop"
import { AuthFooter } from "@/components/auth-footer"
import type { SiteLocale } from "@/lib/i18n/locales"

/**
 * The page of the sign-in and the sign-up, the way a game launcher has it: no navbar (`currentOf` of the header draws none on these two addresses), the card, which has the logo (`AuthCard`), a little above the middle of the page on the
 * page's black with the covers of the games drifting behind it (`AuthBackdrop`), and the quiet foot of the page (`AuthFooter`). The page is as tall as the window (the cookie banner floats over it), and grows when the card is taller than that.
 * Both pages put their card in it, so the two stay the same page.
 */
export function AuthShell({ children, locale = "en" }: { children: ReactNode; locale?: SiteLocale }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <AuthBackdrop />
      <main className="flex flex-1 items-center justify-center px-gutter py-6 lg:pb-0">{children}</main>
      <AuthFooter locale={locale} />
    </div>
  )
}
