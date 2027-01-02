import { Badge } from "@pbgo/ui/platform/badge"
import { Card, CardContent } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { BarList } from "../../components/admin/figures"
import { PeriodContent } from "../../components/admin/motion"
import type { GameEntry } from "../../lib/binding"
import { bggPictureUrl, type SearchFind } from "../../lib/game-wishes"
import type { Period } from "../../lib/gamemaster-stats"
import { bggAvailable } from "../../server/bgg"
import { hiddenMembers } from "../../server/dashboard"
import { loadSearches, type WantedGame } from "../../server/game-wishes"
import { failed, PlatformFrame, Section, settle, Unavailable } from "./platform"

/** How many rows each list shows: what comes after was wanted or typed once. */
const ROWS = 50

/** What the words found, as the list writes it. */
const FOUND: Record<SearchFind, string> = { live: "Live", soon: "Coming soon", elsewhere: "On BGG", nothing: "Nothing" }

/** `/gamemaster/searches`: the games of BoardGameGeek that people would like to play here, and the words typed in the search of the hub, over a rolling period. */
export async function SearchesPage({ games, period }: { games: readonly GameEntry[]; period: Period }) {
  const at = new Date()
  const searches = await settle(() => loadSearches(new Date(at.getTime() - period.hours * 3600_000), hiddenMembers()))
  return (
    <PlatformFrame games={games} page="searches" period={{ current: period.key, fallback: "30d" }}>
      <div className="flex flex-col gap-6">
        {!bggAvailable() && <Unavailable title="BoardGameGeek is not connected" detail="BGG_API_TOKEN is not set on this deployment, so the search lists the platform's games alone. Run pnpm setup-env." />}
        <PeriodContent>
          {failed(searches) ? (
            <Unavailable title="The searches could not be read" detail={searches.error} />
          ) : (
            <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
              <Section title="Most wanted games" description="Not on the platform: who pressed “I'm interested” in the search, once a person.">
                <Card>
                  <CardContent>{searches.wanted.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nobody asked for a game in this period.</p> : <WantedTable games={searches.wanted.slice(0, ROWS)} />}</CardContent>
                </Card>
              </Section>
              <Section title="What people search" description="The words typed, how many times, and what they found.">
                <Card>
                  <CardContent>
                    <BarList empty="Nothing was searched in this period." rows={searches.terms.slice(0, ROWS).map(({ term, searches: value, found }) => ({ key: term, label: term, value, note: FOUND[found] }))} />
                  </CardContent>
                </Card>
              </Section>
            </div>
          )}
        </PeriodContent>
      </div>
    </PlatformFrame>
  )
}

function WantedTable({ games }: { games: readonly WantedGame[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Game</TableHead>
          <TableHead className="text-right">Members</TableHead>
          <TableHead className="text-right">Interested</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {games.map((game) => (
          <TableRow key={game.id}>
            <TableCell>
              <a href={`https://boardgamegeek.com/boardgame/${game.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3">
                <span className="flex aspect-4/3 w-14 shrink-0 overflow-hidden rounded-tile bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small picture, already at its size */}
                  <img src={bggPictureUrl(game.id)} alt="" loading="lazy" className="size-full object-cover" />
                </span>
                <span className="truncate">{game.name}</span>
                {game.year !== null && <Badge variant="outline">{game.year}</Badge>}
              </a>
            </TableCell>
            <TableCell className="text-right text-muted-foreground tabular-nums">{game.members}</TableCell>
            <TableCell className="text-right tabular-nums">{game.people}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
