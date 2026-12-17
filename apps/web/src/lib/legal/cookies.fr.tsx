import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { Bullets, Consent, DocLink, Lead, LegalTable, Mail, P, type LegalDoc } from "@/components/legal-text"
import { SITE_NAME } from "@/site"

/** The Cookie Policy in French: the same rows as `cookies.en.tsx`, in the same order. A change to one is made to the other in the same pull request. */
export const COOKIES_FR: LegalDoc = {
  title: "Politique de cookies",
  description: `Ce que ${SITE_NAME} garde sur ton appareil, pourquoi et combien de temps, et ce qu'il mesure.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      Cette page liste ce que le site garde sur ton appareil, pourquoi et combien de temps, et ce qu&apos;il mesure. Tout le reste sur tes données est dans la{" "}
      <DocLink to="privacy" locale="fr">
        politique de confidentialité
      </DocLink>
      .
    </P>
  ),
  summary: [
    { title: "Rien à l'arrivée", text: "Le site n'écrit quelque chose que quand tu fais ce qui en a besoin, ou quand tu réponds au bandeau des cookies." },
    { title: "Pas de publicité", text: "Aucun cookie publicitaire, aucun suivi d'un site à l'autre, rien de vendu." },
    { title: "Les statistiques, à toi de voir", text: "Sans ton accord, rien n'est gardé pour les statistiques. Tu peux changer ta réponse à tout moment." },
  ],
  sections: [
    {
      id: "what-cookies-are",
      title: "Ce que sont les cookies",
      body: (
        <P>
          Un cookie est un petit fichier que ton navigateur garde pour un site. Le stockage local et le stockage de session sont des espaces semblables que seul le site qui y a écrit peut lire ; le
          stockage de session disparaît quand tu fermes l&apos;onglet. On appelle les trois &laquo;&nbsp;cookies&nbsp;&raquo;.
        </P>
      ),
    },
    {
      id: "cookies-we-need",
      title: "Les cookies dont le site a besoin",
      body: (
        <>
          <P>Ils font marcher le site. Ils ne demandent pas d&apos;accord et ne sont écrits que quand tu fais ce qui en a besoin.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["<game>_player", "Te reconnaît à ta table pour que tu puisses partir et revenir (un par jeu, comme courtisans_player). Envoyé à ce site seulement, illisible par les scripts des pages.", "30 jours"],
              ["sb-…", "Te garde connecté, et tient une connexion ou une inscription en cours. Écrit par Supabase, notre service de connexion, sur le domaine de ce site.", "Tant que tu restes connecté, 400 jours au plus"],
              ["pbgo-steam-state", "Relie le retour de Steam au navigateur qui a lancé la connexion, pour que le lien de quelqu'un d'autre ne puisse pas te connecter.", "10 minutes"],
              ["pbgo_email_code", "Permet à notre serveur de vérifier le code envoyé par e-mail quand tu ajoutes une adresse à un compte Steam. Garde l'adresse et une preuve brouillée, jamais le code.", "10 minutes"],
              ["pbgo-consent", "Ta réponse au bandeau des cookies et sa date (stockage local).", "13 mois, puis on te redemande"],
              ["pbgo:queue", "Ta recherche de table, pour qu'un rechargement de la page ne la perde pas (stockage de session).", "Jusqu'à la fermeture de l'onglet"],
              ["gamemaster_session", "Ouvre l'administration, pour la personne qui fait tourner le site. Les visiteurs ne l'ont jamais.", "7 jours"],
            ]}
          />
        </>
      ),
    },
    {
      id: "your-choices",
      title: "Tes choix sur cet appareil",
      body: (
        <>
          <P>Ils retiennent ce que tu as choisi, pour que le site s&apos;affiche et sonne comme tu l&apos;as laissé. Si tu as un compte, il garde aussi ta langue et tes choix d&apos;affichage, pour qu&apos;ils te suivent.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["pbgo-locale", "Ta langue.", "1 an"],
              ["pbgo-motion", "Si le site réduit ses animations (pas de cookie avec « Comme mon appareil »).", "1 an"],
              ["pbgo-transparency", "Si les surfaces transparentes deviennent opaques (pas de cookie avec « Comme mon appareil »).", "1 an"],
              ["<game>:profile, :sound, :music, :volumes", "Ton pseudo et tes réglages de son dans un jeu (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:aids-off", "Les aides de jeu que tu as désactivées (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:folded-games", "Les jeux que tu as repliés dans ta liste d'amis (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:closed-launches", "Les annonces de nouveaux jeux que tu as fermées (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:session-rating", "Quand cet appareil a été invité à noter une partie pour la dernière fois, pour que la question reste rare. Jamais envoyé (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:platform-survey", "Quand cet appareil t'a demandé pour la dernière fois ce que tu penses du site, avec le nombre de parties et de jours comptés. Jamais envoyé (stockage local).", "Jusqu'à ce que tu vides ton navigateur"],
            ]}
          />
        </>
      ),
    },
    {
      id: "statistics",
      title: "Statistiques",
      body: ANALYTICS_ENABLED ? (
        <>
          <P>On utilise PostHog, sur son cloud européen, pour voir comment le site est utilisé et corriger ce qui casse. Les adresses IP sont supprimées.</P>
          <Bullets
            items={[
              <>
                <Lead>Quoi que tu choisisses</Lead>, on compte ce qui se passe aux tables (créées, rejointes, lancées, finies) avec un code tiré de ton cookie de joueur, jamais un pseudo ni un message
                du chat ; quelques événements, comme une connexion, avec un code à usage unique ; et les pages visitées, les clics, les temps de chargement et les erreurs, sans aucun identifiant sur ton
                appareil. Les codes de table et les noms dans les adresses de profil sont retirés.
              </>,
              <>
                <Lead>Si tu acceptes</Lead>, PostHog garde aussi un identifiant aléatoire dans un cookie et dans le stockage local (des noms qui commencent par{" "}
                <span className="font-mono text-sm">ph_</span>), pour savoir quand le même navigateur revient, et peut enregistrer tes visites pour voir où les gens bloquent. Ce que tu tapes, le chat et
                les pseudos sont masqués, mais un plateau de jeu est enregistré tel qu&apos;il est affiché.
              </>,
              <>
                <Lead>Si tu refuses</Lead>, rien n&apos;est gardé pour les statistiques et rien n&apos;est enregistré.
              </>,
            ]}
          />
          <P>Les plateaux de jeu utilisent aussi Vercel Analytics, anonyme et sans cookie.</P>
        </>
      ) : (
        <P>Les plateaux de jeu utilisent Vercel Analytics pour la mesure d&apos;audience. C&apos;est anonyme et sans cookie.</P>
      ),
    },
    {
      id: "marketing",
      title: "Marketing",
      body: <P>Le bandeau des cookies a un choix « marketing », désactivé sauf si tu l&apos;actives. Le site n&apos;utilise aucun cookie marketing aujourd&apos;hui, donc ce choix ne change rien pour l&apos;instant. On te redemandera avant d&apos;en utiliser un.</P>,
    },
    {
      id: "changing-your-choice",
      title: "Changer ton choix",
      body: (
        <P>
          {ANALYTICS_ENABLED && (
            <>
              Change ta réponse à tout moment avec <Consent>ce lien</Consent> ou depuis le menu des paramètres d&apos;un jeu.{" "}
            </>
          )}
          Tu peux aussi supprimer les cookies dans les réglages de ton navigateur ; le site oubliera alors tes choix sur cet appareil. Une question : <Mail />.
        </P>
      ),
    },
  ],
}
