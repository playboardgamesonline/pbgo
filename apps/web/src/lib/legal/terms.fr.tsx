import { ACCOUNT_DELETION_GRACE_DAYS } from "@pbgo/core/lib/retention"
import { Bullets, DocLink, Mail, Out, P, type LegalDoc } from "@/components/legal-text"
import { PUBLISHER, SITE_NAME } from "@/site"

/** The Terms of Service in French: the same text as `terms.en.tsx`, line for line. A change to one is made to the other in the same pull request. */
export const TERMS_FR: LegalDoc = {
  title: "Conditions d'utilisation",
  description: `Les règles pour utiliser ${SITE_NAME}, en invité ou avec un compte.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      Ces conditions sont les règles pour utiliser {SITE_NAME}, en invité ou avec un compte. En utilisant le site, tu les acceptes ; sinon, merci de ne pas l&apos;utiliser. Ce qu&apos;on fait de tes
      données est dans la{" "}
      <DocLink to="privacy" locale="fr">
        politique de confidentialité
      </DocLink>
      .
    </P>
  ),
  summary: [
    { title: "Gratuit, dès 13 ans", text: "Le site est gratuit et ouvert à toute personne de 13 ans ou plus." },
    { title: "Joue fair-play", text: "Sois respectueux, ne triche pas et n'essaie pas de voir ce qui t'est caché." },
    { title: "Les jeux sont à leurs auteurs", text: "Ce sont des adaptations non officielles ; leurs noms et leurs illustrations appartiennent à leurs propriétaires." },
    { title: "Tu pars quand tu veux", text: "Supprime ton compte depuis tes paramètres à tout moment." },
  ],
  sections: [
    {
      id: "the-service",
      title: "Le service",
      body: (
        <>
          <P>
            {SITE_NAME} est un site gratuit où tu joues dans ton navigateur à des adaptations en ligne de jeux de société et de cartes, entre amis ou avec d&apos;autres joueurs. Il est édité par{" "}
            <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>. Contact : <Mail />.
          </P>
          <P>Certains jeux et fonctions sont indiqués comme à venir. On peut changer, ajouter ou retirer des jeux et des fonctions, ou arrêter le site, à tout moment.</P>
        </>
      ),
    },
    {
      id: "who-can-use-it",
      title: "Qui peut utiliser le site",
      body: (
        <>
          <P>Tu dois avoir au moins 13 ans pour utiliser le site.</P>
          <P>
            Certains jeux et extensions sont réservés à un âge plus élevé et le disent sur leur page. Pour y jouer, tu dois être connecté et donner ta date de naissance. Tu la donnes une fois et elle ne
            peut pas être changée (écris à <Mail /> si elle est fausse). On te croit sur parole, alors donne ta vraie date de naissance.
          </P>
        </>
      ),
    },
    {
      id: "accounts",
      title: "Comptes et noms",
      body: (
        <>
          <P>
            Pas besoin de compte pour jouer : un invité choisit un pseudo. Un compte se crée avec Google, Discord, Steam, ou une adresse e-mail et un mot de passe. Tu es responsable de ce qui se passe
            sous ton compte : garde ton accès en sécurité, et préviens-nous si quelqu&apos;un d&apos;autre l&apos;utilise.
          </P>
          <P>
            Ton nom et ta photo sont vus à ta table, et ton profil par tous les visiteurs. N&apos;utilise pas le nom de quelqu&apos;un d&apos;autre, ni un nom, une photo ou une bio offensants, haineux
            ou illégaux. On peut changer un pseudo, vider une bio ou refuser une photo qui enfreint cette règle.
          </P>
        </>
      ),
    },
    {
      id: "playing-fair",
      title: "Jouer fair-play",
      body: (
        <>
          <P>Joue de bonne foi et avec respect. Tu ne dois pas :</P>
          <Bullets
            items={[
              "harceler, menacer ou insulter d'autres joueurs, ni publier de contenu haineux, sexuel, violent ou illégal dans un nom, une bio, le chat, un message ou un retour ;",
              "tricher, avec des scripts, des bots ou un bug utilisé exprès ;",
              "essayer de voir ce qui t'est caché, contourner les limites du site, le perturber ou le surcharger, ou accéder à des comptes, des tables ou des données qui ne sont pas les tiens ;",
              "te faire passer pour quelqu'un d'autre ou parler au nom du site ;",
              "donner une date de naissance qui n'est pas la tienne ;",
              "collecter en masse des données du site.",
            ]}
          />
          <P>
            Si quelqu&apos;un se comporte mal, quitte la table ou bloque-le, et préviens-nous à <Mail />. Si tu enfreins ces règles ou la loi, on peut t&apos;avertir, te retirer d&apos;une table,
            bloquer ton accès ou supprimer ton compte.
          </P>
        </>
      ),
    },
    {
      id: "the-games",
      title: "Les jeux et les droits des autres",
      body: (
        <>
          <P>
            Les jeux du site sont des adaptations en ligne gratuites et non officielles de jeux créés par leurs auteurs et éditeurs. Leurs noms, marques, règles, illustrations et univers appartiennent à
            leurs propriétaires. {SITE_NAME} n&apos;est pas affilié à eux et ils ne le cautionnent pas.
          </P>
          <P>Si tu as des droits sur un jeu ou une image du site et veux qu&apos;on change ou retire quelque chose, écris à <Mail />. On étudiera ta demande et on te répondra.</P>
        </>
      ),
    },
    {
      id: "what-belongs-to-whom",
      title: "Ce qui appartient à qui",
      body: (
        <>
          <P>
            Le site, son design, son code et ses textes appartiennent à {PUBLISHER.name} ou à ceux qui en ont permis l&apos;usage. Tu as un droit personnel et gratuit d&apos;utiliser le site comme le
            disent ces conditions, pas de le copier, le vendre ou le republier, ni ses jeux.
          </P>
          <P>
            Ce que tu écris (un nom, une bio, un message, un retour) reste à toi. En l&apos;envoyant, tu nous permets de le montrer aux personnes à qui il est destiné et, pour un retour, de
            l&apos;utiliser pour améliorer le site, sans te payer.
          </P>
          <P>
            Les villes du profil sont trouvées avec <Out href="https://www.geoapify.com/">Geoapify</Out>, à partir des données des{" "}
            <Out href="https://www.openstreetmap.org/copyright">© contributeurs d&apos;OpenStreetMap</Out>, disponibles sous licence Open Database License.
          </P>
        </>
      ),
    },
    {
      id: "paid-plans",
      title: "Offres payantes",
      body: <P>Le site est gratuit. Rien ne peut être acheté et rien n&apos;est facturé. Avant qu&apos;une offre payante ouvre, son prix, sa facturation et sa résiliation seront publiés et ces conditions mises à jour.</P>,
    },
    {
      id: "responsibility",
      title: "Disponibilité et responsabilité",
      body: (
        <>
          <P>
            On fait de notre mieux pour que le site tourne, mais on ne peut pas promettre qu&apos;il sera toujours disponible ni sans erreur, et une partie en cours peut être perdue. Le site est fourni tel
            quel. Dans la mesure permise par la loi, on n&apos;est pas responsable des pertes indirectes ni de ce que disent ou font les autres joueurs.
          </P>
          <P>Rien de tout cela ne limite les droits que la loi te donne, notamment en tant que consommateur, ni notre responsabilité quand la loi ne permet pas de la limiter.</P>
        </>
      ),
    },
    {
      id: "ending",
      title: "Fin",
      body: (
        <P>
          Tu peux arrêter d&apos;utiliser le site à tout moment et supprimer ton compte dans tes paramètres. Il est fermé tout de suite, et tu as {ACCOUNT_DELETION_GRACE_DAYS} jours pour le rouvrir avec
          le lien qu&apos;on t&apos;envoie par e-mail. Si tu ne peux pas, écris à <Mail />. On peut suspendre ou arrêter ton accès si tu enfreins ces conditions ou la loi, ou si on arrête le service, et
          quand on le peut, on te dit pourquoi.
        </P>
      ),
    },
    {
      id: "changes",
      title: "Modifications",
      body: <P>On peut mettre à jour ces conditions quand le site évolue. Si un changement te concerne, on le dit sur le site avant qu&apos;il s&apos;applique. Si tu continues à utiliser le site ensuite, tu acceptes les nouvelles conditions.</P>,
    },
  ],
}
