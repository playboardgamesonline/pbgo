import { ACCOUNT_DELETION_GRACE_DAYS } from "@pbgo/core/lib/retention"
import { Bullets, DocLink, Mail, Out, P, type LegalDoc } from "@/components/legal-text"
import { PUBLISHER, SITE_NAME } from "@/site"

/** The Terms of Use in French: the same text as `terms.en.tsx`, line for line. A change to one is made to the other in the same pull request. */
export const TERMS_FR: LegalDoc = {
  title: "Conditions d'utilisation",
  description: `Les règles pour utiliser ${SITE_NAME}, en invité ou avec un compte.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      Ces conditions sont les règles pour utiliser {SITE_NAME}, en invité ou avec un compte. En utilisant le site, vous les acceptez ; sinon, merci de ne pas l&apos;utiliser. Ce que nous faisons de vos
      données est dans la{" "}
      <DocLink to="privacy" locale="fr">
        politique de confidentialité
      </DocLink>
      .
    </P>
  ),
  sections: [
    {
      id: "the-service",
      title: "Qu'est-ce que le site ?",
      tldr: "Un site gratuit pour jouer en ligne à des adaptations de jeux de société, entre amis ou avec d'autres.",
      body: (
        <>
          <P>
            {SITE_NAME} est un site gratuit où vous jouez dans votre navigateur à des adaptations en ligne de jeux de société et de cartes, entre amis ou avec d&apos;autres joueurs. Il est édité par{" "}
            <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>. Contact : <Mail />.
          </P>
          <P>Certains jeux et fonctions sont indiqués comme à venir. Nous pouvons changer, ajouter ou retirer des jeux et des fonctions, ou arrêter le site, à tout moment.</P>
        </>
      ),
    },
    {
      id: "who-can-use-it",
      title: "Qui peut l'utiliser ?",
      tldr: "Toute personne de 13 ans ou plus. Certains jeux demandent un âge plus élevé.",
      body: (
        <>
          <P>Vous devez avoir au moins 13 ans pour utiliser le site.</P>
          <P>
            Certains jeux et extensions sont réservés à un âge plus élevé et le disent sur leur page. Pour y jouer, vous devez être connecté et donner votre date de naissance. Vous la donnez une fois et elle ne
            peut pas être changée (écrivez à <Mail /> si elle est fausse). Nous vous croyons sur parole, alors donnez votre vraie date de naissance.
          </P>
        </>
      ),
    },
    {
      id: "accounts",
      title: "Comment fonctionnent les comptes ?",
      tldr: "Pas besoin de compte pour jouer. Si vous en créez un, protégez-le et choisissez un nom correct.",
      body: (
        <>
          <P>
            Pas besoin de compte pour jouer : un invité choisit un pseudo. Un compte se crée avec Google, Discord, Steam, ou une adresse e-mail et un mot de passe. Vous êtes responsable de ce qui se passe
            sous votre compte : gardez votre accès en sécurité, et prévenez-nous si quelqu&apos;un d&apos;autre l&apos;utilise.
          </P>
          <P>
            Votre nom et votre photo sont vus à votre table, et votre profil par tous les visiteurs. N&apos;utilisez pas le nom de quelqu&apos;un d&apos;autre, ni un nom, une photo ou une bio offensants, haineux
            ou illégaux. Nous pouvons changer un pseudo, vider une bio ou refuser une photo qui enfreint cette règle.
          </P>
        </>
      ),
    },
    {
      id: "playing-fair",
      title: "Quelles sont les règles ?",
      tldr: "Soyez respectueux et ne trichez pas. Si vous enfreignez les règles, nous pouvons vous écarter.",
      body: (
        <>
          <P>Jouez de bonne foi et avec respect. Vous ne devez pas :</P>
          <Bullets
            items={[
              "harceler, menacer ou insulter d'autres joueurs, ni publier de contenu haineux, sexuel, violent ou illégal dans un nom, une bio, le chat, un message ou un retour ;",
              "tricher, avec des scripts, des bots ou un bug utilisé exprès ;",
              "essayer de voir ce qui vous est caché, contourner les limites du site, le perturber ou le surcharger, ou accéder à des comptes, des tables ou des données qui ne sont pas les vôtres ;",
              "vous faire passer pour quelqu'un d'autre ou parler au nom du site ;",
              "donner une date de naissance qui n'est pas la tienne ;",
              "collecter en masse des données du site.",
            ]}
          />
          <P>
            Si quelqu&apos;un se comporte mal, quittez la table ou bloquez-le, et prévenez-nous à <Mail />. Si vous enfreignez ces règles ou la loi, nous pouvons vous avertir, vous retirer d&apos;une table,
            bloquer votre accès ou supprimer votre compte.
          </P>
        </>
      ),
    },
    {
      id: "the-games",
      title: "À qui sont les jeux ?",
      tldr: "Ils appartiennent à leurs auteurs et éditeurs. Nos adaptations ne sont pas officielles.",
      body: (
        <>
          <P>
            Les jeux du site sont des adaptations en ligne gratuites et non officielles de jeux créés par leurs auteurs et éditeurs. Leurs noms, marques, règles, illustrations et univers appartiennent à
            leurs propriétaires. {SITE_NAME} n&apos;est pas affilié à eux et ils ne le cautionnent pas.
          </P>
          <P>Si vous avez des droits sur un jeu ou une image du site et voulez que nous changions ou retirions quelque chose, écrivez à <Mail />. Nous étudierons votre demande et nous vous répondrons.</P>
        </>
      ),
    },
    {
      id: "what-belongs-to-whom",
      title: "Qui possède quoi ?",
      tldr: "Le site est à nous. Ce que vous écrivez reste à vous.",
      body: (
        <>
          <P>
            Le site, son design, son code et ses textes appartiennent à {PUBLISHER.name} ou à ceux qui en ont permis l&apos;usage. Vous avez un droit personnel et gratuit d&apos;utiliser le site comme le
            disent ces conditions, pas de le copier, le vendre ou le republier, ni ses jeux.
          </P>
          <P>
            Ce que vous écrivez (un nom, une bio, un message, un retour) vous appartient. En l&apos;envoyant, vous nous permettez de le montrer aux personnes à qui il est destiné et, pour un retour, de
            l&apos;utiliser pour améliorer le site, sans vous payer.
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
      title: "Est-ce gratuit ?",
      tldr: "Oui. Rien ne peut être acheté aujourd'hui.",
      body: <P>Le site est gratuit. Rien ne peut être acheté et rien n&apos;est facturé. Avant qu&apos;une offre payante ouvre, son prix, sa facturation et sa résiliation seront publiés et ces conditions mises à jour.</P>,
    },
    {
      id: "responsibility",
      title: "De quoi sommes-nous responsables ?",
      tldr: "Nous faisons de notre mieux, mais le site peut avoir des erreurs ou être indisponible. Vos droits de consommateur restent entiers.",
      body: (
        <>
          <P>
            Nous faisons de notre mieux pour que le site tourne, mais nous ne pouvons pas promettre qu&apos;il sera toujours disponible ni sans erreur, et une partie en cours peut être perdue. Le site est fourni tel
            quel. Dans la mesure permise par la loi, nous ne sommes pas responsables des pertes indirectes ni de ce que disent ou font les autres joueurs.
          </P>
          <P>Rien de tout cela ne limite les droits que la loi vous donne, notamment en tant que consommateur, ni notre responsabilité quand la loi ne permet pas de la limiter.</P>
        </>
      ),
    },
    {
      id: "ending",
      title: "Comment partir ?",
      tldr: "Supprimez votre compte quand vous voulez. Nous pouvons le fermer si vous enfreignez ces conditions.",
      body: (
        <P>
          Vous pouvez arrêter d&apos;utiliser le site à tout moment et supprimer votre compte dans vos paramètres. Il est fermé tout de suite, et vous avez {ACCOUNT_DELETION_GRACE_DAYS} jours pour le rouvrir avec
          le lien que nous vous envoyons par e-mail. Si vous ne pouvez pas, écrivez à <Mail />. Nous pouvons suspendre ou arrêter votre accès si vous enfreignez ces conditions ou la loi, ou si nous arrêtons le service, et
          quand nous le pouvons, nous vous disons pourquoi.
        </P>
      ),
    },
    {
      id: "changes",
      title: "Et si ces conditions changent ?",
      tldr: "Nous vous prévenons sur le site avant qu'un changement qui vous concerne s'applique.",
      body: <P>Nous pouvons mettre à jour ces conditions quand le site évolue. Si un changement vous concerne, nous le disons sur le site avant qu&apos;il s&apos;applique. Si vous continuez à utiliser le site ensuite, vous acceptez les nouvelles conditions.</P>,
    },
    {
      id: "contact",
      title: "Comment nous joindre ?",
      tldr: "Une seule adresse pour toutes vos questions.",
      body: <P>Pour toute question sur ces conditions, écrivez à <Mail />.</P>,
    },
  ],
}
