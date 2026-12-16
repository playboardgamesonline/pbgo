import type { ReactNode } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ConsentLink } from "@pbgo/analytics/client"
import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { LEGAL_LEAD, LEGAL_LINK, LegalEntries, LegalPage, LegalSection, LegalText } from "@/components/legal-page"
import { CONTACT } from "@/site"

export const metadata: Metadata = { title: "Cookie Policy", alternates: { canonical: "/legal/cookies" } }

/**
 * Everything the site writes on a device, one entry for a name (`LegalEntries`): what it is, what it is for, how long it lasts and when it is written.
 * The entries are the code's (`player.ts`, `admin.ts`, `language-select.tsx`, `consent.ts`, `profile.ts`, `sound.ts`, `folded-games.ts`, `matchmaking.ts`,
 * `debug-controls.ts`, the cookies of `@pbgo/accounts`, the display cookies among them: `display.ts`): a new cookie or storage key is added here at the same time, or the page says less than the site
 * does. Everything else the site does with personal data is the Privacy Policy's, and the inventory behind both is `docs/legal.md`.
 */
const Stored = (props: { items: { name: string; text: ReactNode }[] }) => <LegalEntries mono {...props} />

/** What the site measures, in full: the cookie banner is a small card that says the essentials in one sentence and links here. */
const STATISTICS: ReactNode[] = [
  "We use PostHog, on its European cloud, to see how the site is used and to fix what breaks. IP addresses are discarded. Three kinds of counts run whatever you choose, and none stores anything on your device:",
  <>
    <span className={LEGAL_LEAD}>Game statistics.</span> When a table is created, joined, started or finished, or goes because nobody sits at it any more, the server counts it with the game, the number of players, the options, whether it is open to everyone and how long it lasted. Each count carries a code made from that game&apos;s
    player cookie (a one-way hash: the cookie&apos;s own value is never stored or sent on), so we can tell that someone came back to a game, but never a nickname or anything typed in the chat (a chat message is counted, never read).
  </>,
  <>
    <span className={LEGAL_LEAD}>Counts with no code.</span> A few counts carry no code of yours at all: a new random one is made for each and used once. They are a sign-in (which provider, and whether it made the account), a sign-out, the steps of an account deletion, feedback sent (its type, and whether it came with a
    screenshot or an address, never what it says) and a request that a game refused (which route, and the error code).
  </>,
  <>
    <span className={LEGAL_LEAD}>Visits.</span> The pages opened, clicks, loading times and errors are counted without any identifier kept in your browser: nothing links one page load to the next. So are a few actions, by name: the steps of signing in or signing up (how), a search or a filter on a
    list (how many, never what you typed), the buttons of a game&apos;s page, a game to come you ask for, how long you waited for a table if you left the page while searching, the tables you open from a list and the settings you change (which, never to what). Table codes are removed from the addresses, and so are the names in the addresses of profiles.
  </>,
  <>
    <span className={LEGAL_LEAD}>If you accept,</span> PostHog also stores a random identifier in a cookie and in your browser&apos;s local storage (their names start with <span className="font-mono text-sm">ph_</span>). It tells us when the same browser comes back, and at a
    table it is linked to your player identifier. Your visits may be recorded as session replays, to see where people get stuck: what you type in a field, the chat and nicknames are masked, but a game board is recorded as it is drawn, with the nicknames of its players. The game statistics of what you do at a table are then linked to that replay.
  </>,
  <>
    <span className={LEGAL_LEAD}>If you refuse,</span> nothing is stored for statistics and nothing is recorded. The counts above carry on.
  </>,
  <>
    You can change your choice at any time with{" "}
    <ConsentLink className={`cursor-pointer ${LEGAL_LINK}`}>this link</ConsentLink> or a game&apos;s settings menu.
  </>,
]

export default function CookiePolicy() {
  return (
    <LegalPage title="Cookie Policy" href="/legal/cookies">
      <LegalText>
        This page lists what the site keeps on your device, why, and for how long. A cookie is a small file that your browser keeps for a site; local storage is a similar space that only the site that wrote to it can read.
      </LegalText>
      <LegalText>
        Nothing is stored when you arrive. The site writes something only when you do what needs it (create or join a table, pick a language or a setting, sign in or create an account) or when you answer the cookie banner, and, once you are signed in, it keeps your language and motion cookies in step with your account. No advertising cookies, no tracking across sites, and nothing is sold or shared for
        advertising. The site does not use cookies to personalise what you see or to market anything to you.
      </LegalText>
      <LegalText>
        What else the site does with your personal data is in the{" "}
        <Link href="/legal/privacy" className={LEGAL_LINK}>
          Privacy Policy
        </Link>
        .
      </LegalText>

      <LegalSection id="essential" title="What the site needs" first>
        <Stored
          items={[
            {
              name: "<game>_player",
              text: "A random secret, one per game (courtisans_player, for example), that recognises you at your table so you can leave and come back. It is sent to this site only and page scripts cannot read it. The other people at your table see a code made from it, never the secret itself. Kept 30 days; written when you create or join a table.",
            },
            {
              name: "sb-…",
              text: "Keeps you signed in; a few more of the same family hold a sign-in or a sign-up while it is under way. Written by Supabase, our sign-in service, on this site's own domain, and only if you sign in or create an account. Kept while you stay signed in, 400 days at most.",
            },
            {
              name: "pbgo-steam-state",
              text: "A random value that ties the way back from Steam to the browser that started the sign-in, so that a link someone else started cannot sign you in as them. It is sent to this site only and page scripts cannot read it. Kept ten minutes at most; written when you choose Steam to sign in, and deleted when you come back from Steam.",
            },
            {
              name: "pbgo_email_code",
              text: "If your account has no e-mail address (you signed in with Steam) and you add one in your settings, this cookie lets our server check the code we e-mail you: it holds the address and a scrambled proof of the code, never the code itself. It is sent to this site only and page scripts cannot read it. Kept ten minutes at most, and deleted once the code is right.",
            },
            {
              name: "gamemaster_session",
              text: "For the people who run the site only: it opens the back office. Kept 7 days. Visitors never get it.",
            },
          ]}
        />
      </LegalSection>

      <LegalSection id="preferences" title="Choices kept on your device">
        <Stored
          items={[
            {
              name: "pbgo-locale",
              text: "A cookie that remembers your language. Kept one year; written when you choose a language and, if you have an account, when your account's language is applied to this device (when you sign in, and when you open the site after changing it on another device). Your account keeps your language too, so that it follows you from one device to the next.",
            },
            {
              name: "pbgo-motion",
              text: "A cookie that remembers whether you asked the site to reduce its animations, or to keep them whatever your device says (the \"Reduce motion\" setting). Kept one year; written when you choose it in your settings and, if you have an account, when your account's choice is applied to this device. With \"Match my device\" there is no cookie. Your account keeps the choice too, so that it follows you from one device to the next.",
            },
            {
              name: "pbgo-transparency",
              text: "A cookie that remembers whether you asked the site to make its see-through surfaces solid, or to keep them whatever your device says (the \"Reduce transparency\" setting). Kept one year; written when you choose it in your settings and, if you have an account, when your account's choice is applied to this device. With \"Match my device\" there is no cookie. Your account keeps the choice too, so that it follows you from one device to the next.",
            },
            {
              name: "pbgo-consent",
              text: "Local storage. Your answers to the cookie banner (analytics, marketing) and their date. We ask again after 13 months, and when a new kind of cookie comes in.",
            },
            {
              name: "<game>:profile, <game>:sound, <game>:music, <game>:volumes",
              text: "Local storage. Your nickname and your sound settings in that game. They stay until you clear your browser's data.",
            },
            {
              name: "pbgo:aids-off",
              text: "Local storage. The helpers of the games that you switched off for yourself (the power of a card above your hand, the notes on the cards…), so that a game's screen follows your choice. Written when you switch one off, in a game's menu or in your settings, and, if you have an account, when your account's choice is applied to this device. It stays until you clear your browser's data; your account keeps the choice too, so that it follows you from one device to the next.",
            },
            {
              name: "pbgo:session-rating",
              text: "Local storage. When this device was last asked to rate a game at the end of a game, and for each game when it was asked and whether it was left unanswered, so that the question comes rarely and stops coming if you never answer it. Nothing in it is sent. It stays until you clear your browser's data.",
            },
            {
              name: "pbgo:platform-survey",
              text: "Local storage, when you are signed in. How many games this device finished at a seat and on how many days it opened the site, the last of them, and when it last asked you how you like the site and whether you answered, so that the question comes only after you have played, rarely, and stops if you never answer it. Nothing in it is sent. It stays until you clear your browser's data.",
            },
            {
              name: "pbgo:folded-games",
              text: "Local storage. The games you folded in your friends' list, when you are signed in. It stays until you clear your browser's data.",
            },
            {
              name: "pbgo:closed-launches",
              text: "Local storage. The new games whose notice you closed (their names in the site's addresses, like \"root\"), so that it does not come back on this device. It stays until you clear your browser's data.",
            },
            {
              name: "pbgo:queue",
              text: "Session storage. The games you asked to look for a table of, whether you want a ranked or a normal one, how you want the tables of each game to be played (the speed, the expansions and the most players at a table), since when, and the tables the search sat you at (the game, the table's code and how many are seated), so that reloading the page does not lose your search. It goes when you close the tab.",
            },
          ]}
        />
      </LegalSection>

      <LegalSection id="statistics" title="Statistics">
        {ANALYTICS_ENABLED && STATISTICS.map((paragraph, i) => <LegalText key={i}>{paragraph}</LegalText>)}
        <LegalText>The pages of the games also use Vercel Analytics for audience measurement. It is anonymous and sets no cookie.</LegalText>
      </LegalSection>

      <LegalSection id="marketing" title="Marketing">
        <LegalText>
          The cookie banner has a marketing choice, off unless you switch it on. The site uses no marketing cookie today, so the switch changes nothing yet. We will ask you again before we use one.
        </LegalText>
      </LegalSection>

      <LegalSection title="Contact">
        <LegalText>
          Questions about your data:{" "}
          <a className={LEGAL_LINK} href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
        </LegalText>
      </LegalSection>
    </LegalPage>
  )
}
