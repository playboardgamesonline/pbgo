import type { Metadata } from "next"
import { AboutView } from "@/components/about-view"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The About page in this language (`ABOUT_TEXTS.zh`): the English one is `(hub)/about/page.tsx`
export const metadata: Metadata = localizedMetadata("/about", "zh", { title: ABOUT_TEXTS.zh.title, description: ABOUT_TEXTS.zh.lead })

export default function AboutPage() {
  return <AboutView locale="zh" />
}
