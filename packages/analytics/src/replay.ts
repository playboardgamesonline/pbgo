/**
 * What a session replay hides of the people on the page, whoever draws them: their names and e-mail addresses wherever they are written, their profile pictures, and the parts of a canvas that show them. The recorder asks these functions for every text, every attribute and
 * every frame of a canvas (`options.ts`), before anything leaves the browser.
 *
 * A page says whom it shows (`hideNames`, through `useHiddenNames`): a nickname is a word like another until then. The names are kept until the page is closed, since a toast or a log goes on saying the name of somebody who left. No PostHog here.
 */

/** A part of a canvas to paint black, in CSS pixels from the canvas's top left corner (`CanvasMaskRegion` of PostHog) */
export type Region = { x: number; y: number; width: number; height: number }

const names = new Set<string>()
let pattern: RegExp | null = null

/** The letters of the scripts that put a space between words, where a name inside a longer word is another word (`Jo` in `Joue`). In any other script a name is hidden wherever it stands. */
const LETTER = "[\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}\\p{N}]"

const EMAIL = /[^\s@<>"'()]+@[^\s@<>"'()]+\.[^\s@<>"'().,;:!?]+/g

const escaped = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&")

/** Stars in place of every character that is not a space, as the recorder's own mask writes them */
export const stars = (text: string): string => text.replace(/\S/g, "*")

/** The names of the people the page shows, as they are drawn: hidden in the replays from now on */
export function hideNames(shown: Iterable<string>): void {
  const before = names.size
  for (const name of shown) if (name.trim() !== "") names.add(name.trim())
  if (names.size === before) return
  // The longest first, so that `Ann Lee` is not read as `Ann`. No lookbehind (Safari before 16.4 cannot parse one): what stands before the name is matched and given back. An `s` may follow it: `Bobs Karten`
  const words = [...names].sort((a, b) => b.length - a.length).map(escaped)
  pattern = new RegExp(`(^|(?!${LETTER})[\\s\\S])(${words.join("|")})(?=s?(?!${LETTER}))`, "giu")
}

/** `text` with the names and the e-mail addresses it holds as stars */
export function hidePeople(text: string): string {
  const hidden = text.includes("@") ? text.replace(EMAIL, stars) : text
  return pattern ? hidden.replace(pattern, (_, before: string, name: string) => before + stars(name)) : hidden
}

/** What the recorder needs of an element, so that the rules are tested without a page */
type Marked = { closest(selector: string): unknown; querySelector(selector: string): unknown }

/** What is always written as stars: the nicknames that the components mark themselves, and the title of the tab, which spells the code of a table */
const MASKED = ".ph-mask, title"

/** A text of the page as the replay keeps it (`maskTextFn`, asked for every text: `maskTextSelector` is `*`) */
export function replayText(text: string, element?: Pick<Marked, "closest"> | null): string {
  // A text whose element is not known is not one that can be told to be harmless
  return !element || element.closest(MASKED) ? stars(text) : hidePeople(text)
}

/** The attributes that are words for a reader; the others (`class`, `id`, `style`) are left alone, since a player can be called `flex` */
const isLabel = (name: string) => name === "title" || name === "alt" || name === "placeholder" || name.startsWith("aria-label") || name.startsWith("aria-description") || name === "aria-valuetext"

/** An attribute of the page that says who somebody is: a label that holds a name, or the label of an element whose own text is masked */
export function replayLabel(name: string, value: string, element?: Marked | null): string {
  if (!isLabel(name)) return value
  return element?.closest(".ph-mask") || element?.querySelector(".ph-mask") ? stars(value) : hidePeople(value)
}

/** A transparent picture, in place of one that is not recorded */
export const NO_PICTURE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

/** The pictures of the site and of the games: everything else that is drawn from another site is the picture of somebody's account (Google's, Discord's, Steam's) */
const OUR_PICTURES = new Set(["cdn.sanity.io"])

/** The address of a picture as the replay keeps it: a profile picture is left out */
export function replayPicture(name: string, value: string, origin: string): string {
  if (name !== "src" && name !== "srcset") return value
  const first = value.trim().split(/\s/)[0]!
  if (!/^(https?:)?\/\//i.test(first)) return value
  try {
    const url = new URL(first, origin)
    return url.origin === origin || OUR_PICTURES.has(url.hostname) ? value : NO_PICTURE
  } catch {
    return NO_PICTURE
  }
}

const canvases = new WeakMap<object, () => Region[] | null>()

/** Says where a canvas shows people: `regions` is asked for each frame that is recorded, and answers null when it cannot tell. Returns what forgets it. */
export function maskCanvas(canvas: object, regions: () => Region[] | null): () => void {
  canvases.set(canvas, regions)
  return () => {
    if (canvases.get(canvas) === regions) canvases.delete(canvas)
  }
}

/** The parts of a canvas to paint black in the replay (`maskRegionsFn`); null, which leaves the frame out, for a canvas that nobody spoke for */
export const replayRegions = (canvas: object): Region[] | null => canvases.get(canvas)?.() ?? null
