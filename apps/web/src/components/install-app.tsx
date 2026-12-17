"use client"

import { useState, useSyncExternalStore } from "react"
import { AppleIcon, Download04Icon, MicrosoftIcon, SmartPhone01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import type { SiteLocale } from "@/lib/i18n/locales"
import { installPlatform, installWay, type InstallWay } from "@/lib/install-app"

// The offer to install the platform's web app (`/api/hub/app-manifest`, one app for the hub and every game), at the middle of the footer of the hub's pages (`FooterCall`) and in the account menu. A Chromium browser that can install the
// site says so once with `beforeinstallprompt`, which is kept here from the moment this file loads (the navbar and the footer load it with the page) and spent by a press: the browser opens its own window.
// Safari, on an iPhone, an iPad or a Mac, has no such window, and nor has a Chromium browser that has not offered it (the site may be installed already) or Firefox: a press opens ours, which says which menu to use.
// Nothing is drawn inside the installed app (`installWay`). Nothing is recorded: the browser alone knows whether the app was installed.

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // The browser's own mini bar of Android is kept for our link and row, which say it where the visitor looks
    event.preventDefault()
    deferred = event as InstallPromptEvent
    notify()
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    notify()
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const standalone = matchMedia("(display-mode: standalone)")
  standalone.addEventListener("change", listener)
  return () => {
    listeners.delete(listener)
    standalone.removeEventListener("change", listener)
  }
}

function currentWay(): InstallWay {
  return installWay({
    standalone: matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
    promptable: deferred !== null,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  })
}

/**
 * How this browser installs the app (`null`: not at all, or it is installed and open), and the press that does it: the browser's window where it has one (`true` once it opened), else `false`, and the
 * caller opens `InstallAppDialog`. The server and the first paint say `null`, so nothing moves on a page that has no offer.
 */
export function useInstallApp(): { way: InstallWay; install: () => Promise<boolean> } {
  const way = useSyncExternalStore(subscribe, currentWay, () => null)
  async function install() {
    const event = deferred
    if (!event) return false
    deferred = null
    notify()
    await event.prompt().catch(() => undefined)
    return true
  }
  return { way, install }
}

/** The window that says how to install the app where the browser has none of its own: the steps of `way` */
export function InstallAppDialog({ way, open, onOpenChange, locale }: { way: InstallWay; open: boolean; onOpenChange: (open: boolean) => void; locale: SiteLocale }) {
  const t = INSTALL_TEXTS[locale]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.what}</DialogDescription>
        </DialogHeader>
        <p className="text-foreground">{way === "mac-safari" ? t.macSafari : way === "ios" ? t.ios : t.other}</p>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {t.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const PLATFORM_ICON = { mac: AppleIcon, windows: MicrosoftIcon, mobile: SmartPhone01Icon, other: Download04Icon } as const

/**
 * The call at the middle of the footer, over the big letters PBGO, for every visitor, signed in or not: a sentence and a big button named for the visitor's system ("Download for Mac", "Download for
 * Windows", "Add to Home Screen" on a phone or a tablet, "Install the app" elsewhere: `installPlatform`). The press installs the web app: the browser's own window where it has one, else ours with the
 * steps (the owner's desktop app, for Mac and Windows, will take the place of the web app on those two buttons). Inside the installed app, nothing. The server and the first paint draw nothing, so a static
 * page stays the same for everybody until the browser has read what it can do.
 */
export function FooterCall({ locale }: { locale: SiteLocale }) {
  const { way, install } = useInstallApp()
  const [open, setOpen] = useState(false)
  if (!way) return null
  const t = INSTALL_TEXTS[locale]
  const platform = installPlatform(navigator.userAgent, navigator.maxTouchPoints)
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{t.headline}</p>
      <Button type="button" size="2xl" onClick={async () => (await install()) || setOpen(true)}>
        <HugeiconsIcon icon={PLATFORM_ICON[platform]} strokeWidth={2} aria-hidden="true" />
        {platform === "other" ? t.action : t[platform]}
      </Button>
      <InstallAppDialog way={way} open={open} onOpenChange={setOpen} locale={locale} />
    </div>
  )
}
