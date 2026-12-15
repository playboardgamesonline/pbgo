/** The custom property that holds the height of the consent banner, on `<body>`. Unset (read as `0px`) when there is no banner. */
export const RESERVED_HEIGHT_VAR = "--consent-h"

/**
 * Publishes the height of the consent banner as `--consent-h` on `page` (the `<body>`), and follows it when its size changes
 * (another language, a narrower window).
 *
 * The banner is `fixed`, floats over everything and takes no room: no page, window, screen or HUD is shortened, padded or moved for it
 * (the owner's rule). The one reader of the variable is the toaster, so a toast that appears while the banner is up is not hidden
 * under the card. `consent-room.test.ts` fails on any other reader.
 *
 * The variable lives on `<body>`, never on `:root`: the platform sets no value on `:root`, or every game would inherit it.
 *
 * Returns the function that stops following the banner and removes the variable.
 */
export function reserveSpace(banner: HTMLElement, page: HTMLElement): () => void {
  const publish = () => {
    page.style.setProperty(RESERVED_HEIGHT_VAR, `${Math.ceil(banner.getBoundingClientRect().height)}px`)
  }
  publish()
  const observer = new ResizeObserver(publish)
  observer.observe(banner)
  return () => {
    observer.disconnect()
    page.style.removeProperty(RESERVED_HEIGHT_VAR)
  }
}
