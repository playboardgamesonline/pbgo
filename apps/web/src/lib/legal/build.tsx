import { Fragment, type ReactNode } from "react"
import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import {
  ACCOUNT_DELETION_GRACE_DAYS,
  FEEDBACK_RETENTION_MONTHS,
  FRIEND_REQUEST_RETENTION_DAYS,
  GROUP_IDLE_DAYS,
  INVITATION_RETENTION_DAYS,
  MESSAGE_RETENTION_DAYS,
  PRESENCE_RETENTION_DAYS,
  SEARCH_RETENTION_MONTHS,
  SHARE_PICTURE_RETENTION_DAYS,
  SIGNUP_NOTICE_RETENTION_DAYS,
  TABLE_RETENTION_DAYS,
  UNRANKED_SEAT_RETENTION_MONTHS,
} from "@pbgo/core/lib/retention"
import { Bullets, Consent, DocLink, Here, Lead, LegalTable, Mail, Out, P, Sub, type LegalDoc } from "@/components/legal-text"
import type { LegalLocale } from "@/lib/legal-pages"
import { PUBLISHER, SITE_NAME } from "@/site"

// The legal pages in the languages that are not English or French: the same sections, in the same order, with the same ids and the same tables as `privacy.en.tsx` and `terms.en.tsx`, built from the
// words of each language (`privacy.<lang>.ts`, `terms.<lang>.ts`). The words are plain strings with a few marks, read by `rich`, so a translation holds no markup of its own:
//   {site} the site's name · {publisher} the publisher's name, as a link · {n} a number given by the builder (a period of `@pbgo/core/lib/retention`)
//   [[mail]] the contact address · [[cookies|words]] a link to the cookies section · [[consent|words]] the link that reopens the cookie banner
//   [[privacy|words]] a link to the Privacy Policy · [[cnil|words]] a link to the CNIL · [[geoapify|words]] and [[osm|words]] the credits of the cities · **words** the lead words of a point
// A change to the English text is made here and in every language's words in the same pull request.

const LINKS = { cnil: "https://www.cnil.fr", geoapify: "https://www.geoapify.com/", osm: "https://www.openstreetmap.org/copyright" } as const

/** A sentence of a translation, its marks turned into the pieces of a legal page. */
export function rich(text: string, locale: LegalLocale, n?: number): ReactNode {
  const filled = text.replaceAll("{site}", SITE_NAME).replaceAll("{n}", n === undefined ? "" : String(n))
  const parts = filled.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\{publisher\})/g)
  return parts.map((part, index) => {
    if (part === "{publisher}") return <Out key={index} href={PUBLISHER.url}>{PUBLISHER.name}</Out>
    if (part.startsWith("**") && part.endsWith("**")) return <Lead key={index}>{part.slice(2, -2)}</Lead>
    const mark = /^\[\[([a-z]+)(?:\|([^\]]*))?\]\]$/.exec(part)
    if (!mark) return <Fragment key={index}>{part}</Fragment>
    const [, kind, words = ""] = mark
    if (kind === "mail") return <Mail key={index} />
    if (kind === "cookies") return <Here key={index} to="cookies">{words}</Here>
    if (kind === "consent") return <Consent key={index}>{words}</Consent>
    if (kind === "privacy") return <DocLink key={index} to="privacy" locale={locale}>{words}</DocLink>
    if (kind === "cnil" || kind === "geoapify" || kind === "osm") return <Out key={index} href={LINKS[kind]}>{words}</Out>
    throw new Error(`Unknown mark in a legal text: ${part}`)
  })
}

/** How a language writes a number of days or months: "7 días", "7 日". */
export type Units = { days: (n: number) => string; months: (n: number) => string }

/** A sentence with a number of days in it: `{n}` is replaced by "7 days" in the language. */
type Period = string

export type PrivacyWords = {
  title: string
  description: string
  intro: string
  whoWeAre: { title: string; text: string }
  collect: {
    title: string
    visit: [sub: string, text: string]
    play: [sub: string, text: string]
    search: readonly [string, string]
    account: { sub: string; items: readonly string[] }
    emails: [sub: string, text: string]
    feedback: [sub: string, text: string]
    stats: { sub: string; on: string; off: string }
  }
  why: {
    title: string
    intro: string
    /** The legal bases: `**words**` for the basis, then what it covers; the second holds `{n}` for the days a deleted account is kept. */
    service: string
    interest: Period
    /** The basis of consent, with the statistics (when they are on) and without. */
    consentWithStats: string
    consent: string
    outro: string
  }
  who: {
    title: string
    items: readonly string[]
    processors: string
    head: readonly [string, string, string]
    /** What each service does and where, in the order of the English table: Vercel, Supabase, Loops, Slack, PostHog, Google Drive, Sanity, Geoapify, the sign-in providers. */
    rows: readonly (readonly [string, string])[]
    providers: string
    noSale: string
  }
  cookies: {
    title: string
    intro: string
    needSub: string
    needText: string
    head: readonly [string, string]
    rows: readonly (readonly [string, string])[]
    choicesSub: string
    choicesText: string
    statsSub: string
    statsOn: string
    statsOff: string
    change: string
    browser: string
  }
  security: { title: string; text: string }
  howLong: {
    title: string
    head: readonly [string, string]
    /** Each row's label and period, in the order of the English table; a period with `{n}` is given the number of the code. */
    account: readonly [string, Period]
    table: readonly [string, Period]
    chat: readonly [string, string]
    unranked: readonly [string, Period]
    messages: string
    shares: string
    requests: string
    invitations: string
    groups: readonly [string, Period]
    presence: string
    searches: string
    feedback: readonly [string, Period]
    stats: readonly [string, string]
    signupNotice: string
    sessions: readonly [string, string]
  }
  deleting: { title: string; text: Period; rest: string }
  children: { title: string; text: string }
  rights: { title: string; text: string; consent: string; how: string; complain: string }
  transfers: { title: string; withStats: string; text: string }
  changes: { title: string; text: string }
  contact: { title: string; text: string }
}

/** The Privacy Policy in a language, from its words: the sections of `privacy.en.tsx`, in its order, with its ids. */
export function privacyDoc(locale: LegalLocale, t: PrivacyWords, units: Units, updated: string): LegalDoc {
  const r = (text: string, n?: number) => rich(text, locale, n)
  const days = (text: string, n: number) => text.replace("{n}", units.days(n))
  const months = (text: string, n: number) => text.replace("{n}", units.months(n))
  const services = ["Vercel", "Supabase", "Loops", "Slack", "PostHog", "Google Drive", "Sanity", "Geoapify", "BoardGameGeek", t.who.providers]
  const processors = services
    .map((name, index) => [name, ...t.who.rows[index]!] as const)
    .filter(([name]) => ANALYTICS_ENABLED || name !== "PostHog")
  const c = t.collect
  return {
    title: t.title,
    description: t.description.replaceAll("{site}", SITE_NAME),
    updated,
    draft: false,
    intro: <P>{r(t.intro)}</P>,
    sections: [
      { id: "who-we-are", title: t.whoWeAre.title, body: <P>{r(t.whoWeAre.text)}</P> },
      {
        id: "what-we-collect",
        title: c.title,
        body: (
          <>
            <Sub>{c.visit[0]}</Sub>
            <P>{r(c.visit[1])}</P>
            <Sub>{c.play[0]}</Sub>
            <P>{r(c.play[1])}</P>
            <Sub>{c.search[0]}</Sub>
            <P>{r(c.search[1])}</P>
            <Sub>{c.account.sub}</Sub>
            <Bullets items={c.account.items.map((item) => r(item))} />
            <Sub>{c.emails[0]}</Sub>
            <P>{r(c.emails[1])}</P>
            <Sub>{c.feedback[0]}</Sub>
            <P>{r(c.feedback[1])}</P>
            <Sub>{c.stats.sub}</Sub>
            <P>{r(ANALYTICS_ENABLED ? c.stats.on : c.stats.off)}</P>
          </>
        ),
      },
      {
        id: "why",
        title: t.why.title,
        body: (
          <>
            <P>{r(t.why.intro)}</P>
            <Bullets items={[r(t.why.service), r(days(t.why.interest, ACCOUNT_DELETION_GRACE_DAYS)), r(ANALYTICS_ENABLED ? t.why.consentWithStats : t.why.consent)]} />
            <P>{r(t.why.outro)}</P>
          </>
        ),
      },
      {
        id: "who-sees-it",
        title: t.who.title,
        body: (
          <>
            <Bullets items={t.who.items.map((item) => r(item))} />
            <P>{r(t.who.processors)}</P>
            <LegalTable head={t.who.head} rows={processors} />
            <P>{r(t.who.noSale)}</P>
          </>
        ),
      },
      {
        id: "cookies",
        title: t.cookies.title,
        body: (
          <>
            <P>{r(t.cookies.intro)}</P>
            <Sub>{t.cookies.needSub}</Sub>
            <P>{r(t.cookies.needText)}</P>
            <LegalTable head={t.cookies.head} rows={t.cookies.rows} />
            <Sub>{t.cookies.choicesSub}</Sub>
            <P>{r(t.cookies.choicesText)}</P>
            <Sub>{t.cookies.statsSub}</Sub>
            <P>{r(ANALYTICS_ENABLED ? t.cookies.statsOn : t.cookies.statsOff)}</P>
            <P>
              {ANALYTICS_ENABLED && <>{r(t.cookies.change)} </>}
              {r(t.cookies.browser)}
            </P>
          </>
        ),
      },
      { id: "security", title: t.security.title, body: <P>{r(t.security.text)}</P> },
      {
        id: "how-long",
        title: t.howLong.title,
        body: (
          <LegalTable
            head={t.howLong.head}
            rows={[
              [t.howLong.account[0], days(t.howLong.account[1], ACCOUNT_DELETION_GRACE_DAYS)],
              [t.howLong.table[0], days(t.howLong.table[1], TABLE_RETENTION_DAYS)],
              t.howLong.chat,
              [t.howLong.unranked[0], months(t.howLong.unranked[1], UNRANKED_SEAT_RETENTION_MONTHS)],
              [t.howLong.messages, units.days(MESSAGE_RETENTION_DAYS)],
              [t.howLong.shares, units.days(SHARE_PICTURE_RETENTION_DAYS)],
              [t.howLong.requests, units.days(FRIEND_REQUEST_RETENTION_DAYS)],
              [t.howLong.invitations, units.days(INVITATION_RETENTION_DAYS)],
              [t.howLong.groups[0], days(t.howLong.groups[1], GROUP_IDLE_DAYS)],
              [t.howLong.presence, units.days(PRESENCE_RETENTION_DAYS)],
              [t.howLong.searches, units.months(SEARCH_RETENTION_MONTHS)],
              [t.howLong.feedback[0], months(t.howLong.feedback[1], FEEDBACK_RETENTION_MONTHS)],
              ...(ANALYTICS_ENABLED ? [t.howLong.stats] : []),
              [t.howLong.signupNotice, units.days(SIGNUP_NOTICE_RETENTION_DAYS)],
              t.howLong.sessions,
            ]}
          />
        ),
      },
      {
        id: "deleting-your-account",
        title: t.deleting.title,
        body: (
          <>
            <P>{r(days(t.deleting.text, ACCOUNT_DELETION_GRACE_DAYS))}</P>
            <P>{r(t.deleting.rest)}</P>
          </>
        ),
      },
      { id: "children", title: t.children.title, body: <P>{r(t.children.text)}</P> },
      {
        id: "your-rights",
        title: t.rights.title,
        body: (
          <>
            <P>
              {r(t.rights.text)}
              {ANALYTICS_ENABLED && <> {r(t.rights.consent)}</>}
            </P>
            <P>{r(t.rights.how)}</P>
            <P>{r(t.rights.complain)}</P>
          </>
        ),
      },
      { id: "outside-the-eu", title: t.transfers.title, body: <P>{r(ANALYTICS_ENABLED ? t.transfers.withStats : t.transfers.text)}</P> },
      { id: "changes", title: t.changes.title, body: <P>{r(t.changes.text)}</P> },
      { id: "contact", title: t.contact.title, body: <P>{r(t.contact.text)}</P> },
    ],
  }
}

export type TermsWords = {
  title: string
  description: string
  intro: string
  service: { title: string; text: string; changes: string }
  who: { title: string; age: string; older: string }
  accounts: { title: string; text: string; names: string; mail: string }
  fair: { title: string; intro: string; items: readonly string[]; outro: string }
  games: { title: string; text: string; rights: string }
  ownership: { title: string; site: string; yours: string; cities: string }
  price: { title: string; text: string }
  responsibility: { title: string; text: string; rights: string }
  leaving: { title: string; text: Period }
  changes: { title: string; text: string }
  contact: { title: string; text: string }
}

/** The Terms of Use in a language, from its words: the sections of `terms.en.tsx`, in its order, with its ids. */
export function termsDoc(locale: LegalLocale, t: TermsWords, units: Units, updated: string): LegalDoc {
  const r = (text: string, n?: number) => rich(text, locale, n)
  return {
    title: t.title,
    description: t.description.replaceAll("{site}", SITE_NAME),
    updated,
    draft: false,
    intro: <P>{r(t.intro)}</P>,
    sections: [
      { id: "the-service", title: t.service.title, body: <><P>{r(t.service.text)}</P><P>{r(t.service.changes)}</P></> },
      { id: "who-can-use-it", title: t.who.title, body: <><P>{r(t.who.age)}</P><P>{r(t.who.older)}</P></> },
      { id: "accounts", title: t.accounts.title, body: <><P>{r(t.accounts.text)}</P><P>{r(t.accounts.names)}</P><P>{r(t.accounts.mail)}</P></> },
      {
        id: "playing-fair",
        title: t.fair.title,
        body: (
          <>
            <P>{r(t.fair.intro)}</P>
            <Bullets items={t.fair.items.map((item) => r(item))} />
            <P>{r(t.fair.outro)}</P>
          </>
        ),
      },
      { id: "the-games", title: t.games.title, body: <><P>{r(t.games.text)}</P><P>{r(t.games.rights)}</P></> },
      {
        id: "what-belongs-to-whom",
        title: t.ownership.title,
        body: (
          <>
            <P>{r(t.ownership.site.replaceAll("{owner}", PUBLISHER.name))}</P>
            <P>{r(t.ownership.yours)}</P>
            <P>{r(t.ownership.cities)}</P>
          </>
        ),
      },
      { id: "paid-plans", title: t.price.title, body: <P>{r(t.price.text)}</P> },
      { id: "responsibility", title: t.responsibility.title, body: <><P>{r(t.responsibility.text)}</P><P>{r(t.responsibility.rights)}</P></> },
      { id: "ending", title: t.leaving.title, body: <P>{r(t.leaving.text.replace("{n}", units.days(ACCOUNT_DELETION_GRACE_DAYS)))}</P> },
      { id: "changes", title: t.changes.title, body: <P>{r(t.changes.text)}</P> },
      { id: "contact", title: t.contact.title, body: <P>{r(t.contact.text)}</P> },
    ],
  }
}
