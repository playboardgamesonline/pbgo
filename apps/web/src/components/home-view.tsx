import { inLanguage } from "@pbgo/catalog/changelog"
import { indexEntry } from "@pbgo/catalog/filter"
import { serializeJsonLd, siteJsonLd } from "@pbgo/catalog/seo"
import { getCatalog, getChangelog } from "@pbgo/catalog/server"
import { Perks } from "@pbgo/ui/platform/stats"
import { HomeTitle } from "@/components/home-title"
import { EmptySection, GameShelves } from "@/components/home-sections"
import { LiveStats } from "@/components/live-stats"
import { HomeSearchField } from "@/components/site-search-buttons"
import { SiteFooter } from "@/components/site-footer"
import { catalogCardProps } from "@/lib/game-card-props"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { getHubFigures } from "@/lib/hub-stats"
import { entryDay, summaryOf } from "@/lib/i18n/changelog"
import { SITE_NAME, SITE_URL } from "@/site"

// Plain <a> to the games (GameCard): `@pbgo/ui` is framework-free, and the hub never prefetches a game's code.
// A card opens the game's page on the hub, `/game/<slug>`.

/**
 * The home: the title with what the platform is under it (its figures and what is free), then the sections of the platform, each with a button to the page of its tab
 * (the shelves of games by kind, party games and the others, first; tables and tournaments in progress, what's new), then the footer. The search is a
 * large field under the title (`HomeSearchField`) that opens the window of the navbar's (`SiteSearch`), whose own field comes into the bar once this one has scrolled away.
 */
export async function HomeView({ locale }: { locale: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  // The live games of the registry, then the games to come, already in their order (docs/catalog.md). While the platform's Sanity
  // project cannot be read the catalog is the live games alone, each from the registry.
  const [{ entries }, figures, [latest]] = await Promise.all([getCatalog(), getHubFigures(), getChangelog()])
  // Each card is the game's game in the Studio, a live game's included (its logo, or icon, and its background come from the image CDN
  // of the platform's project; a picture the game does not have leaves the frame plain): the hub reads no game's own Sanity project, only entering a game does.
  // The registry decides the card's variant alone. This page stays static.
  const games = entries.map((entry) => ({ ...indexEntry(entry), props: catalogCardProps(entry, locale) }))
  // The consent banner floats over the page and takes no room from it. The page starts at the top of the window: the
  // fixed navbar is two containers with nothing between them, and the backdrop of the hero runs under both (`pt-navbar` keeps its text clear of them)
  return (
    <div className="flex min-h-svh flex-col">
        {/* The site's name for search results (`siteJsonLd`) */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd(SITE_URL, SITE_NAME, ["PBGO"])) }} />
        <main className="flex-1">
          {/* The hero, the page of a visitor who is not signed in (a signed-in member is sent to their own home, `/play`, by the proxy): the title in two lines of the same size, in sentence case, in Geist
              at a weight of 720 and a tracking of -0.048em (`display-title`), in which some letters are pieces of a game table that move now and then (`TitlePiece`: a coin that spins, the suits of a deck in turn and a die that turns, for three "o", and two
              dark blue cards after "games", `TitleCards`), then what the platform is: its figures in pills (`LiveStats`, which keeps `Stats` alive: the players online now, with a green dot, members who are connected or guests who sit at a table, and the members, both counted in Supabase and
              refreshed in the browser every half minute, and the games that can be played now, the live ones of the catalog) and what costs nothing (`Perks`), on the page's black,
              flat, and nothing else (no gradient, no table, no grid of thin lines, no game pieces) */}
          <section className="pt-navbar">
            <div className="mx-auto flex w-full max-w-page flex-col items-center px-gutter pt-10 pb-12 text-center sm:pt-14 lg:pt-18">
              <HomeTitle lines={t.home.title} />
              <LiveStats className="mt-8" initial={figures} games={entries.filter((entry) => entry.live).length} />
              <Perks className="mt-6" items={t.home.perks} />
              <div className="mt-12 flex w-full justify-center">
                <HomeSearchField />
              </div>
            </div>
          </section>

            <GameShelves games={games} locale={locale} />
            <EmptySection
              id="tables-in-progress"
              label={t.home.sections.tables.label}
              href={hrefIn("/tables", locale)}
              action={t.home.sections.tables.action}
              {...t.empty.tables}
            />
            <EmptySection
              id="tournaments-in-progress"
              label={t.home.sections.tournaments.label}
              href={hrefIn("/tournaments", locale)}
              action={t.home.sections.tournaments.action}
              {...t.empty.tournaments}
            />
            {/* The latest entry of the changelog, its title and its line, and the way to the rest */}
            <EmptySection
              id="whats-new"
              label={t.home.sections.whatsNew.label}
              href={hrefIn("/changelog", locale)}
              action={t.home.sections.whatsNew.action}
              {...(latest ? { heading: entryDay(latest.date, locale), description: summaryOf(inLanguage(latest.text, locale)) } : t.empty.whatsNew)}
            />
        </main>

        <SiteFooter locale={locale} />
    </div>
  )
}
