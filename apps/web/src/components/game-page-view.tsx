import { notFound, redirect } from "next/navigation"
import { getAccount } from "@pbgo/accounts/server"
import { gameJsonLd, playLine, serializeJsonLd, type PageLocale } from "@pbgo/catalog/seo"
import { tierOf, type Viewer } from "@pbgo/core/lib/table-settings"
import { normalizeCode } from "@pbgo/core/server/code"
import { readGuestOpenGames } from "@pbgo/core/server/tables"
import { visitorLanguage } from "@pbgo/core/server/table-settings"
import { getPlayableGame } from "@pbgo/games"
import { GameCard } from "@pbgo/ui/platform/game-card"
import { ScrollRow } from "@pbgo/ui/platform/scroll-row"
import { playerRange } from "@pbgo/ui/tables"
import { GameHead } from "@/components/game-head"
import { GameLeaderboard } from "@/components/game-leaderboard"
import { GameFootBar, GamePhoneBar } from "@/components/game-phone-bar"
import { GamePlay } from "@/components/game-play"
import { GamePlayerBar } from "@/components/game-player-bar"
import { GameTournaments } from "@/components/game-tournaments"
import { LiveRefresh } from "@/components/live-refresh"
import { ResumePrompt } from "@/components/resume-prompt"
import { SiteFooter } from "@/components/site-footer"
import { accountOffer } from "@/lib/account-offer"
import { ageStatesOfGame, lockedExpansions } from "@/lib/age-state"
import { lockUnplayed } from "@/lib/expansion-locks"
import { engineOptionKeys, getExpansions, getHistory, getPlayerStats, getStandings, getTable, getTables, getTournaments, getViewerTable } from "@/lib/game-activity"
import { expansionOption, languageOptions } from "@/lib/game-activity-props"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { getPlayCount } from "@/lib/play-counts"
import { boardHref } from "@/lib/table-door"
import { SITE_URL } from "@/site"

// The page of a game on the hub, where every card of the list leads. Every game's page is its game in the platform's Sanity project, a live game's included: the
// game's own project serves only once one enters the game. Its head (`GameHead`) has the game's background across the whole width of the page, the way back to the games at its top, then, at its foot, the game's logo in place of its name, the figures (the players, how long, how complex, from what age), the description, the categories and a row of controls: the
// three main buttons (to find a table, which starts a queue, to create one, which leads to the space below, and a picto that opens the rules),
// then, under them, the credits of the game, small and quiet (`GameCredits`: everybody credited on the game, by role, then its publishers and the year it came out, with BoardGameGeek's icon at the end of the line; the gallery of the game's pictures and clips is not drawn for now).
// Under it come, in this order: the visitor's three cards (`GamePlayerBar`: their rank with the points that are left to the next one and, under it, the games they played, their win rate and how long they have played; their recent games; their achievements as badges; a visitor who is not signed in, and a game to come, have none), the tables that are open on the left and a tall space on the right to play, the lobby the visitor is in or the space to open one (`GamePlay`: a table is opened, joined and started here, with the game's own routes, and the players
// then go to its board in the game's own site, `/<slug>/game/<code>`, another root layout, loaded whole; a game to come has it as the others do, with a button that does nothing and says "Coming soon" under its label, and no tables), the tournaments on the left and the leaderboard, which scrolls, on the right (`GameTournaments`, `GameLeaderboard`; a game to come has the tournaments alone), and the games the catalog finds similar to it, nine at most, as one row of cards that scrolls sideways (`ScrollRow`).
// None of what the bar, the open tables, the leaderboard and the tournaments show has a source yet (`lib/game-activity.ts`, whose types are already the rows of PLT-13's schema): their blocks say so. The visitor's own table is the exception, a row of the game's `games` table (PLT-106).
// Search engines: robots.txt does not cover `/game/<slug>` (it keeps crawlers out of `/*/game/`, the tables), so the page says itself
// whether it may be indexed, in its `robots` meta (`game.seo.indexable`: a live game follows the registry's flag, a game to come needs a
// description in its game in the Studio), and carries its JSON-LD only when it may. The rule and the metadata are `@pbgo/catalog/seo`.
// The page is found by the phrase "Play <name> online": it is its title, its heading (`GameHead`) and the start of its description, and a last line under the similar games, the same for every game, starts with it (`playLine`).

// The same page is the page of a table (`/game/<slug>/<code>`, `code` given): the link of a table that waits for players, which the game's table page sends to (`GamePage` of core). It is the page of the game with that table picked in its list, so that the
// visitor sees who sits at it and sits down (`GamePlay`, `linked`); it is not indexed and has no JSON-LD (`GameTablePage`).

/** The page of the game `slug` on the hub, or of its table `code`. Answers 404 for a game the catalog does not list, and for a table that does not exist or is over. */
export async function GamePageView({ slug, code = null, locale = "en" }: { slug: string; code?: string | null; locale?: PageLocale }) {
  const game = await getGamePage(slug, locale)
  if (!game) notFound()
  const t = GAME_PAGE_TEXTS[locale]
  const table = code === null ? null : normalizeCode(code)
  // Who is signed in is asked once per request (`getAccount` is cached): the lobby, the stats, the leaderboard's own row and the history are the visitor's
  const account = await getAccount()
  const viewerId = account?.id ?? null
  // The times on the page (the visitor's recent games, the tournaments) are written as the member chose; a visitor who is not signed in has no choice, and Automatic leaves each as the page writes it
  const timeFormat = account?.preferences.timeFormat ?? "auto"
  const seatsMax = playerRange(game.minPlayers, game.maxPlayers).max
  // A table can be opened where the game can be played: a live game, and, outside production, any game that has an engine (the template, a game under construction), as for its API
  const live = game.live || (process.env.VERCEL_ENV !== "production" && (await getPlayableGame(game.slug)) !== null)
  const [tables, seatedTable, standings, stats, history, tournaments, offered, ages, played, providers, openGames, playCount] = await Promise.all([
    getTables(game.slug, seatsMax),
    // Only a game that can be played has tables: the others have none, whoever asks
    live ? getViewerTable(game.slug, seatsMax, table) : null,
    getStandings(game.slug, viewerId),
    getPlayerStats(game.slug, viewerId),
    getHistory(game.slug, viewerId),
    getTournaments(game.slug),
    getExpansions(game.slug),
    // What the visitor has to do before they may play this game or choose one of its expansions, when they ask for an age (PLT-125); the server decides all the same when they ask
    ageStatesOfGame(game.slug, account),
    // Which of its expansions the engine plays: the others are in the catalog and cannot be played yet
    engineOptionKeys(game.slug),
    // What a guest who opens a table is offered to make an account with
    accountOffer(account),
    // A guest is known by the cookie of this game alone, so its page is where they are told of a game they have not finished; a member is told on every page (`PresenceBeat`)
    live && !account ? readGuestOpenGames(game.slug) : [],
    // How much the game has been played since it opened, for its head: a game to come has nothing to tell
    game.live ? getPlayCount(game.slug) : null,
  ])
  // A visitor whose table is in its ready check, or who follows the link of the game they play, is taken to its board. One who opens the page of the game while a game of theirs is not finished is told of it and chooses (`ResumePrompt`)
  if (seatedTable?.status === "playing" && (seatedTable.starting || seatedTable.code === table)) redirect(boardHref(game.slug, seatedTable.code))
  const viewerTable = seatedTable?.status === "playing" ? null : seatedTable
  // An expansion for adults that the visitor cannot choose carries a lock, and so does one that the engine does not play ("Coming soon"): its card says why
  const expansions = lockUnplayed(lockedExpansions(offered, ages), played)
  // What the public tables may ask of the visitor (PLT-21): their tier in this game (the lowest for a guest and for a player who never played it ranked) and the language they use. A table they do not meet is not one they can join
  const viewer: Viewer | null = live ? { tier: tierOf(stats?.rank), language: await visitorLanguage() } : null
  // The table of the link, when the visitor does not sit at it: the page shows it picked, with the way to sit down
  const linked = table !== null && viewerTable?.code !== table ? await getTable(game.slug, table, seatsMax) : null
  if (table !== null && viewerTable?.code !== table && !linked) notFound()

  // What the bar of the page on a phone needs, or the row that stands for it at the top of the head: the way back, the favourite and the menu of the game, and the bar at its foot, Play and the rules
  const menu = { slug: game.slug, name: game.name, live, refusal: ages.game?.refusal ?? null, rulebooks: game.rulebooks, publisherSites: game.publisherSites, bgg: game.bgg?.href ?? null, played: history.length > 0, signedIn: account !== null }

  // What the Play of that bar offers in its sheet: the kinds of play and what each lets the visitor choose
  const setup = {
    range: playerRange(game.minPlayers, game.maxPlayers),
    expansions: expansions.map((expansion) => expansionOption(expansion, locale)),
    helpers: game.helpers,
    modes: game.modes,
    languages: languageOptions(locale),
    rank: stats && { rank: stats.rank, progress: stats.rankProgress },
    seated: viewerTable !== null,
    providers,
  }

  // The page is as tall as the window: the consent banner floats over it and takes no room. It starts at the very top: the head's background is under the fixed navbar, and the head keeps its own text below it (`pt-navbar`)
  return (
    // The page in another language (`/fr/game/<slug>`) has its `lang` and `dir` from the layout of `intl/[lang]`, which wraps it
    <div className="flex min-h-svh flex-col">
      {game.seo.indexable && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(gameJsonLd(game.seo, SITE_URL)) }} />
      )}

      {/* The blacks and the greys of the platform take the hue of the game's background while its page is there (`--tint` of the theme): on the root, so that the bar, the menus and the windows over the page have it too. The root paints its black inline, before any stylesheet (`PlatformDocument`), so its background is said again over it. Two numbers of ours, nothing written by anybody */}
      {game.tint && <style>{`:root{--tint:${game.tint.strength};--tint-hue:${game.tint.hue};background-color:var(--background)!important}`}</style>}

      {openGames.length > 0 && <ResumePrompt games={openGames} />}
      <GamePhoneBar {...menu} />
      <GameFootBar {...menu} setup={setup} />
      <GameHead
        locale={locale}
        slug={game.slug}
        name={game.name}
        live={live}
        description={game.description}
        players={game.players}
        duration={game.duration}
        complexity={game.complexity}
        age={game.age}
        categories={game.categories}
        rulebooks={game.rulebooks}
        hero={game.hero}
        facts={game.facts}
        bgg={game.bgg}
        menu={menu}
        setup={setup}
        ageRefusal={ages.game?.refusal ?? null}
        signedIn={account !== null}
        played={playCount}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-gutter py-8 md:py-12">
        {/* Under the head, in this order: the visitor's cards, then the tables and the space to play (Custom in the menu of the head's Play opens a table there), then the tournaments and the leaderboard side by side. A game that is not live has the space and the tournaments: there is nothing to play, so no cards and no board. The credits are in the head */}
        <div className="flex flex-col gap-section">
          {live && stats && <GamePlayerBar slug={game.slug} stats={stats} recent={history} expansions={expansions} timeFormat={timeFormat} locale={locale} />}
          {/* On a narrow screen the tables come first */}
          <div className="max-lg:order-first">
            <GamePlay slug={game.slug} name={game.name} live={live} minPlayers={game.minPlayers} maxPlayers={game.maxPlayers} tables={tables} viewerTable={viewerTable} linked={linked} expansions={expansions} helpers={game.helpers} modes={game.modes} signedIn={account !== null} providers={providers} viewer={viewer} anchored locale={locale} />
          </div>
          {/* The public tables come and go as hosts open them and people sit down: the page asks for them again now and then, while it is in view */}
          {live && <LiveRefresh />}
          {live ? (
            <div className="grid gap-x-4 gap-y-section lg:grid-cols-3 lg:items-start">
              <div className="lg:col-span-2">
                <GameTournaments tournaments={tournaments} timeFormat={timeFormat} locale={locale} />
              </div>
              <GameLeaderboard standings={standings} locale={locale} />
            </div>
          ) : (
            <GameTournaments tournaments={tournaments} timeFormat={timeFormat} locale={locale} />
          )}
        </div>

        {game.related.length > 0 && (
          // The games the catalog recommends with this one: its family first (the related games and the base game of its game in the Studio, from either side), then the games that look like it, by their categories and by the players
          // that play both (`rankRelated`, docs/catalog.md), nine at most (`RELATED_MAX`). One row of cards, like the home's, that scrolls sideways, under the title "Similar games". Their cards carry no `data-game`: analytics counts the games opened from the home, not from here
          <ScrollRow title={t.similar} scrollLabels={{ back: HUB_TEXTS[locale].scroll.back(t.similar), forward: HUB_TEXTS[locale].scroll.forward(t.similar) }} className="mt-section">
            {game.related.map(({ slug, card }) => (
              // As backgrounds, not <img>s: Google picks a result's thumbnail among a page's pictures, and showed a similar game's cover beside this one (Time Bomb beside Trio)
              <GameCard key={slug} {...card} backdrop />
            ))}
          </ScrollRow>
        )}

        {/* The last line of the page, for search engines and for whoever reads it: it starts with the phrase the page is found by (`playLine`), is the same for every game, live or not, is centred and quiet: the size of the footer's text and a little dimmer than the credits. Nothing above it moves for it */}
        <p className="mx-auto mt-section max-w-2xl text-balance text-center text-sm text-foreground/60">{playLine({ name: game.name, players: game.seo.players, locale })}</p>
      </main>

      {/* 3rem more above the footer than the other pages give it (1rem on a phone, where the footer's row has no padding above it: 3rem with the main's own 2rem), so that its text is not close to the page's last line */}
      <SiteFooter className="mt-4 sm:mt-12" locale={locale} />
    </div>
  )
}
