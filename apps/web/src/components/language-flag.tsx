import { BD, CN, DE, ES, FR, GB, IN, JP, KR, PT, RU, SA, US } from "country-flag-icons/react/3x2"
import { PLATFORM_LANGUAGE_REGIONS, type LanguageRegion, type PlatformLanguage } from "@pbgo/accounts"
import { cn } from "@pbgo/ui/utils"

/** The flags of the countries that `PLATFORM_LANGUAGE_REGIONS` names, and only those: a language that gets a new country does not compile until its flag is imported here. Each is its own module, so only these thirteen are shipped. */
const FLAGS: Record<LanguageRegion, typeof US> = { BD, CN, DE, ES, FR, GB, IN, JP, KR, PT, RU, SA, US }

/**
 * The flag of a language, in the pickers: a small rectangle, 3 wide for 2 high, with the corner of a tile (a share of its side, so that it stays a rectangle at this size), and a hairline so that a flag with white in it keeps its edge on the dark. It is only a picture beside the name of the language, which says it,
 * so it is hidden from a screen reader. `allForms` is for a list that names English once, as "English", with no "(US)" or "(UK)" (the languages a member speaks, the footer's menu): its flag is then the two countries' in one, the United
 * States over the diagonal, where its stars are, and the United Kingdom under it. The other languages have one form, and one flag, either way. The pictures are those of the `country-flag-icons` package (MIT), drawn in the page as they are: nothing is asked of a server for them.
 */
export function LanguageFlag({ language, allForms = false, className }: { language: PlatformLanguage; allForms?: boolean; className?: string }) {
  const Flag = FLAGS[PLATFORM_LANGUAGE_REGIONS[language]]
  // The size is the wrapper's and the picture fills it: a select gives every svg inside it a square of its own unless its class says `size-`
  return (
    <span aria-hidden="true" className={cn("relative inline-block h-4 w-6 shrink-0 overflow-hidden rounded-tile ring-1 ring-foreground/10", className)}>
      <Flag focusable="false" className="block size-full" />
      {allForms && language === "en" && <GB focusable="false" className="absolute inset-0 block size-full [clip-path:polygon(100%_0,100%_100%,0_100%)]" />}
    </span>
  )
}
