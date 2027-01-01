import { HoverLink as Link } from "@/components/hover-link"
import { indexEntry } from "@pbgo/catalog/filter"
import { serializeJsonLd, siteJsonLd } from "@pbgo/catalog/seo"
import { getArticles } from "@pbgo/catalog/server"
import { Button } from "@pbgo/ui/platform/button"
import { Section, SectionAction } from "@pbgo/ui/platform/section"
import { recentLaunches } from "@pbgo/games/registry"
import { Perks } from "@pbgo/ui/platform/stats"
import { cn } from "@pbgo/ui/utils"
import { HomeTitle } from "@/components/home-title"
import { EmptySection, GameShelves } from "@/components/home-sections"
import { HomeGameNotice } from "@/components/new-game-notice"
import { LiveStats } from "@/components/live-stats"
import { NewsCard } from "@/components/news-view"
import { PageSearchField } from "@/components/site-search-buttons"
import { SiteFooter } from "@/components/site-footer"
import { catalogCardProps } from "@/lib/game-card-props"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { getPageFigures } from "@/lib/hub-stats"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { NEWS_TEXTS } from "@/lib/i18n/news"
import { SITE_NAME, SITE_URL } from "@/site"
import { getTrendingCatalog } from "@/lib/trending-catalog"

// Plain <a> to the games (GameCard): `@pbgo/ui` is framework-free, and the hub never prefetches a game's code.
// A card opens the game's page on the hub, `/game/<slug>`.

/**
 * The home: the title with what the platform is under it (its figures and what is free), then the sections of the platform, each with a button to the page of its tab
 * (the shelves of games by kind, party games and the others, first; tables and tournaments in progress, what's new: the latest news and a link to the changelog), then the footer. The search is
 * the navbar's, as on every page (`NavSearchButton`); a phone's bar has no room for it, so the page has a small field under the title there (`PageSearchField`).
 */
export async function HomeView({ locale }: { locale: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  // The live games of the registry, then the games to come, already in their order (docs/catalog.md). While the platform's Sanity
  // project cannot be read the catalog is the live games alone, each from the registry.
  const [{ entries }, figures, articles] = await Promise.all([getTrendingCatalog(locale), getPageFigures(), getArticles()])
  // Each card is the game's game in the Studio, a live game's included (its logo, or icon, and its background come from the image CDN
  // of the platform's project; a picture the game does not have leaves the frame plain): the hub reads no game's own Sanity project, only entering a game does.
  // The registry decides the card's variant alone. This page stays static.
  const games = entries.map((entry) => ({ ...indexEntry(entry), props: catalogCardProps(entry, locale) }))
  const launched = recentLaunches(new Date()).length > 0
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
            <div className={cn("mx-auto flex w-full max-w-page flex-col items-center px-gutter pb-12 text-center", launched ? "pt-24" : "pt-10 sm:pt-14 lg:pt-18")}>
              {/* The notice of a game that went live stands in the room over the title, so the title never moves as it comes or goes: the page keeps more of it while a launch is told */}
              <div className="relative w-full">
                <HomeGameNotice locale={locale} />
                <HomeTitle lines={t.home.title} />
              </div>
              <LiveStats className="mt-8" initial={figures} games={entries.filter((entry) => entry.live).length} />
              <Perks className="mt-6" items={t.home.perks} />
              <div className="mt-10 w-full md:hidden">
                <PageSearchField />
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
            {/* What's new: the three latest news as cards, the button to all of them and a quieter way to the changelog; with no news yet, the empty state and the changelog */}
            {articles.length > 0 ? (
              <Section aria-labelledby="whats-new" className="items-center gap-6">
                <h2 id="whats-new" className="sr-only">
                  {t.home.sections.whatsNew.label}
                </h2>
                <div className="grid w-full gap-6 md:grid-cols-3">
                  {articles.slice(0, 3).map((article) => (
                    <NewsCard key={article.id} article={article} locale={locale} />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <SectionAction asChild>
                    <Link href={hrefIn("/news", locale)}>{NEWS_TEXTS[locale].all}</Link>
                  </SectionAction>
                  <Button asChild variant="ghost" size="lg" className="h-12 px-6 text-base">
                    <Link href={hrefIn("/changelog", locale)}>{ABOUT_TEXTS[locale].changelog}</Link>
                  </Button>
                </div>
              </Section>
            ) : (
              <EmptySection
                id="whats-new"
                label={t.home.sections.whatsNew.label}
                href={hrefIn("/changelog", locale)}
                action={t.home.sections.whatsNew.action}
                {...t.empty.whatsNew}
              />
            )}
        </main>

        <SiteFooter locale={locale} />
    </div>
  )
}
