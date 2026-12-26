import { notFound } from "next/navigation"
import { SiteLocaleProvider } from "@/lib/i18n/site-locale"
import { directionOf, isSiteLocale, PREFIXED_LOCALES } from "@/lib/i18n/locales"

// The hub's pages in another language (`/fr/games`, `/ja/about`…), served from this folder by the rewrite of `next.config.ts`: one page file for every language, which reads the language from its
// address. English is the pages of the hub themselves, at the address with no prefix. A language that is not one of the hub's answers the 404, and so does a page that has no version here.
// Under it, the page says its language (`lang`) and its direction (`dir`, right to left in Arabic), and the components that run in the browser read it from `SiteLocaleProvider`.

// No `dynamicParams = false` here: it would hold for every page under it too, and a news published after the build would answer the 404 in every language but English.
// A language that is not the hub's is turned away by the layout itself (`notFound()` below).

export function generateStaticParams() {
  return PREFIXED_LOCALES.map((lang) => ({ lang }))
}

export default async function LocalizedLayout({ children, params }: LayoutProps<"/intl/[lang]">) {
  const { lang } = await params
  if (!isSiteLocale(lang) || lang === "en") notFound()
  return (
    <SiteLocaleProvider locale={lang}>
      <div lang={lang} dir={directionOf(lang)} className="contents">
        {children}
      </div>
    </SiteLocaleProvider>
  )
}
