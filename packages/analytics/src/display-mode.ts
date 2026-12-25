/**
 * How the page is shown, added to every browser event as `display_mode` (`beforeSend`): `standalone` in the platform's installed web app (`/api/hub/app-manifest`, opened from a home screen, the Dock or the
 * Start menu), `browser` in a tab. It is how the installs are counted where the browser says nothing when one happens (an iPhone, an iPad and Safari on a Mac have no `appinstalled`): a visitor who opens the
 * app is one. Read at each event, never stored: the same visitor may open the app and a tab.
 */
export type DisplayMode = "standalone" | "browser"

export type DisplayCaps = {
  /** `matchMedia("(display-mode: standalone)").matches`: a Chromium browser's and Safari's installed app */
  standaloneQuery: boolean
  /** `navigator.standalone`: an iPhone's or an iPad's home screen app (older iOS do not answer the query) */
  iosStandalone: boolean
}

export function displayModeOf(caps: DisplayCaps): DisplayMode {
  return caps.standaloneQuery || caps.iosStandalone ? "standalone" : "browser"
}

/** The display mode of this page, `browser` on the server or where the browser cannot say. */
export function currentDisplayMode(): DisplayMode {
  try {
    if (typeof window === "undefined") return "browser"
    return displayModeOf({
      standaloneQuery: window.matchMedia?.("(display-mode: standalone)").matches === true,
      iosStandalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
    })
  } catch {
    return "browser"
  }
}
