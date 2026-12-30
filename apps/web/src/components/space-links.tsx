"use client"

import { useState } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { Download04Icon, InformationCircleIcon, SparklesIcon } from "@hugeicons/core-free-icons"
import { InstallAppDialog, useInstallApp } from "@/components/install-app"
import { SPACE_ROW, SpaceRowContent, SpaceRows } from "@/components/space-rows"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import { hrefIn } from "@/lib/i18n/locales"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** What the account menu has beside the member's own pages, at the foot of their space on a phone, which has no such menu: what's new, About (the app has no footer) and the offer to install the web app, where the browser can (`useInstallApp`). */
export function SpaceLinks() {
  const locale = useSiteLocale()
  const { way: installable, install } = useInstallApp()
  const [help, setHelp] = useState(false)
  const { tabs } = CHROME_TEXTS[locale]
  return (
    <nav>
      <SpaceRows>
        <Link href={hrefIn("/news", locale)} className={SPACE_ROW}>
          <SpaceRowContent icon={SparklesIcon} label={tabs.whatsNew} />
        </Link>
        <Link href={hrefIn("/about", locale)} className={SPACE_ROW}>
          <SpaceRowContent icon={InformationCircleIcon} label={tabs.about} />
        </Link>
        {installable && (
          <button type="button" className={SPACE_ROW} onClick={async () => (await install()) || setHelp(true)}>
            <SpaceRowContent icon={Download04Icon} label={INSTALL_TEXTS[locale].action} />
          </button>
        )}
      </SpaceRows>
      <InstallAppDialog way={installable} open={help} onOpenChange={setHelp} locale={locale} />
    </nav>
  )
}
