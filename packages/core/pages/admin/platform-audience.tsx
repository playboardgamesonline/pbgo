import { isPronouns, pronounsLabel } from "@pbgo/accounts"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { BarList } from "../../components/admin/figures"
import { Fill, PeriodContent, PeriodPicker, PeriodScope } from "../../components/admin/motion"
import { StatTile } from "../../components/admin/stat-tile"
import { type Count, type MembersAudience, membersAudience, type PlayersAudience, playersAudience, sourcesOf, topOf } from "../../lib/audience"
import { GAMEMASTER_PATH } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { type Period, PERIODS, percent } from "../../lib/gamemaster-stats"
import { countryName } from "../../lib/local-hours"
import { loadMembersAudience } from "../../server/audience"
import { hiddenMembers } from "../../server/dashboard"
import { loadEntryPages, loadInsights, loadPlayerDirectory, posthogConfigured } from "../../server/posthog"
import { EntrySection } from "./platform-insights"
import { failed, NUM, PlatformFrame, POSTHOG_MISSING, Section, settle, Unavailable } from "./platform"

/*
 * `/gamemaster/audience`: who the players are as a whole, in counts and never by name (their list is the Players page). The players
 * since the analytics began, then what the members say of themselves and keep private, then the visitors of a period.
 */

const languages = new Intl.DisplayNames("en", { type: "language" })
const languageName = (code: string) => (code === "en" ? "English (US)" : code === "en-GB" ? "English (UK)" : (languages.of(code) ?? code))
const SIGN_IN: Record<string, string> = { email: "E-mail address", google: "Google", discord: "Discord", steam: "Steam" }
const FILLED: Record<MembersAudience["filled"][number]["key"], string> = { pronouns: "Pronouns", country: "Country", languages: "Languages spoken", favorites: "Favourite games", bio: "Bio" }
const LIST = 10

export async function AudiencePage({ games, period }: { games: readonly GameEntry[]; period: Period }) {
  const connected = posthogConfigured()
  const [directory, members, insights, entries] = await Promise.all([
    connected ? settle(() => loadPlayerDirectory(hiddenMembers())) : null,
    settle(loadMembersAudience),
    // The visitors alone are drawn: one bucket stands for the chart the dashboard makes
    connected ? settle(() => loadInsights(period.hours, period.hours * 3600, 1)) : null,
    connected ? settle(() => loadEntryPages(period.hours)) : null,
  ])
  const players = directory && !failed(directory) ? playersAudience(directory) : null
  const crowd = failed(members) ? null : membersAudience(members)
  const sources = sourcesOf(insights && !failed(insights) ? insights.sources : [])
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const base = `${GAMEMASTER_PATH}/audience`
  return (
    <PlatformFrame games={games} page="audience">
      <PeriodScope>
        <div className="flex flex-col gap-8">
          {!connected && <Unavailable title="PostHog is not connected" detail={POSTHOG_MISSING} />}
          {directory && failed(directory) && <Unavailable title="PostHog could not be read: no countries and no sources of the players" detail={directory.error} />}
          <Head players={players} members={crowd} />
          {players && <PlayersSection players={players} />}
          {failed(members) ? <Unavailable title="The database could not be read" detail={members.error} /> : crowd && <MembersSection members={crowd} />}
          {insights && (
            <Section
              title="Visitors"
              description="Everybody who opened the site, players or not, from PostHog"
              actions={<PeriodPicker current={period.key} options={PERIODS.map((p) => ({ key: p.key, label: p.label, href: p.key === "30d" ? base : `${base}?period=${p.key}` }))} />}
            >
              <PeriodContent className="flex flex-col gap-4">
                {failed(insights) ? (
                  <Unavailable title="PostHog could not be read" detail={insights.error} />
                ) : (
                  <>
                    <EntrySection entries={entries} countries={insights.countries} names={names} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <ListCard title="Where visitors come from" description={`The site that sent each one the first time, known for ${of(sources.known, insights.visitors.value)}, who accepted the cookies`} rows={sources.counts} empty="No visitor." />
                      <ListCard title="What visitors use" description={`Kind of device, ${period.long.toLowerCase()}`} rows={insights.devices.map((r) => ({ key: r.label, people: r.people }))} empty="No visitor." />
                    </div>
                  </>
                )}
              </PeriodContent>
            </Section>
          )}
        </div>
      </PeriodScope>
    </PlatformFrame>
  )
}

const of = (part: number, whole: number) => `${NUM.format(part)} of ${NUM.format(whole)}`

function Head({ players, members }: { players: PlayersAudience | null; members: MembersAudience | null }) {
  const share = (part: number) => (members ? percent(part, members.members) : null)
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile label="Countries" value={players?.countries.counts.length ?? null} hint={players ? `Known for ${of(players.countries.known, players.players)} players` : "PostHog could not be read"} />
      <StatTile label="Have an account" value={players ? percent(players.members, players.players) : null} format="percent" hint={players ? `${of(players.members, players.players)} players` : "PostHog could not be read"} />
      <StatTile label="Members who played" value={members ? share(members.played) : null} format="percent" hint={members ? `${of(members.played, members.members)} members` : undefined} />
      <StatTile label="Something kept private" value={members ? share(members.privateAny) : null} format="percent" hint={members ? `${of(members.privateAny, members.members)} members` : undefined} />
    </div>
  )
}

function PlayersSection({ players }: { players: PlayersAudience }) {
  const known = (n: number) => `known for ${of(n, players.players)}`
  return (
    <Section title="Players" description="Everybody who sat at a table since November 2026, members and guests. What is known of them comes from those who accepted the cookies.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ListCard title="Where they are" description={`Country of their latest visit, ${known(players.countries.known)}`} rows={players.countries.counts} label={countryName} empty="No country is known." source />
        <ListCard title="Where they come from" description={`The site that sent them the first time, ${known(players.sources.known)}. Direct is an address typed or a link in a messaging app.`} rows={players.sources.counts} empty="No source is known." source />
        <ListCard title="What they play on" description={`The device of their first visit, ${known(players.devices.known)}`} rows={players.devices.counts} empty="No device is known." source />
      </div>
    </Section>
  )
}

function MembersSection({ members: m }: { members: MembersAudience }) {
  const choices = [
    { key: "either", label: "Profile or activity private", people: m.privateAny },
    { key: "profile", label: "Private profile", people: m.privateProfile },
    { key: "activity", label: "Private activity", people: m.privateActivity },
  ]
  const life = [
    { key: "played", label: "Finished a game", people: m.played },
    { key: "friends", label: "Have a friend on the site", people: m.withFriends },
    { key: "newsletter", label: "Get the newsletter", people: m.newsletter },
  ]
  const said = (n: number) => `Of the ${NUM.format(n)} ${n === 1 ? "member" : "members"} who say it`
  return (
    <Section title="Members" description={`The ${NUM.format(m.members)} accounts, from what they say of themselves and what they chose in their settings`}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ShareCard title="Privacy" description="What they keep from the others, a choice of their settings" rows={choices} whole={m.members} />
        <ShareCard title="What they fill in on their profile" description={`${NUM.format(m.empty)} filled in nothing yet`} rows={m.filled.map((f) => ({ ...f, label: FILLED[f.key] }))} whole={m.members} />
        <ShareCard title="What they do" description="Since they signed up" rows={life} whole={m.members} />
        <ListCard title="Pronouns" description={said(m.pronouns.known)} rows={m.pronouns.counts} label={(p) => (isPronouns(p) ? pronounsLabel(p) : p)} empty="Nobody says theirs yet." />
        <ListCard title="Languages they speak" description={`${said(m.languages.known)}, one can speak several`} rows={m.languages.counts} label={languageName} empty="Nobody says theirs yet." shares={false} />
        <ListCard title="Country on their profile" description={said(m.countries.known)} rows={m.countries.counts} label={countryName} empty="Nobody says theirs yet." />
        <ListCard title="Language of the site" description={`Set for ${of(m.siteLanguages.known, m.members)}; English (US) is the one by default`} rows={m.siteLanguages.counts} label={languageName} empty="No language is known." />
        <ListCard title="How they sign in" description="One can have several ways in" rows={m.signIn.counts} label={(p) => SIGN_IN[p] ?? p} empty="No member yet." shares={false} />
      </div>
    </Section>
  )
}

/** Shares of one whole that do not add up to it, each with its own bar. */
function ShareCard({ title, description, rows, whole }: { title: string; description: string; rows: { key: string; label: string; people: number }[]; whole: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4 text-sm">
          {rows.map((r) => (
            <li key={r.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span>{r.label}</span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="text-xs text-muted-foreground">{NUM.format(r.people)}</span>
                  <span className="w-9 text-right">{whole ? `${percent(r.people, whole)}%` : "—"}</span>
                </span>
              </div>
              <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                <Fill className="h-full rounded-full bg-primary" percent={whole ? (r.people / whole) * 100 : 0} />
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function ListCard({ title, description, rows, label = (key) => key, empty, source = false, shares = true }: { title: string; description: string; rows: readonly Count[]; label?: (key: string) => string; empty: string; source?: boolean; shares?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {source && (
          <CardAction>
            <span className="text-xs text-muted-foreground">PostHog</span>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <BarList rows={topOf(rows, LIST).map((r) => ({ key: r.key, label: r.key === "other" ? "Others" : label(r.key), value: r.people }))} empty={empty} shares={shares} />
      </CardContent>
    </Card>
  )
}
