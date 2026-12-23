"use client"

import { useState, useSyncExternalStore } from "react"
import { Download04Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient, useFeatureFlag } from "@pbgo/analytics/client"
import { SystemMark } from "@pbgo/ui/brands"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { InstallAppIcon, InstallSteps, type InstallStep } from "@pbgo/ui/platform/install-guide"
import { INSTALL_TEXTS, type InstallTexts } from "@/lib/i18n/install"
import type { SiteLocale } from "@/lib/i18n/locales"
import { installPlatform, installWay, iosShareBehindMore, type InstallWay } from "@/lib/install-app"

// The offer to install the platform's web app (`/api/hub/app-manifest`, one app for the hub and every game), at the middle of the footer of the hub's pages (`FooterCall`) and in the account menu. A Chromium browser that can install the
// site says so once with `beforeinstallprompt`, which is kept here from the moment this file loads (the navbar and the footer load it with the page) and spent by a press: the browser opens its own window.
// Safari, on an iPhone, an iPad or a Mac, has no such window, and nor has a Chromium browser that has not offered it (the site may be installed already, or Android's Chrome has not decided yet) or Firefox: a press opens ours,
// which shows the steps, each with a picture of the control to press.
// Nothing is drawn inside the installed app (`installWay`). A press is counted (`app_install_clicked`), and so is an install where the browser tells (`appinstalled`, Chromium only: `app_installed`); every
// event of a page open in the installed app says so (`display_mode`, `@pbgo/analytics`), which is how an install on an iPhone, an iPad or a Mac's Safari shows. `docs/analytics.md`, "The web app".
// The whole offer is behind the PostHog feature flag `web-app-install` (`FEATURE_FLAGS.webAppInstall` of `@pbgo/analytics`): on production nothing of it shows until the owner turns the flag on; the app itself (its manifest,
// icons and launch screens) is not behind it, a browser's own menu installs it as before.

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

let deferred: InstallPromptEvent | null = null
// Whether a Chromium browser said the app is installed on this device already (`getInstalledRelatedApps`, which reads the manifest's `related_applications`): then there is nothing to offer. Safari has no such question, so on an
// iPhone, an iPad or a Mac the offer stays in the browser even when the app is on the home screen or in the Dock (they do not share their storage either, so the app cannot tell the browser)
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // The browser's own mini bar of Android is kept for our link and row, which say it where the visitor looks
    event.preventDefault()
    deferred = event as InstallPromptEvent
    notify()
  })
  const related = (navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> }).getInstalledRelatedApps
  related
    ?.call(navigator)
    .then((apps) => {
      installed = apps.length > 0
      if (installed) notify()
    })
    .catch(() => undefined)
  window.addEventListener("appinstalled", () => {
    deferred = null
    installed = true
    notify()
    trackClient("app_installed", { platform: installPlatform(navigator.userAgent, navigator.maxTouchPoints) })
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
    standalone: installed || matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
    promptable: deferred !== null,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  })
}

/**
 * How this browser installs the app (`null`: not at all, it is installed and open, or the flag `web-app-install` is off), and the press that does it: the browser's window where it has one (`true` once it opened), else `false`, and the
 * caller opens `InstallAppDialog`. The server and the first paint say `null`, so nothing moves on a page that has no offer.
 */
export function useInstallApp(): { way: InstallWay; install: () => Promise<boolean> } {
  const offered = useFeatureFlag("webAppInstall")
  const browserWay = useSyncExternalStore(subscribe, currentWay, () => null)
  const way = offered ? browserWay : null
  async function install() {
    if (way) trackClient("app_install_clicked", { platform: installPlatform(navigator.userAgent, navigator.maxTouchPoints), way })
    const event = deferred
    if (!event) return false
    deferred = null
    notify()
    await event.prompt().catch(() => undefined)
    return true
  }
  return { way, install }
}

/** The steps of `way`, each with the picture of the control it names (`InstallSteps`) */
function stepsOf(way: InstallWay, t: InstallTexts, userAgent: string): InstallStep[] {
  switch (way) {
    case "ios":
      return [
        ...(iosShareBehindMore(userAgent) ? [{ art: { kind: "more-bottom" } as const, text: t.iosMore }] : []),
        { art: { kind: "share" }, text: t.iosShare },
        { art: { kind: "menu-row", icon: "add-home" }, text: t.iosAdd },
        { art: { kind: "confirm", label: t.labelAdd }, text: t.iosConfirm },
      ]
    case "android":
      return [
        { art: { kind: "more-top", dots: "vertical" }, text: t.androidMenu },
        { art: { kind: "menu-row", icon: "add-home" }, text: t.androidAdd },
        { art: { kind: "confirm", label: t.labelInstall }, text: t.androidConfirm },
      ]
    case "mac-safari":
      return [
        { art: { kind: "menu-bar", label: t.labelFile }, text: t.macFile },
        { art: { kind: "menu-row", icon: "dock" }, text: t.macAdd },
        { art: { kind: "confirm", label: t.labelAdd }, text: t.macConfirm },
      ]
    default:
      return [
        { art: { kind: "more-top", dots: "vertical" }, text: t.otherMenu },
        { art: { kind: "menu-row", icon: "install" }, text: t.otherInstall },
      ]
  }
}

/**
 * The window that says how to install the app where the browser has none of its own: the app's icon as it will sit on the home screen or in the Dock, a title that says where it goes, what it changes, then the
 * steps of `way`, each with a small picture of the browser's control it names, lit.
 */
export function InstallAppDialog({ way, open, onOpenChange, locale }: { way: InstallWay; open: boolean; onOpenChange: (open: boolean) => void; locale: SiteLocale }) {
  const t = INSTALL_TEXTS[locale]
  if (!way || way === "prompt") return null
  const mobile = way === "ios" || way === "android"
  const steps = stepsOf(way, t, navigator.userAgent)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader className="flex-row items-center gap-4 text-start">
          <InstallAppIcon src="/api/hub/app-icon/180" name="PBGO" />
          <div className="grid min-w-0 gap-1.5 pe-8">
            <DialogTitle className="text-balance leading-tight">{mobile ? t.titleHome : way === "mac-safari" ? t.titleDock : t.titleApp}</DialogTitle>
            <DialogDescription className="text-pretty">{mobile ? t.whatMobile : t.whatDesktop}</DialogDescription>
          </div>
        </DialogHeader>
        <InstallSteps steps={steps} />
        {way === "other" ? <p className="text-pretty text-muted-foreground">{t.otherInstalled}</p> : null}
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {t.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The call at the middle of the footer, over the big letters PBGO, for every visitor, signed in or not: a sentence and a big button named for where the app will sit on the visitor's system ("Add to Dock" on a
 * Mac, "Add to Home Screen" on a phone or a tablet, "Install the app" elsewhere, Windows included: `installPlatform`). The press installs the web app: the browser's own window where it has one, else ours with
 * the steps (real desktop and mobile apps will come later). Inside the installed app, or while the flag `web-app-install` is off, nothing. The server and the first paint draw nothing, so a static page stays
 * the same for everybody until the browser has read what it can do.
 */
export function FooterCall({ locale }: { locale: SiteLocale }) {
  const { way, install } = useInstallApp()
  const [open, setOpen] = useState(false)
  if (!way) return null
  const t = INSTALL_TEXTS[locale]
  const platform = installPlatform(navigator.userAgent, navigator.maxTouchPoints)
  return (
    <div className="flex flex-col items-center gap-3 text-center sm:gap-5">
      <p className="text-balance text-base font-semibold tracking-tight text-foreground sm:text-xl">{t.headline}</p>
      <Button type="button" size="lg" className="sm:h-12 sm:gap-2 sm:px-6 sm:text-base" onClick={async () => (await install()) || setOpen(true)}>
        {platform === "mac" ? (
          <SystemMark system="apple" className="size-4 sm:size-5" />
        ) : platform === "windows" ? (
          <SystemMark system="windows" className="size-3.5 sm:size-4" />
        ) : (
          <HugeiconsIcon icon={platform === "mobile" ? SmartPhone01Icon : Download04Icon} strokeWidth={2} aria-hidden="true" />
        )}
        {platform === "mac" ? t.dock : platform === "mobile" ? t.mobile : t.action}
      </Button>
      <InstallAppDialog way={way} open={open} onOpenChange={setOpen} locale={locale} />
    </div>
  )
}
