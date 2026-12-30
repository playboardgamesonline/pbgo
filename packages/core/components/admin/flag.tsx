import "server-only"
import * as FLAGS from "country-flag-icons/react/3x2"
import { PLATFORM_LANGUAGE_REGIONS, type PlatformLanguage } from "@pbgo/accounts"
import { cn } from "@pbgo/ui/utils"
import { countryName } from "../../lib/local-hours"

const PICTURES = FLAGS as unknown as Record<string, React.ComponentType<{ className?: string; focusable?: string }> | undefined>

/**
 * The flag of a country, by its ISO code, beside its name on the pages of the gamemaster: a grey tile for a country that is not known. Every flag of the `country-flag-icons` package is at hand, so it is drawn on the server only: the browser
 * gets the pictures of the page and no more.
 */
export function Flag({ country, className }: { country: string | null; className?: string }) {
  const Picture = country ? PICTURES[country.toUpperCase()] : undefined
  return (
    <span aria-hidden="true" className={cn("relative inline-block h-3.5 w-5 shrink-0 overflow-hidden rounded-[3px] bg-muted ring-1 ring-foreground/10", className)}>
      {Picture && <Picture focusable="false" className="block size-full" />}
    </span>
  )
}

/** A country with its flag. */
export const Country = ({ code }: { code: string | null }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <Flag country={code} />
    <span className="truncate">{countryName(code)}</span>
  </span>
)

/** The flag that stands for a language, the one of its picker; nothing for a language the platform is not written in. */
export function LanguageMark({ language }: { language: string }) {
  const region = PLATFORM_LANGUAGE_REGIONS[language as PlatformLanguage]
  return <Flag country={region ?? null} />
}
