import { HoverLink as Link } from "@/components/hover-link"
import { Brain02Icon, ChildIcon, HourglassIcon, PlusSignIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import type { AgeRefusal } from "@pbgo/accounts"
import { playTitle, type PageLocale } from "@pbgo/catalog/seo"
import { Badge } from "@pbgo/ui/platform/badge"
import { categoryIcon } from "@/lib/category-icons"
import { isBetaGame } from "@pbgo/games/registry"
import type { PlayCount } from "@pbgo/core/lib/play-counts"
import type { GamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { GameAlertButton } from "./game-alert-button"
import { GameFavoriteButton } from "./game-favorite-mark"
import { GameCredits } from "./game-credits"
import { GamePhoneRow, type GameMenuProps } from "./game-phone-bar"
import { CreateLink } from "./create-link"
import { PlayButton } from "./play-button"
import { RulesButton } from "./rules-button"

// The head of a game's page, the first thing a visitor sees: the game's own background across the whole width of the page, from the very top (the navbar is over it), the art fading into the page under the text, from the left, where the text is, and at the foot, where the page goes on
// (the one place where game art is dimmed: a logo is otherwise drawn straight on its background). On it, in a column at the left as tall as the head, which is 92% of the screen, and 80% of it from `lg` (taller when its text needs more; the cookie banner floats over it and takes no room), everything at its foot, with the room that keeps the top of the next section showing under the head (the way back to the games' list is the navbar's from `sm`, an island at the left of its main block; on a phone it is a round button at the top left, with the favourite and the menu of the game at the top right: `GamePhoneBar`, `GamePhoneRow`): the game's logo in place of its name (the name, written, for a game
// that has no logo; either way the heading reads "Play <name> online" to a screen reader and to a search engine, `playTitle`), the figures of the game on one line (the players, how long, how complex, from what age, after "Coming soon" for a game that is not live, or "Beta" for a live game when its registry entry says `beta` (`isBetaGame`)), and close under them how much a live game has been played since it opened, small, in a black pill ("175 games", "62 players", `played`; none while nobody has finished one), then the description, then the categories as chips that lead to the games' list showing that category, and, last, a row of controls: the three
// controls, all 48px high, "Play", with a play icon and an arrow, which unrolls Normal and Ranked and sits the visitor at a table of the game in the kind picked, and becomes a counter with a cross while the search lasts (`PlayButton`); "Create a table", in outline, which leads to the space that opens a lobby, beside the tables or, under `lg`, in a sheet (`CreateLink`); and, as a picto, the rules (`RulesButton`: a link
// to the rulebook, or a menu of languages that a press opens) and, for a member, the mark that makes the game a favourite (`GameFavoriteButton`). On a phone the head has none of them: the bar at the top of the page has Play, whose menu has the custom game, or the bell of a game to come, and the menu of the game has the rules and the mark. What the signed-in visitor has done in the game is not in the head: it is the cards under it, the first section of the page (`GamePlayerBar`).
// Under the buttons come the credits of the game, quiet (`GameCredits`). A game that is not live has, in place of "Play" and "Create a table", one button that asks to be told when it is live (`GameAlertButton`, the same alert as the button of the space under the head), and keeps the rules.
// Nothing stands in for what is missing: a game with no background has a plain head.

/**
 * A fade from the page's colour (`--background`) to nothing along `direction`. It eases in and out: its stops follow a cosine, so it has no edge where it starts, where it
 * ends or in between, which the eye finds in a gradient of two or three straight stops. `strength` is how opaque it is where it starts, and `reach` how far across the head
 * it goes (both 0 to 1) before nothing is left.
 */
function easedFade(direction: "to right" | "to top", strength: number, reach: number, steps = 12): string {
  const stops = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const opacity = strength * 0.5 * (1 + Math.cos(Math.PI * t))
    return `color-mix(in oklab, var(--background) ${(opacity * 100).toFixed(1)}%, transparent) ${(t * reach * 100).toFixed(1)}%`
  })
  return `linear-gradient(${direction}, ${stops.join(", ")})`
}

// From the left, where the text is, and at the foot, where the head meets the next section and has to end in the page's own colour
const FADE_FROM_LEFT = easedFade("to right", 0.35, 0.65)
const FADE_FROM_FOOT = easedFade("to top", 1, 0.8)
// On a phone the text takes the whole width and most of the height, over the brightest of the art: a second fade from the foot, over the whole head, keeps the description readable
const FADE_PHONE = easedFade("to top", 1, 1.6)

export type GameHeadProps = Pick<GamePage, "slug" | "name" | "live" | "description" | "players" | "duration" | "complexity" | "age" | "categories" | "rulebooks" | "hero" | "facts" | "bgg"> & {
  /** What the two islands at the top of the page on a phone need: the way back, the favourite and the menu (`GamePhoneRow`; the page draws `GamePhoneBar` with the same). */
  menu: GameMenuProps
  /** What the visitor has to do before they may play this game, when it asks for an age (PLT-125): the buttons that look for a table ask first, so that a member is asked for their date of birth before the search begins. None: they may. */
  ageRefusal?: AgeRefusal | null
  /** Whether the visitor is signed in: a member asks for the e-mail of a game to come at once, a guest leaves an address. */
  signedIn?: boolean
  /** How much the game has been played since it opened (`getPlayCount`). Null: the head does not say it. */
  played?: PlayCount | null
  /** The language of the page: its heading ("Jouer à <name> en ligne" on the French page) and the words of its head that are the page's own.  */
  locale?: PageLocale
}

export function GameHead({ slug, name, live, description, players, duration, complexity, age, categories, rulebooks, hero, facts, bgg, menu, ageRefusal = null, signedIn = false, played = null, locale = "en" }: GameHeadProps) {
  const figures = [
    { icon: UserMultipleIcon, text: players },
    { icon: HourglassIcon, text: duration },
    { icon: Brain02Icon, text: complexity },
    { icon: ChildIcon, text: age },
  ].filter((figure): figure is { icon: IconSvgElement; text: string } => figure.text !== null)
  const beta = live && isBetaGame(slug)
  const t = GAME_PAGE_TEXTS[locale]

  return (
    <div data-slot="game-head" className="relative isolate overflow-hidden">
      {hero.background && (
        // The first picture of the page, and its largest: it loads at once. A pixel short of the foot, where a rounded edge would show it under the fade as a line
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hero.background} alt="" fetchPriority="high" decoding="async" className="absolute inset-x-0 top-0 -z-20 h-[calc(100%-1px)] w-full object-cover" />
      )}
      {/* The art fades into the page, darker where the text is: from the left, and at the foot, where the head meets the next section. Both fades ease in and out, so no edge shows */}
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: FADE_FROM_LEFT }} />
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: FADE_FROM_FOOT }} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 sm:hidden" style={{ backgroundImage: FADE_PHONE }} />

      <div className="mx-auto flex min-h-[calc(100svh*0.92)] md:min-h-[calc(100svh*0.72)] lg:min-h-[calc(100svh*0.92)] w-full max-w-page flex-col justify-end gap-16 px-gutter pt-navbar pb-10 max-sm:justify-between md:gap-8 md:pt-[calc(var(--spacing-navbar)+8rem)] md:pb-14">
        <GamePhoneRow {...menu} />

        <div className="mt-auto flex flex-col items-start gap-6">
          <h1 className={hero.logo ? undefined : "font-heading text-4xl md:text-6xl"}>
            {hero.logo ? (
              // The logo is the name: its text is the picture's, said as the heading is, "Play <name> online" (`playTitle`), and it is as wide as 18rem (24rem from `md`) and as tall as 5rem (7rem), whatever its shape
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hero.logo}
                alt={playTitle(name, locale)}
                fetchPriority="high"
                decoding="async"
                className="h-auto max-h-20 w-auto max-w-72 object-contain object-left drop-shadow-lg md:max-h-28 md:max-w-96"
              />
            ) : (
              // The written name keeps its look; the two words around it, which make the same heading, are for a screen reader and a search engine
              <>
                <span className="sr-only">{playTitle(name, locale).split(name)[0]}</span>
                {name}
                <span className="sr-only">{playTitle(name, locale).split(name).slice(1).join(name)}</span>
              </>
            )}
          </h1>

          {(figures.length > 0 || !live || beta || played) && (
            <div className="flex flex-col gap-4">
              {(figures.length > 0 || !live || beta) && (
                // The text sits straight on the art, which the fades leave bright: white at an opacity, not the grey of the page's secondary text
                <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-foreground/90">
                  {!live && (
                    <li>
                      <Badge variant="outline">{t.comingSoon}</Badge>
                    </li>
                  )}
                  {beta && (
                    <li>
                      <Badge variant="outline">{t.beta}</Badge>
                    </li>
                  )}
                  {figures.map(({ icon, text }) => (
                    <li key={text} className="inline-flex items-center gap-1.5">
                      <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4" aria-hidden="true" />
                      {text}
                    </li>
                  ))}
                </ul>
              )}
              {played && (
                // On the page's black, which stands out on any art
                <p data-slot="game-played" className="flex w-fit items-center gap-3 rounded-full bg-background px-4 py-1.5 text-sm font-medium">
                  <span>{t.played.games(played.games)}</span>
                  <span aria-hidden="true" className="h-3.5 w-px bg-foreground/30" />
                  <span>{t.played.players(played.players)}</span>
                </p>
              )}
            </div>
          )}

          {/* The text is the game's own, in the language it was found in; line breaks of the source are kept */}
          {description && (
            <p lang={description.language} className="max-w-xl text-pretty whitespace-pre-line text-foreground/90">
              {description.text}
            </p>
          )}

          {categories.length > 0 && (
            <ul aria-label={t.categories} className="flex flex-wrap gap-2">
              {categories.map(({ name: category, label, href }) => (
                <li key={category}>
                  <Badge variant="secondary" asChild className="h-7 gap-1.5 px-2.5 text-sm [&>svg]:size-4!">
                    <Link href={href}>
                      <HugeiconsIcon icon={categoryIcon(category)} strokeWidth={2} aria-hidden="true" />
                      {label}
                    </Link>
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          {live ? (
            <div className="flex w-full flex-wrap items-center gap-3 max-sm:hidden">
              <PlayButton slug={slug} name={name} refusal={ageRefusal} label={t.play} />
              <CreateLink slug={slug} variant="outline" size="xl">
                <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
                {t.create}
                <span className="sr-only">{t.createRest}</span>
              </CreateLink>
              <RulesButton slug={slug} rulebooks={rulebooks} label={t.rules} />
              {signedIn && <GameFavoriteButton slug={slug} />}
            </div>
          ) : (
            // A game to come has nothing to play or to open: one button asks to be told when it is live, and the rules stay
            <GameAlertButton slug={slug} signedIn={signedIn}>
              <RulesButton slug={slug} rulebooks={rulebooks} label={t.rules} />
              {signedIn && <GameFavoriteButton slug={slug} />}
            </GameAlertButton>
          )}

          <GameCredits slug={slug} facts={facts} bgg={bgg} label={t.credits} className="mt-6" />
        </div>
      </div>
    </div>
  )
}
