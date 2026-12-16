import type { Metadata } from "next"
import { HomeView } from "@/components/home-view"
import { homeMetadata } from "@/lib/i18n/metadata"
import { localeOfParams } from "@/lib/i18n/params"

// The front page in another language (`/fr`, `/ja`…): the same page as `/` (`HomeView`), its words in the language of its address. A member who is signed in is not sent to their own home from here:
// that page is English alone for now.

export async function generateMetadata({ params }: PageProps<"/intl/[lang]">): Promise<Metadata> {
  return homeMetadata(await localeOfParams(params))
}

export default async function LocalizedHome({ params }: PageProps<"/intl/[lang]">) {
  return <HomeView locale={await localeOfParams(params)} />
}
