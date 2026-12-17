"use client"

import { useState, useSyncExternalStore } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import type { SiteLocale } from "@/lib/i18n/locales"
import { installWay, type InstallWay } from "@/lib/install-app"

// The offer to install the platform's web app (`/api/hub/app-manifest`, one app for the hub and every game), in the footer of the hub's pages and the account menu. A Chromium browser that can install the
// site says so once with `beforeinstallprompt`, which is kept here from the moment this file loads (the navbar and the footer load it with the page) and spent by a press: the browser opens its own window.
// Safari, on an iPhone, an iPad or a Mac, has no such window: a press opens ours, which says which menu to use. Nothing is drawn inside the installed app or in a browser that installs no site
// (`installWay`). Nothing is recorded: the browser alone knows whether the app was installed.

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

/** The window that says how to install the app where the browser has none of its own (Safari): the steps of `way` */
export function InstallAppDialog({ way, open, onOpenChange, locale }: { way: InstallWay; open: boolean; onOpenChange: (open: boolean) => void; locale: SiteLocale }) {
  const t = INSTALL_TEXTS[locale]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.what}</DialogDescription>
        </DialogHeader>
        <p className="text-foreground">{way === "mac-safari" ? t.macSafari : t.ios}</p>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {t.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The footer's link: drawn only where the browser can install the site, in the look of the legal links next to it (`className`) */
export function InstallAppLink({ locale, className }: { locale: SiteLocale; className?: string }) {
  const { way, install } = useInstallApp()
  const [open, setOpen] = useState(false)
  if (!way) return null
  return (
    <>
      <button type="button" className={className} onClick={async () => (await install()) || setOpen(true)}>
        {INSTALL_TEXTS[locale].action}
      </button>
      <InstallAppDialog way={way} open={open} onOpenChange={setOpen} locale={locale} />
    </>
  )
}
