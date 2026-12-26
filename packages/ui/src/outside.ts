/** An event of Radix that says something happened outside a window, which closes it unless the event is prevented. */
type OutsideEvent = { target: EventTarget | null; preventDefault: () => void }

/** The consent banner, which floats over every window (`CookieBanner`). */
const BANNER = "[data-slot=cookie-banner]"

/**
 * What `onInteractOutside` of every window is: an answer to the consent banner is not a press beside the window, so it stays open. The banner is drawn over the windows and outside them, and a window that did not say so would close with the answer. `then` is the caller's own handler.
 */
export function stayForBanner<E extends OutsideEvent>(then?: (event: E) => void) {
  return (event: E) => {
    const target = event.target as { closest?: (selector: string) => unknown } | null
    if (typeof target?.closest === "function" && target.closest(BANNER)) event.preventDefault()
    then?.(event)
  }
}
