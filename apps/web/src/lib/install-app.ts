// How a visitor can install the platform's web app (`/api/hub/app-manifest`) from the browser they are in, read from what the browser can do. Pure, so that the choice is tested: `useInstallApp` reads the
// browser and the footer's link and the account menu's row draw the answer.
// - `prompt`: Chrome, Edge and the other Chromium browsers, on a computer and on Android, have said the site can be installed (`beforeinstallprompt`): a press opens their own window that installs it.
// - `ios`: an iPhone's or an iPad's browser (Safari, and the others since iOS 16.4), which installs a site from its Share menu only: a window says how.
// - `android`: Android's browsers when they have not offered their window (Chrome before it does, Firefox, Samsung Internet): a window says which menu to open.
// - `mac-safari`: Safari on a Mac (17 and later), which adds a site to the Dock from its File menu only: a window says how.
// - `other`: any other browser (a Chromium browser that has not offered its window, as when the site is installed already, or Firefox): a window says where the browsers' menus are.
// - `null`: nothing to offer, the page is open in the installed app.

export type InstallWay = "prompt" | "ios" | "android" | "mac-safari" | "other" | null

export type InstallCaps = {
  /** The page is open in the installed app (`(display-mode: standalone)`, or `navigator.standalone` on an iPhone) */
  standalone: boolean
  /** The browser has offered to install the site (`beforeinstallprompt`), and the offer was not spent */
  promptable: boolean
  /** `navigator.userAgent` */
  userAgent: string
  /** `navigator.maxTouchPoints`: an iPad says it is a Mac, and only its touch screen tells them apart */
  maxTouchPoints: number
}

export function installWay(caps: InstallCaps): InstallWay {
  if (caps.standalone) return null
  if (caps.promptable) return "prompt"
  const ua = caps.userAgent
  const appleMobile = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && caps.maxTouchPoints > 1)
  if (appleMobile) return "ios"
  if (/Android/.test(ua)) return "android"
  const safari = /Safari\//.test(ua) && !/Chrome\/|Chromium\/|CriOS\/|FxiOS\/|Edg\/|OPR\//.test(ua)
  const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0)
  if (/Macintosh/.test(ua) && safari && version >= 17) return "mac-safari"
  return "other"
}

/** The system the visitor is on, which names the footer's button: a Mac, a Windows PC, a phone or a tablet (iPhone, iPad, Android), or anything else (Linux, ChromeOS…) */
export type InstallPlatform = "mac" | "windows" | "mobile" | "other"

export function installPlatform(userAgent: string, maxTouchPoints: number): InstallPlatform {
  if (/iPhone|iPad|iPod|Android/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return "mobile"
  if (/Macintosh|Mac OS X/.test(userAgent)) return "mac"
  if (/Windows/.test(userAgent)) return "windows"
  return "other"
}

/**
 * Whether Safari on an iPhone or an iPad hides its Share button behind "•••", at the foot next to the address, as Safari 26 does (its user agent still says iOS 18, its `Version/` says 26). An older Safari, and the
 * other browsers of an iPhone, have the Share button in their bar.
 */
export function iosShareBehindMore(userAgent: string): boolean {
  if (/CriOS\/|FxiOS\/|EdgiOS\/|OPiOS\//.test(userAgent)) return false
  return Number(/Version\/(\d+)/.exec(userAgent)?.[1] ?? 0) >= 26
}
