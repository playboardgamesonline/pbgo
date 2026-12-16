import { notFound } from "next/navigation"
import { isSiteLocale, type SiteLocale } from "./locales"

/** The language of a page under `app/(hub)/intl/[lang]`, from its `params`: the layout already answered 404 for any other, this is for the type. */
export async function localeOfParams(params: Promise<{ lang: string }>): Promise<Exclude<SiteLocale, "en">> {
  const { lang } = await params
  if (!isSiteLocale(lang) || lang === "en") notFound()
  return lang
}
