"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight01Icon, Download04Icon, InformationCircleIcon, SparklesIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { InstallAppDialog, useInstallApp } from "@/components/install-app"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import { hrefIn } from "@/lib/i18n/locales"
import { useSiteLocale } from "@/lib/i18n/site-locale"

const ROW = "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-muted/50"

function RowContent({ icon, label }: { icon: IconSvgElement; label: string }) {
  return (
    <>
      <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </>
  )
}

/** What the account menu has beside the member's own pages, at the foot of their space on a phone, which has no such menu: what's new, About (the app has no footer) and the offer to install the web app, where the browser can (`useInstallApp`). */
export function SpaceLinks() {
  const locale = useSiteLocale()
  const { way: installable, install } = useInstallApp()
  const [help, setHelp] = useState(false)
  const { tabs } = CHROME_TEXTS[locale]
  return (
    <nav className="-mx-3 flex flex-col">
      <Link href={hrefIn("/changelog", locale)} className={ROW}>
        <RowContent icon={SparklesIcon} label={tabs.whatsNew} />
      </Link>
      <Link href={hrefIn("/about", locale)} className={ROW}>
        <RowContent icon={InformationCircleIcon} label={tabs.about} />
      </Link>
      {installable && (
        <button type="button" className={ROW} onClick={async () => (await install()) || setHelp(true)}>
          <RowContent icon={Download04Icon} label={INSTALL_TEXTS[locale].action} />
        </button>
      )}
      <InstallAppDialog way={installable} open={help} onOpenChange={setHelp} locale={locale} />
    </nav>
  )
}
