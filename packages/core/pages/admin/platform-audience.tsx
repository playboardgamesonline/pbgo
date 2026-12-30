import { isPronouns, pronounsLabel } from "@pbgo/accounts"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { DeviceIcon, SignInIcon, SourceIcon } from "../../components/admin/audience-icons"
import { Donut } from "../../components/admin/donut"
import { BarList } from "../../components/admin/figures"
import { Flag, LanguageMark } from "../../components/admin/flag"
import { Fill, PeriodContent, PeriodPicker, PeriodScope } from "../../components/admin/motion"
import { StatTile } from "../../components/admin/stat-tile"
import { WorldMap } from "../../components/admin/world-map"
import { type Count, DONUT_PARTS, type MembersAudience, membersAudience, type PlayersAudience, playersAudience, sourcesOf, topOf } from "../../lib/audience"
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
/** The rows of the list beside the map, and of the lists that stand by themselves */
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
                    <div className="grid gap-4 xl:grid-cols-2">
                      <DonutCard title="Where visitors come from" description={`The first time, known for ${of(sources.known, insights.visitors.value)}, who accepted the cookies`} rows={sources.counts} icon={(k) => <SourceIcon source={k} />} empty="No visitor." source />
                      <DonutCard title="What visitors use" description={`Kind of device, ${period.long.toLowerCase()}`} rows={insights.devices.map((r) => ({ key: r.label, people: r.people }))} icon={(k) => <DeviceIcon device={k} />} empty="No visitor." source />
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
  const unread = "PostHog could not be read"
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatTile label="Players" value={players?.players ?? null} hint={players ? `${percent(players.members, players.players)}% have an account` : unread} />
      <StatTile label="Countries" value={players?.countries.counts.length ?? null} hint={players ? `Known for ${of(players.countries.known, players.players)}` : unread} />
      <StatTile label="Members" value={members?.members ?? null} hint={members ? `${percent(members.played, members.members)}% finished a game` : undefined} />
      <StatTile label="Keep something private" value={members ? percent(members.privateAny, members.members) : null} format="percent" hint={members ? `${of(members.privateAny, members.members)} members` : undefined} />
    </div>
  )
}

function PlayersSection({ players }: { players: PlayersAudience }) {
  const known = (n: number) => `known for ${of(n, players.players)}`
  return (
    <Section title="Players" description="Everybody who sat at a table since November 2026, members and guests. What is known of them comes from those who accepted the cookies.">
      <Card>
        <CardHeader>
          <CardTitle>Where they are</CardTitle>
          <CardDescription>Country of their latest visit, {known(players.countries.known)}</CardDescription>
          <Source />
        </CardHeader>
        <CardContent className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-3">
          <WorldMap counts={players.countries.counts} className="lg:col-span-2" />
          <CountryBars rows={players.countries.counts} empty="No country is known." />
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <DonutCard title="Where they come from" description={`The site that sent them first, ${known(players.sources.known)}. Direct is an address typed or a link in a messaging app.`} rows={players.sources.counts} icon={(k) => <SourceIcon source={k} />} empty="No source is known." source />
        <DonutCard title="What they play on" description={`The device of their first visit, ${known(players.devices.known)}`} rows={players.devices.counts} icon={(k) => <DeviceIcon device={k} />} empty="No device is known." source />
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
      <div className="grid gap-4 xl:grid-cols-2">
        <DonutCard title="Pronouns" description={said(m.pronouns.known)} rows={m.pronouns.counts} label={(p) => (isPronouns(p) ? pronounsLabel(p) : p)} empty="Nobody says theirs yet." />
        <DonutCard title="Language of the site" description={`Set for ${of(m.siteLanguages.known, m.members)}; English (US) by default`} rows={m.siteLanguages.counts} label={languageName} icon={(k) => <LanguageMark language={k} />} empty="No language is known." />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ShareCard title="How they sign in" description="One can have several ways in" rows={m.signIn.counts.map((c) => ({ ...c, label: SIGN_IN[c.key] ?? c.key, icon: <SignInIcon provider={c.key} /> }))} whole={m.members} />
        <ShareCard title="Privacy" description="What they keep from the others" rows={choices} whole={m.members} />
        <ShareCard title="What they do" description="Since they signed up" rows={life} whole={m.members} />
        <ShareCard title="What they fill in on their profile" description={`${NUM.format(m.empty)} filled in nothing yet`} rows={m.filled.map((f) => ({ ...f, label: FILLED[f.key] }))} whole={m.members} />
        <Card>
          <CardHeader>
            <CardTitle>Languages they speak</CardTitle>
            <CardDescription>{said(m.languages.known)}, one can speak several</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList rows={topOf(m.languages.counts, LIST).map((r) => ({ key: r.key, label: r.key === "other" ? "Others" : <Named icon={<LanguageMark language={r.key} />}>{languageName(r.key)}</Named>, value: r.people, rest: r.key === "other" }))} fill={BAR} empty="Nobody says theirs yet." shares={false} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Country on their profile</CardTitle>
            <CardDescription>{said(m.countries.known)}</CardDescription>
          </CardHeader>
          <CardContent>
            <CountryBars rows={m.countries.counts} empty="Nobody says theirs yet." />
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}

/** The ground of the bars of a list: the one hue of a measure, light enough for the text on it */
const BAR = "bg-series-1/25"

const Source = () => (
  <CardAction>
    <span className="text-xs text-muted-foreground">PostHog</span>
  </CardAction>
)

const Named = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    {icon}
    <span className="truncate">{children}</span>
  </span>
)

/** The countries with their flags, the most people first. */
function CountryBars({ rows, empty }: { rows: readonly Count[]; empty: string }) {
  return <BarList rows={topOf(rows, LIST).map((r) => ({ key: r.key, label: r.key === "other" ? "Other countries" : <Named icon={<Flag country={r.key} />}>{countryName(r.key)}</Named>, value: r.people, rest: r.key === "other" }))} fill={BAR} empty={empty} />
}

/** How a whole is split: the largest parts and the others together. For counts where each person is in one part only. */
function DonutCard({ title, description, rows, label = (key) => key, icon, empty, source = false }: { title: string; description: string; rows: readonly Count[]; label?: (key: string) => string; icon?: (key: string) => React.ReactNode; empty: string; source?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {source && <Source />}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center">
        <Donut parts={topOf(rows, DONUT_PARTS + 1).map((r) => (r.key === "other" ? { key: r.key, label: "Others", value: r.people, rest: true } : { key: r.key, label: label(r.key), value: r.people, icon: icon?.(r.key) }))} empty={empty} />
      </CardContent>
    </Card>
  )
}

/** Shares of one whole that do not add up to it, each with its own bar. */
function ShareCard({ title, description, rows, whole }: { title: string; description: string; rows: { key: string; label: string; people: number; icon?: React.ReactNode }[]; whole: number }) {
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
                <span className="flex items-center gap-2.5">
                  {r.icon}
                  {r.label}
                </span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="text-xs text-muted-foreground">{NUM.format(r.people)}</span>
                  <span className="w-9 text-right">{whole ? `${percent(r.people, whole)}%` : "—"}</span>
                </span>
              </div>
              <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                <Fill className="h-full rounded-full bg-series-1" percent={whole ? (r.people / whole) * 100 : 0} />
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
