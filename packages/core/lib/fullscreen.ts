/**
 * What a phone that plays sideways can be offered to hide the bars of its browser, from what its browser can do. Pure, so that the choice is tested: the component reads the browser and draws the answer.
 * - `fullscreen`: the browser can put a page full screen (Chrome and the others on Android): a button does it, and turns the screen sideways for good while it lasts (`screen.orientation.lock`).
 * - `install`: an iPhone's Safari, which can put a video full screen and never a page (WebKit bug 206854): the one way to play with no bar is the platform's web app, added to the home screen, which a line says how to do.
 * - `null`: nothing to offer (a computer, a page already full screen, the web app already open).
 */
export type FullscreenOffer = "fullscreen" | "install" | null

export type BrowserCaps = {
  /** The pointer is a finger (`(pointer: coarse)`): a computer is never offered anything */
  coarse: boolean
  /** `document.fullscreenEnabled` */
  canFullscreen: boolean
  /** A page is full screen already (`document.fullscreenElement`) */
  isFullscreen: boolean
  /** The web app is open from the home screen (`(display-mode: standalone)`, or `navigator.standalone` on an iPhone) */
  standalone: boolean
  /** The browser is an iPhone's or an iPad's Safari, which alone has `navigator.standalone` */
  appleWebKit: boolean
}

export function fullscreenOffer(caps: BrowserCaps): FullscreenOffer {
  if (!caps.coarse || caps.standalone || caps.isFullscreen) return null
  if (caps.canFullscreen) return "fullscreen"
  return caps.appleWebKit ? "install" : null
}

/** Puts the page full screen and holds it sideways while it lasts. Either step may be refused (a browser that has no lock, a phone whose rotation is locked): the game still plays */
export async function enterFullscreen(doc: Document = document): Promise<boolean> {
  try {
    await doc.documentElement.requestFullscreen({ navigationUI: "hide" })
  } catch {
    return false
  }
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
  await orientation.lock?.("landscape").catch(() => undefined)
  return true
}

/** The browser is an iPhone's, whatever its name (Chrome and the others say it too). An iPad is not one: it is large enough to play as it is held */
export const isIPhone = (userAgent: string) => /\biPhone\b/.test(userAgent)
