import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import {
  ABANDONED_TABLE_HOURS,
  ACCOUNT_DELETION_GRACE_DAYS,
  FEEDBACK_RETENTION_MONTHS,
  FINISHED_STATE_RETENTION_HOURS,
  FRIEND_REQUEST_RETENTION_DAYS,
  GROUP_IDLE_DAYS,
  INVITATION_RETENTION_DAYS,
  MESSAGE_RETENTION_DAYS,
  PRESENCE_RETENTION_DAYS,
  TABLE_RETENTION_DAYS,
  UNRANKED_SEAT_RETENTION_MONTHS,
} from "@pbgo/core/lib/retention"
import { Bullets, Consent, Here, Lead, LegalTable, Mail, Out, P, Sub, type LegalDoc } from "@/components/legal-text"
import { PUBLISHER, SITE_NAME } from "@/site"

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`

/**
 * The Privacy Policy in English. Every line is the code's, and the inventory of `docs/legal.md` says where: a new field that holds personal data, a new recipient or a new tracker is added here
 * (and in `privacy.fr.tsx`) in the same pull request. The periods are the constants of `@pbgo/core/lib/retention`, the ones the nightly clean-up reads, so the text and the job cannot drift. What
 * the site keeps on a device is its `cookies` section (the former Cookie Policy). "What we collect" and "Cookies" say what is collected, never which service does it (the owner's rule, 2026-12-17):
 * the services are named once, in "Who sees it". The statistics parts follow `ANALYTICS_ENABLED`.
 */
export const PRIVACY_EN: LegalDoc = {
  title: "Privacy Policy",
  description: `What personal data ${SITE_NAME} collects, why, who sees it, how long it is kept and what you can do about it.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      This policy explains what personal data {SITE_NAME} collects when you use the site, why, who sees it, how long we keep it and what you can do about it. What the site keeps on your device is under{" "}
      <Here to="cookies">Cookies</Here>.
    </P>
  ),
  sections: [
    {
      id: "who-we-are",
      title: "Who are we?",
      tldr: "We run the site and answer for what happens to your data.",
      body: (
        <P>
          {SITE_NAME} is published by <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>, who decides why and how the data described here is used. For any question or request about your data, write
          to <Mail />.
        </P>
      ),
    },
    {
      id: "what-we-collect",
      title: "What do we collect?",
      tldr: "What it takes to play: a name at a table, and a little more if you make an account.",
      body: (
        <>
          <Sub>When you visit</Sub>
          <P>
            Like any website, our host receives your IP address, your browser and device type, the page you ask for and the time, to send you the page and block abuse. The pictures and videos of the
            games are loaded from the service that stores them, which receives your IP address in the same way. Nothing is stored on your device when you arrive.
          </P>

          <Sub>When you play</Sub>
          <Bullets
            items={[
              <>
                <Lead>A player identifier.</Lead> A cookie holds a random secret for each game, for 30 days. What the tables use is a code made from it with a one-way hash: it recognises you at your
                table so you can leave and come back, and it does not name you.
              </>,
              <>
                <Lead>Your name at the table.</Lead> As a guest, the nickname you type (20 characters at most). With an account, your username, your tag (the four digits after it, as in Alex#0042)
                and the address of your picture.
              </>,
              <>
                <Lead>The table.</Lead> Its code, who sits at it, its options and settings, the state of the game (the cards, and in some games what players write or draw), the moves played, a log of
                what happened and when each player was last seen.
              </>,
              <>
                <Lead>The result of a game.</Lead> The game, when it ended, how long it lasted, its options, and for each seat the place, the score and how it ended, with the name and picture the
                seat showed. A member&apos;s seat is linked to their account; a guest&apos;s seat is linked to no one.
              </>,
              <>
                <Lead>The chat.</Lead> Messages and reactions go through our server to the players at the table. They are not stored.
              </>,
            ]}
          />

          <Sub>When you have an account</Sub>
          <Bullets
            items={[
              <>
                <Lead>Sign-in.</Lead> With Google or Discord, they give us an identifier, your e-mail address, your name and your picture. With Steam, the number of your Steam account and the name and
                picture of your profile (Steam gives no address, so we make up one that cannot receive e-mail). With an e-mail account, your address, a scrambled form of your password and a display
                name if you give one. We never see your password at a provider. You can also link Twitch, which does not sign you in.
              </>,
              <>
                <Lead>Your profile.</Lead> A public page with your username and tag, your picture, the month you joined and your level, plus what you choose to add (pronouns, a location, up to five
                favourite games, a short bio, the languages you speak). Unless you hide your game history, it also shows your ranks, your figures and your last ten games. Search engines are asked not
                to list it. To find a city, our server sends the letters you type to a map service, which never learns who you are.
              </>,
              <>
                <Lead>Your settings.</Lead> Your language, your display and notification choices, the helpers you switched off and, if you give them, your country or region (private) and your date of
                birth.
              </>,
              <>
                <Lead>Your date of birth.</Lead> Only asked for to play a game or an expansion that has an age limit. You give it once and we take your word for it. It is kept apart, read only by our
                server, and never shown to other players. A date under 13 is refused.
              </>,
              <>
                <Lead>Security.</Lead> Your sessions and a log of sign-ins with your IP address, kept by our sign-in service. If you turn on two-step sign-in, it keeps the secret of your authenticator
                app; we never see its codes.
              </>,
              <>
                <Lead>Your games.</Lead> Your totals in each game (games, wins, time played), your experience and level, and for ranked games your rank points and a hidden rating that is never shown
                or sent to your browser. The best players of a game are listed on its page.
              </>,
              <>
                <Lead>Being online.</Lead> While a tab of the site is open and in view, the time you were last seen, so that the site can count the players online and show your friends that you are
                there.
              </>,
            ]}
          />

          <Sub>Friends, messages and groups</Sub>
          <P>
            We keep who your friends are and since when, the requests that wait, and the members you block. Your messages to a friend are stored with when they were written and read: only the two of
            you see them, but they are not end-to-end encrypted, so our servers can read them to deliver them. We do not read them otherwise or use them for statistics. For a group, we keep who leads
            it and who is in it, and for an invitation, who sent it to whom, for what and what became of it.
          </P>

          <Sub>E-mails</Sub>
          <P>
            We e-mail you what your account needs: the code that confirms your address, the link that reopens a closed account, a friend request (you can turn these off) and, if you ask for it when you report a bug, one e-mail the day it is fixed. With your consent only: the
            newsletter, and one e-mail when a game you asked for goes live. For these we keep when and where you agreed, and the words you agreed to. Without an account, you can leave your address for a
            game to come: our e-mail provider keeps it, asks you to confirm it first, and every e-mail has a link to unsubscribe.
          </P>

          <Sub>Feedback and surveys</Sub>
          <P>
            The feedback button sends us your message and, if you add them, an e-mail address and a screenshot, with the page you were on, your table, your nickname, your browser and a fingerprint of
            your IP address that only limits how many messages one person can send. Now and then you may be asked to rate a game or how you like the site: your answer and comment go to our statistics
            service.
          </P>

          <Sub>Statistics</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              To see how the site is used and fix what breaks, we count what happens at tables (with your player identifier and the name you play under), a few events with a one-time code, and the
              pages you visit, clicks, loading times and errors, without any identifier and with IP addresses discarded. Only if you accept do we keep an identifier on your device and record visits,
              with what you type masked. The details are under <Here to="cookies">Cookies</Here>.
            </P>
          ) : (
            <P>The game boards count visits without a cookie and without keeping an identifier.</P>
          )}
        </>
      ),
    },
    {
      id: "why",
      title: "How do we use your data?",
      tldr: "To run the site and keep it safe. Statistics and e-mails only if you agree.",
      body: (
        <>
          <P>The law asks for a reason for each use of personal data. Ours are:</P>
          <Bullets
            items={[
              <>
                <Lead>To give you the service</Lead>: seating you at a table, signing you in, keeping your settings, your games and your rank, and checking your age where a game asks for it.
              </>,
              <>
                <Lead>Our legitimate interest</Lead> in a safe site that works: limiting requests, blocking abuse, technical logs, feedback, counting what happens at tables to fix the games, and keeping a
                deleted account for {days(ACCOUNT_DELETION_GRACE_DAYS)} in case you change your mind. You can object to these.
              </>,
              <>
                <Lead>Your consent</Lead> for {ANALYTICS_ENABLED ? "the statistics identifier and session replays, " : ""}the newsletter, the e-mail about a game you asked for and the country or region you
                record. You can withdraw it at any time.
              </>,
            ]}
          />
          <P>
            You need to give the data of an account to have one, and your date of birth only to play a game that asks for it. We make no automated decision that has legal or similar effects on you.
          </P>
        </>
      ),
    },
    {
      id: "who-sees-it",
      title: "Who sees your data?",
      tldr: "The players at your table, visitors of your public profile, and the few services that run the site. Nothing is sold.",
      body: (
        <>
          <Bullets
            items={[
              <>
                <Lead>The players at your table</Lead> see your name, your picture and your chat messages.
              </>,
              <>
                <Lead>Every visitor</Lead> can see your public profile, a public table that waits for players with the names and pictures of the people at it, and the best players of each game.
              </>,
              <>
                <Lead>Your friends</Lead> see whether you are online and the game you are at, never a table or its code. <Lead>The members of your group</Lead> see the same, and your name and picture.
                Someone you block sees nothing about you.
              </>,
              <>
                <Lead>The person who runs the site</Lead> can read the database and the feedback.
              </>,
            ]}
          />
          <P>A few companies help us run the site and handle data on our instructions. The sign-in providers act for themselves, under their own policies.</P>
          <LegalTable
            head={["Service", "What it does", "Where"]}
            rows={[
              ["Vercel", "Hosts the site and runs its servers", "Paris"],
              ["Supabase", "Database, sign-in and the live updates of tables", "Paris"],
              ["Loops", "Sends the site's e-mails and the newsletter", "United States"],
              ...(ANALYTICS_ENABLED ? [["PostHog", "Statistics", "European Union"]] : []),
              ["Sanity", "Stores the texts, pictures and videos of the games", "Worldwide network"],
              ["Geoapify", "Finds the cities of the profile, from the letters our server sends", "Cyprus"],
              ["Google, Discord, Steam (Valve), Twitch", "Sign-in and linked accounts, only if you use them", "Their own"],
            ]}
          />
          <P>We do not sell your data. We give it to an authority only when the law requires it.</P>
        </>
      ),
    },
    {
      id: "cookies",
      title: "What about cookies?",
      tldr: "Only what the site needs and the choices you make. Statistics cookies only if you accept.",
      body: (
        <>
          <P>
            A cookie is a small file that your browser keeps for a site. Local storage and session storage are similar spaces that only the site that wrote to them can read. We call all three
            &ldquo;cookies&rdquo;. Nothing is written when you arrive: only when you do what needs it, or answer the cookie banner. No advertising cookie, no tracking from one site to another.
          </P>
          <Sub>What the site needs</Sub>
          <P>These make the site work, so they need no consent.</P>
          <LegalTable
            mono
            head={["Name", "What it is for", "How long"]}
            rows={[
              ["<game>_player", "Recognises you at your table so you can leave and come back (one per game). Sent to this site only, unreadable by page scripts.", "30 days"],
              ["sb-…", "Keeps you signed in, and holds a sign-in or sign-up while it is under way.", "While you stay signed in, 400 days at most"],
              ["pbgo-steam-state", "Ties the way back from Steam to the browser that started the sign-in.", "10 minutes"],
              ["pbgo_email_code", "Checks the code we e-mail when you add an address to a Steam account. Holds the address and a scrambled proof, never the code.", "10 minutes"],
              ["pbgo-consent", "Your answer to the cookie banner and its date.", "13 months, then we ask again"],
              ["pbgo:queue", "Your search for a table, so reloading the page does not lose it.", "Until you close the tab"],
              ["gamemaster_session", "Opens the back office, for the person who runs the site. Visitors never get it.", "7 days"],
            ]}
          />
          <Sub>Your choices on this device</Sub>
          <P>These remember what you chose, so the site looks and sounds the way you left it.</P>
          <LegalTable
            mono
            head={["Name", "What it is for", "How long"]}
            rows={[
              ["pbgo-locale", "Your language.", "1 year"],
              ["pbgo-motion, pbgo-transparency", "Whether the site reduces its animations and makes see-through surfaces solid (none with \"Match my device\").", "1 year"],
              ["<game>:profile, :sound, :music, :volumes", "Your nickname and sound settings in a game.", "Until you clear your browser"],
              ["pbgo:aids-off, pbgo:folded-games, pbgo:closed-launches", "The game helpers you switched off, the games you folded in your friends' list, the new-game notices you closed.", "Until you clear your browser"],
              ["pbgo:session-rating, pbgo:platform-survey", "When this device was last asked to rate a game or the site, so the question stays rare. Never sent.", "Until you clear your browser"],
            ]}
          />
          <Sub>Statistics</Sub>
          {ANALYTICS_ENABLED ? (
            <Bullets
              items={[
                <>
                  <Lead>Whatever you choose</Lead>, we count what happens at tables with a code made from your player cookie, never a nickname or a chat message; a few events such as a sign-in with a
                  code used once; and the pages you visit, without any identifier on your device. Table codes and the names in profile addresses are removed.
                </>,
                <>
                  <Lead>If you accept</Lead>, a random identifier is stored in a cookie and in local storage (names starting with <span className="font-mono text-sm">ph_</span>), to know when the same
                  browser comes back, and your visits may be recorded to see where people get stuck. What you type, the chat and nicknames are masked, but a game board is recorded as it is drawn.
                </>,
                <>
                  <Lead>If you refuse</Lead>, nothing is stored for statistics and nothing is recorded.
                </>,
              ]}
            />
          ) : null}
          <P>
            The game boards also measure their audience anonymously, with no cookie. The banner&apos;s marketing choice changes nothing yet: the site uses no marketing cookie, and we will ask again
            before it does.
          </P>
          <P>
            {ANALYTICS_ENABLED && (
              <>
                Change your answer at any time with <Consent>this link</Consent> or from a game&apos;s settings menu.{" "}
              </>
            )}
            You can also delete cookies in your browser&apos;s settings; the site then forgets your choices on this device.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "How do we protect your data?",
      tldr: "The connection is encrypted and only our servers can read the database.",
      body: (
        <P>
          The connection to the site is encrypted. Your browser cannot read the database: only our servers can. Passwords are stored scrambled, screenshots in a private space, and the chat is not
          stored at all.
        </P>
      ),
    },
    {
      id: "how-long",
      title: "How long do we keep it?",
      tldr: "Each kind of data has its own period, listed below. Your account stays until you delete it.",
      body: (
        <>
          <LegalTable
            head={["Data", "Kept"]}
            rows={[
              ["Your account, profile, settings, games, ranks, friends and blocks", `Until you delete your account, then ${days(ACCOUNT_DELETION_GRACE_DAYS)} in case you reopen it`],
              [
                "A table",
                `Deleted when its last player leaves, else ${days(TABLE_RETENTION_DAYS)} after the last move (${ABANDONED_TABLE_HOURS} hours for a game nobody finished). The hidden cards and log of a finished game: ${FINISHED_STATE_RETENTION_HOURS} hours`,
              ],
              ["The chat", "Not stored"],
              ["The seats of a game that did not count for the ranks", `${UNRANKED_SEAT_RETENTION_MONTHS} months, then only the totals remain`],
              ["Messages", `${days(MESSAGE_RETENTION_DAYS)}`],
              ["Friend requests nobody answers", `${days(FRIEND_REQUEST_RETENTION_DAYS)}`],
              ["Invitations", `${days(INVITATION_RETENTION_DAYS)}`],
              ["A group", `Until it has fewer than two members, or nobody in it was seen for ${days(GROUP_IDLE_DAYS)}`],
              ["When you were last online", `${days(PRESENCE_RETENTION_DAYS)}`],
              ["Feedback and screenshots", `${FEEDBACK_RETENTION_MONTHS} months`],
              ...(ANALYTICS_ENABLED ? [["Statistics", "12 months; session replays 30 days"]] : []),
              ["Sessions and the sign-in log", "Until you sign out; the log a short time"],
            ]}
          />
          <P>
            A clean-up runs every night. The result of a finished game names no one and is kept; the seats of ranked games stay as long as the account.
          </P>
        </>
      ),
    },
    {
      id: "deleting-your-account",
      title: "How do you delete your account?",
      tldr: `From your settings. You have ${ACCOUNT_DELETION_GRACE_DAYS} days to change your mind.`,
      body: (
        <>
          <P>
            You delete your account yourself, in your settings. It is closed at once and we e-mail you a link that reopens it for {days(ACCOUNT_DELETION_GRACE_DAYS)}. After that it is deleted with
            everything it holds, and your games stay as those of a deleted player, without your name or picture. An account made with Steam has no e-mail address: add one in your settings first, or
            write to us.
          </P>
          <P>
            A few things stay for the time they are kept elsewhere: the statistics, which carry a player identifier and never your account (write to us and we erase the name linked to it), the record
            our e-mail provider keeps of what it sent, and our host&apos;s technical logs.
          </P>
        </>
      ),
    },
    {
      id: "children",
      title: "What about children?",
      tldr: "The site is for people aged 13 and over.",
      body: (
        <P>
          The site is for people aged 13 and over. If you think a child under 13 has given us data, write to <Mail /> and we delete it.
        </P>
      ),
    },
    {
      id: "your-rights",
      title: "What are your rights?",
      tldr: "You can see, correct, delete or take your data, and object to what we do with it.",
      body: (
        <>
          <P>
            You can ask to see the data we hold about you, to correct it, delete it, limit how we use it or receive it in a usable format, and you can object to what we do on the basis of our
            legitimate interest.{" "}
            {ANALYTICS_ENABLED && (
              <>
                You can withdraw your consent to statistics at any time with <Consent>this link</Consent>.
              </>
            )}
          </P>
          <P>
            Write to <Mail />, from the address of your account if you have one (for a Steam account, send the link of your Steam profile). We answer within one month. As a guest you are only a random
            code, so we can find your data only if you give us the link of the table and the nickname you used.
          </P>
          <P>
            If you think we do not respect your rights, you can complain to the <Out href="https://www.cnil.fr">CNIL</Out>, the French data protection authority, or to the one of your country.
          </P>
        </>
      ),
    },
    {
      id: "outside-the-eu",
      title: "Does your data leave the EU?",
      tldr: "Some of it does, with the safeguards the law requires.",
      body: (
        <P>
          Our servers and database are in France{ANALYTICS_ENABLED ? ", and PostHog's cloud is in the EU" : ""}. But several of the companies above are based in the United States or have a parent
          company there, Loops keeps its records there, and the pictures of the games and of players come from servers around the world. These transfers are covered by the European Commission&apos;s
          standard contractual clauses or by the EU–US Data Privacy Framework.
        </P>
      ),
    },
    {
      id: "changes",
      title: "What if this policy changes?",
      tldr: "We tell you on the site before a change that concerns you applies.",
      body: <P>We update this policy when the site changes what it does with your data. If a change matters to you, we say so on the site before it applies.</P>,
    },
    {
      id: "contact",
      title: "How can you reach us?",
      tldr: "One address for every question.",
      body: <P>
          For any question about this policy or your data, write to <Mail />. We answer within a month.
        </P>,
    },
  ],
}
