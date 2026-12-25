import { pictureUrl } from "@pbgo/catalog"
import { getCatalog } from "@pbgo/catalog/server"
import { CoverDrift } from "@pbgo/ui/platform/cover-drift"

/** How wide the image CDN is asked for a cover: 176px on a computer, twice that for a dense screen. */
const COVER_WIDTH = 352

/**
 * What is behind the sign-in, the sign-up and the first page of an account, on the page's black: the covers of the games that can be played now, hardly there, drifting slowly in tilted rows across the window and fading out toward the foot of the page (`CoverDrift`, as at the head of the window of a table), even and dark enough for the text to lie on them, so that the page shows
 * what the account is for. The shell lays it behind the page without knowing what it draws: this component is the one place to swap it. It is decorative and takes no pointer.
 */
export async function AuthBackdrop() {
  const { entries } = await getCatalog()
  const covers = entries.flatMap(({ live, game }) => (live ? (pictureUrl(game, "cover", COVER_WIDTH) ?? []) : []))
  return <CoverDrift covers={covers} size="lg" rows={15} className="absolute inset-x-0 top-0 -z-10 h-svh opacity-8" />
}
