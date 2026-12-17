import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { Bullets, Consent, DocLink, Lead, LegalTable, Mail, P, type LegalDoc } from "@/components/legal-text"
import { SITE_NAME } from "@/site"

/**
 * The Cookie Policy in English: everything the site writes on a device, one row a name. The rows are the code's (`player.ts`, `admin.ts`, `language-select.tsx`, `consent.ts`, `profile.ts`,
 * `sound.ts`, `folded-games.ts`, `matchmaking.ts`, the cookies of `@pbgo/accounts`, the display cookies among them: `display.ts`): a new cookie or storage key is added here (and in
 * `cookies.fr.tsx`) at the same time, or the page says less than the site does. The inventory behind it is `docs/legal.md`.
 */
export const COOKIES_EN: LegalDoc = {
  title: "Cookie Policy",
  description: `What ${SITE_NAME} keeps on your device, why and for how long, and what it measures.`,
  updated: "2026-12-17",
  draft: false,
  intro: (
    <P>
      This page lists what the site keeps on your device, why and for how long, and what it measures. Everything else about your data is in the{" "}
      <DocLink to="privacy" locale="en">
        Privacy Policy
      </DocLink>
      .
    </P>
  ),
  summary: [
    { title: "Nothing on arrival", text: "The site writes something only when you do what needs it, or when you answer the cookie banner." },
    { title: "No advertising", text: "No advertising cookies, no tracking across sites, nothing sold." },
    { title: "Statistics are your choice", text: "Without your yes, nothing is stored for statistics. You can change your answer at any time." },
  ],
  sections: [
    {
      id: "what-cookies-are",
      title: "What cookies are",
      body: (
        <P>
          A cookie is a small file that your browser keeps for a site. Local storage and session storage are similar spaces that only the site that wrote to them can read; session storage goes when
          you close the tab. We use the word &ldquo;cookies&rdquo; for all three.
        </P>
      ),
    },
    {
      id: "cookies-we-need",
      title: "Cookies the site needs",
      body: (
        <>
          <P>These make the site work. They need no consent and are written only when you do what needs them.</P>
          <LegalTable
            mono
            head={["Name", "What it is for", "How long"]}
            rows={[
              ["<game>_player", "Recognises you at your table so you can leave and come back (one per game, such as courtisans_player). Sent to this site only, unreadable by page scripts.", "30 days"],
              ["sb-…", "Keeps you signed in, and holds a sign-in or sign-up while it is under way. Written by Supabase, our sign-in service, on this site's domain.", "While you stay signed in, 400 days at most"],
              ["pbgo-steam-state", "Ties the way back from Steam to the browser that started the sign-in, so nobody else's link can sign you in.", "10 minutes"],
              ["pbgo_email_code", "Lets our server check the code we e-mail when you add an address to a Steam account. Holds the address and a scrambled proof, never the code.", "10 minutes"],
              ["pbgo-consent", "Your answer to the cookie banner and its date (local storage).", "13 months, then we ask again"],
              ["pbgo:queue", "Your search for a table, so reloading the page does not lose it (session storage).", "Until you close the tab"],
              ["gamemaster_session", "Opens the back office, for the person who runs the site. Visitors never get it.", "7 days"],
            ]}
          />
        </>
      ),
    },
    {
      id: "your-choices",
      title: "Your choices on this device",
      body: (
        <>
          <P>These remember what you chose, so the site looks and sounds the way you left it. If you have an account, it keeps your language and display choices too, so they follow you.</P>
          <LegalTable
            mono
            head={["Name", "What it is for", "How long"]}
            rows={[
              ["pbgo-locale", "Your language.", "1 year"],
              ["pbgo-motion", "Whether the site reduces its animations (no cookie with \"Match my device\").", "1 year"],
              ["pbgo-transparency", "Whether see-through surfaces are made solid (no cookie with \"Match my device\").", "1 year"],
              ["<game>:profile, :sound, :music, :volumes", "Your nickname and sound settings in a game (local storage).", "Until you clear your browser"],
              ["pbgo:aids-off", "The game helpers you switched off (local storage).", "Until you clear your browser"],
              ["pbgo:folded-games", "The games you folded in your friends' list (local storage).", "Until you clear your browser"],
              ["pbgo:closed-launches", "The new-game notices you closed (local storage).", "Until you clear your browser"],
              ["pbgo:session-rating", "When this device was last asked to rate a game, so the question stays rare. Never sent (local storage).", "Until you clear your browser"],
              ["pbgo:platform-survey", "When this device was last asked how you like the site, with how many games and days it counted. Never sent (local storage).", "Until you clear your browser"],
            ]}
          />
        </>
      ),
    },
    {
      id: "statistics",
      title: "Statistics",
      body: ANALYTICS_ENABLED ? (
        <>
          <P>We use PostHog, on its European cloud, to see how the site is used and fix what breaks. IP addresses are discarded.</P>
          <Bullets
            items={[
              <>
                <Lead>Whatever you choose</Lead>, we count what happens at tables (created, joined, started, finished) with a code made from your player cookie, never a nickname or a chat message; a
                few events such as a sign-in with a code used once; and the pages you visit, clicks, loading times and errors, without any identifier on your device. Table codes and the names in
                profile addresses are removed.
              </>,
              <>
                <Lead>If you accept</Lead>, PostHog also stores a random identifier in a cookie and in local storage (names starting with <span className="font-mono text-sm">ph_</span>), to know when
                the same browser comes back, and may record your visits as session replays to see where people get stuck. What you type, the chat and nicknames are masked, but a game board is recorded
                as it is drawn.
              </>,
              <>
                <Lead>If you refuse</Lead>, nothing is stored for statistics and nothing is recorded.
              </>,
            ]}
          />
          <P>The game boards also use Vercel Analytics, which is anonymous and sets no cookie.</P>
        </>
      ) : (
        <P>The game boards use Vercel Analytics for audience measurement. It is anonymous and sets no cookie.</P>
      ),
    },
    {
      id: "marketing",
      title: "Marketing",
      body: <P>The cookie banner has a marketing choice, off unless you switch it on. The site uses no marketing cookie today, so it changes nothing yet. We will ask you again before we use one.</P>,
    },
    {
      id: "changing-your-choice",
      title: "Changing your choice",
      body: (
        <P>
          {ANALYTICS_ENABLED && (
            <>
              Change your answer at any time with <Consent>this link</Consent> or from a game&apos;s settings menu.{" "}
            </>
          )}
          You can also delete cookies in your browser&apos;s settings; the site will then forget your choices on this device. Questions: <Mail />.
        </P>
      ),
    },
  ],
}
