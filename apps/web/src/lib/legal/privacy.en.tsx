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
  updated: "2027-01-02",
  draft: false,
  intro: (
    <P>
      This policy explains what personal data {SITE_NAME} collects when you use the site, why, who sees it, how long we keep it and what you can do about it. What the site keeps on your device is under{" "}
      <Here to="cookies">Cookies</Here>.
    </P>
  ),
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      body: (
        <P>
          {SITE_NAME} is published by <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>, who decides why and how the data described here is used. For any question or request about your data, write
          to <Mail />.
        </P>
      ),
    },
    {
      id: "what-we-collect",
      title: "What we collect",
      body: (
        <>
          <Sub>When you visit</Sub>
          <P>Like any website, our servers receive your IP address, your browser and the page you ask for, to send it to you and to block abuse.</P>

          <Sub>When you play</Sub>
          <P>
            The name and picture you play under, the tables you sit at and what happens there (moves, scores, results), and a cookie that recognises you at your table. The chat goes to the players at your
            table and is not stored. If you share the picture of a finished game on a social network, the picture, with the names at the table, is kept on a page that anyone with its link can see.
          </P>

          <Sub>When you search for a game</Sub>
          <P>The words you type in the search, counted by day without your name, your account or your IP address, to choose the next games (our legitimate interest). If you say that a game we do not have yet interests you, we keep that game with your account or, as a guest, with a random code of your device.</P>

          <Sub>When you have an account</Sub>
          <Bullets
            items={[
              <>
                <Lead>Sign-in.</Lead> Your e-mail address, or what Google, Discord or Steam share with us (an identifier, your name and your picture). We never see your password.
              </>,
              <>
                <Lead>Your profile.</Lead> Your username, picture and level, and what you choose to add. It is public; you can keep it for your friends and hide your activity.
              </>,
              <>
                <Lead>Your games.</Lead> Your results, ranks and figures in each game, and the games you add to your favorites.
              </>,
              <>
                <Lead>Your settings.</Lead> Your preferences and, if you give them, your country and your date of birth. Your date of birth is only asked for games with an age limit and is never shown to
                other players. We also keep which version of our terms you accepted, and when.
              </>,
              <>
                <Lead>Friends and messages.</Lead> Your friends, your groups and your messages. Only you and your friend see a message, but messages are not end-to-end encrypted.
              </>,
              <>
                <Lead>Security.</Lead> Your sessions and a log of your sign-ins, with your IP address.
              </>,
              <>
                <Lead>Being online.</Lead> When you were last seen, to show your friends that you are there.
              </>,
            ]}
          />

          <Sub>E-mails</Sub>
          <P>What your account needs, changes to our terms and, only if you agree, the newsletter or word that a game you are waiting for is out.</P>

          <Sub>Feedback</Sub>
          <P>What you send with the feedback button or a survey: your message and, if you add them, your e-mail address and a screenshot.</P>

          <Sub>Statistics</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              How the site is used: pages, clicks, errors and what happens at tables. Anything that follows you from one visit to the next only if you accept. See <Here to="cookies">Cookies</Here>.
            </P>
          ) : (
            <P>The game boards count visits without a cookie and without keeping an identifier.</P>
          )}
        </>
      ),
    },
    {
      id: "why",
      title: "How we use your data",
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
      title: "Who sees your data",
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
              ["Slack", "Tells the person who runs the site about a new account (name, e-mail address, page it was made from) and a game that starts", "United States"],
              ...(ANALYTICS_ENABLED ? [["PostHog", "Statistics", "European Union"]] : []),
              ["Google Drive", "Keeps a few videos of games, without any name", "United States"],
              ["Sanity", "Stores the texts, pictures and videos of the games", "Worldwide network"],
              ["Geoapify", "Finds the cities of the profile, from the letters our server sends", "Cyprus"],
              ["BoardGameGeek", "Finds games in the search, from the words our server sends", "United States"],
              ["Google, Discord, Steam (Valve), Twitch", "Sign-in and linked accounts, only if you use them", "Their own"],
            ]}
          />
          <P>We do not sell your data. We give it to an authority only when the law requires it.</P>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <>
          <P>
            We use the word &ldquo;cookies&rdquo; for cookies and the similar storage of your browser. Nothing is stored when you arrive, only when you do something that needs it. No advertising, and no
            tracking from one site to another.
          </P>
          <Sub>What the site needs</Sub>
          <P>These make the site work, so they need no consent.</P>
          <LegalTable
            head={["What it is for", "How long"]}
            rows={[
              ["Recognising you at your table", "30 days"],
              ["Keeping you signed in", "While you stay signed in"],
              ["Completing a sign-in with Steam or the check of an e-mail address", "10 minutes"],
              ["Remembering your answer to the cookie banner", "13 months"],
              ["Keeping your search for a table", "Until you close the tab"],
              ["Keeping the table you are opening or joining while you sign in, or your choice to go on as a guest", "Until you close the tab"],
              ["Remembering the games that interest you", "Until you clear your browser"],
            ]}
          />
          <Sub>Your choices on this device</Sub>
          <P>These remember your preferences (your language, your name and picture as a guest, your display settings, your sound, the notices you closed) for a year, or until you clear your browser.</P>
          <Sub>Statistics</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              Whatever you choose, we count visits and what happens at tables, without anything that follows you on your device. Only if you accept do we keep an identifier on your device and record some visits, with what you type masked. If you refuse, nothing is stored. If you accepted and are signed in, that identifier is tied to your account, so that we can turn a new feature on for you before everyone else.
            </P>
          ) : (
            <P>The game boards count visits anonymously, with no cookie.</P>
          )}
          <P>
            {ANALYTICS_ENABLED && (
              <>
                Change your answer at any time with <Consent>this link</Consent>.{" "}
              </>
            )}
            You can also delete cookies in your browser&apos;s settings.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: (
        <P>
          The connection to the site is encrypted. Your browser cannot read the database: only our servers can. Passwords are stored scrambled, screenshots in a private space, and the chat is not
          stored at all.
        </P>
      ),
    },
    {
      id: "how-long",
      title: "How long we keep it",
      body: (
        <>
          <LegalTable
            head={["Data", "Kept"]}
            rows={[
              ["Your account and everything in it", `Until you delete it, then ${days(ACCOUNT_DELETION_GRACE_DAYS)} in case you change your mind`],
              ["A table", `Until its last player leaves, ${days(TABLE_RETENTION_DAYS)} at most`],
              ["The chat", "Not stored"],
              ["Unranked games", `${UNRANKED_SEAT_RETENTION_MONTHS} months, then only your totals remain`],
              ["Messages", `${days(MESSAGE_RETENTION_DAYS)}`],
              ["Shared pictures of games", `${days(SHARE_PICTURE_RETENTION_DAYS)}`],
              ["Friend requests nobody answers", `${days(FRIEND_REQUEST_RETENTION_DAYS)}`],
              ["Invitations", `${days(INVITATION_RETENTION_DAYS)}`],
              ["Groups", `${days(GROUP_IDLE_DAYS)} without activity at most`],
              ["When you were last online", `${days(PRESENCE_RETENTION_DAYS)}`],
              ["The words searched and the games that interest you", `${SEARCH_RETENTION_MONTHS} months`],
              ["Feedback and screenshots", `${FEEDBACK_RETENTION_MONTHS} months`],
              ...(ANALYTICS_ENABLED ? [["Statistics", "12 months; session replays 30 days. A few videos of games, without any name, may be kept longer for the history of the site."]] : []),
              ["The notice we receive when you create an account", days(SIGNUP_NOTICE_RETENTION_DAYS)],
              ["Sessions", "Until you sign out"],
            ]}
          />
        </>
      ),
    },
    {
      id: "deleting-your-account",
      title: "Deleting your account",
      body: (
        <>
          <P>
            You delete your account yourself, in your settings. It is closed at once and we e-mail you a link that reopens it for {days(ACCOUNT_DELETION_GRACE_DAYS)}. After that it is deleted with
            everything it holds, and your past games no longer show your name or picture.
          </P>
          <P>Statistics, the record of e-mails sent and technical logs stay for the time they are kept. Write to us if you want them erased sooner.</P>
        </>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: (
        <P>
          The site is for people aged 13 and over. If you think a child under 13 has given us data, write to <Mail /> and we delete it.
        </P>
      ),
    },
    {
      id: "your-rights",
      title: "Your rights",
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
      title: "Transfers outside the EU",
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
      title: "Changes to this policy",
      body: <P>We update this policy when the site changes what it does with your data. If a change matters to you, we say so on the site before it applies.</P>,
    },
    {
      id: "contact",
      title: "Contact",
      body: <P>
          For any question about this policy or your data, write to <Mail />. We answer within a month.
        </P>,
    },
  ],
}
