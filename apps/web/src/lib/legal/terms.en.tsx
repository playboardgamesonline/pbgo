import { ACCOUNT_DELETION_GRACE_DAYS } from "@pbgo/core/lib/retention"
import { Bullets, DocLink, Mail, Out, P, type LegalDoc } from "@/components/legal-text"
import { PUBLISHER, SITE_NAME } from "@/site"

/**
 * The Terms of Use in English, for a guest as much as for an account (the sign-in and the sign-up say that going on accepts them: `login-card.tsx`, `signup-card.tsx`). What the owner chose to ship
 * without is not here: the governing law and courts (`docs/legal.md`, "Decisions of the owner"). The minimum age is the owner's choice: 13, with no parental agreement (Decisions 2). The chat has no
 * banned-word filter yet, so the terms do not mention one. The games are unofficial adaptations and their rights belong to their owners, as the footer says.
 */
export const TERMS_EN: LegalDoc = {
  title: "Terms of Use",
  description: `The rules for using ${SITE_NAME}, as a guest or with an account.`,
  updated: "2026-12-28",
  draft: false,
  intro: (
    <P>
      These terms are the rules for using {SITE_NAME}, as a guest or with an account. By using the site you accept them; if you do not, please do not use it. How we handle your data is in the{" "}
      <DocLink to="privacy" locale="en">
        Privacy Policy
      </DocLink>
      .
    </P>
  ),
  sections: [
    {
      id: "the-service",
      title: "The service",
      body: (
        <>
          <P>
            {SITE_NAME} is a free site where you play online adaptations of board and card games in your browser, with friends or other players. It is published by{" "}
            <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>. Contact: <Mail />.
          </P>
          <P>Some games and features are marked as coming soon. We may change, add or remove games and features, or stop the site, at any time.</P>
        </>
      ),
    },
    {
      id: "who-can-use-it",
      title: "Who can use it",
      body: (
        <>
          <P>You must be at least 13 to use the site.</P>
          <P>
            Some games and expansions are for an older age and say so on their page. To play one you must be signed in and give your date of birth. You give it once and it cannot be changed (write to{" "}
            <Mail /> if it is wrong). We take your word for it, so give your real date of birth.
          </P>
        </>
      ),
    },
    {
      id: "accounts",
      title: "Accounts",
      body: (
        <>
          <P>
            You do not need an account to play: a guest picks a nickname. An account is made with Google, Discord, Steam, or an e-mail address and a password. You are responsible for what happens under
            your account: keep your access safe, and tell us if someone else uses it.
          </P>
          <P>
            Your name and picture are seen at your table, and your profile by every visitor. Do not use someone else&apos;s name, or a name, picture or bio that is offensive, hateful or illegal. We may
            change a nickname, empty a bio or refuse a picture that breaks this rule.
          </P>
          <P>
            If your account has an e-mail address, we write to it about what the account needs: signing in, security, closing it, and changes to these terms. Our news is separate: you get it only if you agree to it, and you can
            stop it at any time.
          </P>
        </>
      ),
    },
    {
      id: "playing-fair",
      title: "Playing fair",
      body: (
        <>
          <P>Play in good faith and be respectful. You must not:</P>
          <Bullets
            items={[
              "harass, threaten or insult other players, or post hateful, sexual, violent or illegal content in a name, a bio, the chat, a message or feedback;",
              "cheat, with scripts, bots or a bug used on purpose;",
              "try to see what is hidden from you, get around the site's limits, disrupt or overload it, or reach accounts, tables or data that are not yours;",
              "pretend to be someone else or to speak for the site;",
              "give a date of birth that is not yours;",
              "collect data from the site in bulk.",
            ]}
          />
          <P>
            If someone behaves badly, leave the table or block them, and tell us at <Mail />. If you break these rules or the law, we may warn you, remove you from a table, block your access or delete
            your account.
          </P>
        </>
      ),
    },
    {
      id: "the-games",
      title: "The games",
      body: (
        <>
          <P>
            The games on the site are unofficial, free online adaptations of games made by their authors and publishers. Their names, trademarks, rules, artwork and worlds belong to their owners.{" "}
            {SITE_NAME} is not affiliated with them and they do not endorse it.
          </P>
          <P>If you own rights over a game or a picture on the site and want something changed or taken down, write to <Mail />. We will look at your request and answer.</P>
        </>
      ),
    },
    {
      id: "what-belongs-to-whom",
      title: "What belongs to whom",
      body: (
        <>
          <P>
            The site, its design, its code and its texts belong to {PUBLISHER.name} or to those who allowed their use. You get a personal, free right to use the site as these terms say, not to copy, sell
            or republish it or its games.
          </P>
          <P>
            What you write (a name, a bio, a message, feedback) stays yours. By sending it you let us show it to the people it is meant for and, for feedback, use it to improve the site, without paying
            you.
          </P>
          <P>
            The cities of the profile are found with <Out href="https://www.geoapify.com/">Geoapify</Out>, from data of{" "}
            <Out href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</Out>, available under the Open Database Licence.
          </P>
        </>
      ),
    },
    {
      id: "paid-plans",
      title: "Price",
      body: <P>The site is free. Nothing can be bought and nothing is charged. Before a paid plan opens, its price, billing and cancellation will be published and these terms updated.</P>,
    },
    {
      id: "responsibility",
      title: "Responsibility",
      body: (
        <>
          <P>
            We do our best to keep the site running, but cannot promise it will always be available or free of errors, and a game in progress can be lost. The site is provided as it is. As far as the
            law allows, we are not responsible for indirect losses or for what other players say or do.
          </P>
          <P>None of this limits the rights the law gives you, in particular as a consumer, or our responsibility where the law does not allow it to be limited.</P>
        </>
      ),
    },
    {
      id: "ending",
      title: "Leaving",
      body: (
        <P>
          You can stop using the site at any time and delete your account in your settings. It is closed at once, and you have {ACCOUNT_DELETION_GRACE_DAYS} days to reopen it with the link we e-mail
          you. If you cannot, write to <Mail />. We can suspend or end your access if you break these terms or the law, or if we stop the service, and when we can we tell you why.
        </P>
      ),
    },
    {
      id: "changes",
      title: "Changes to these terms",
      body: <P>We may update these terms as the site evolves. If a change matters to you, we say so on the site before it applies. If you have an account, we also tell you by e-mail, when we have your address, and ask you to accept the new terms to keep using it. Without an account, if you keep using the site after that, you accept them.</P>,
    },
    {
      id: "contact",
      title: "Contact",
      body: <P>For any question about these terms, write to <Mail />.</P>,
    },
  ],
}
