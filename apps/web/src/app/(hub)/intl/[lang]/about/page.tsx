import type { Metadata } from "next"
import { AboutView } from "@/components/about-view"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { localeOfParams } from "@/lib/i18n/params"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The About page in another language (`/fr/about`…, `ABOUT_TEXTS`): the English one is `(hub)/about/page.tsx`

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/about">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return localizedMetadata("/about", locale, { title: ABOUT_TEXTS[locale].title, description: ABOUT_TEXTS[locale].lead })
}

export default async function AboutPage({ params }: PageProps<"/intl/[lang]/about">) {
  return <AboutView locale={await localeOfParams(params)} />
}
