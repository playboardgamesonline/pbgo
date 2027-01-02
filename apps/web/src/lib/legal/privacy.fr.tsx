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

const jours = (n: number) => `${n} ${n === 1 ? "jour" : "jours"}`

/** The Privacy Policy in French: the same text as `privacy.en.tsx`, line for line. A change to one is made to the other in the same pull request. */
export const PRIVACY_FR: LegalDoc = {
  title: "Politique de confidentialité",
  description: `Les données personnelles que ${SITE_NAME} collecte, pourquoi, qui les voit, combien de temps elles sont gardées et ce que vous pouvez y faire.`,
  updated: "2027-01-02",
  draft: false,
  intro: (
    <P>
      Cette politique explique quelles données personnelles {SITE_NAME} collecte quand vous utilisez le site, pourquoi, qui les voit, combien de temps nous les gardons et ce que vous pouvez y faire. Ce que le
      site garde sur votre appareil est dans la partie <Here to="cookies">Cookies</Here>.
    </P>
  ),
  sections: [
    {
      id: "who-we-are",
      title: "Qui nous sommes",
      body: (
        <P>
          {SITE_NAME} est édité par <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>, qui décide pourquoi et comment les données décrites ici sont utilisées. Pour toute question ou demande sur vos
          données, écrivez à <Mail />.
        </P>
      ),
    },
    {
      id: "what-we-collect",
      title: "Données collectées",
      body: (
        <>
          <Sub>Quand vous visitez le site</Sub>
          <P>Comme pour tout site web, nos serveurs reçoivent votre adresse IP, votre navigateur et la page demandée, pour vous l&apos;envoyer et bloquer les abus.</P>

          <Sub>Quand vous jouez</Sub>
          <P>
            Le nom et la photo sous lesquels vous jouez, les tables où vous vous asseyez et ce qui s&apos;y passe (coups, scores, résultats), et un cookie qui vous reconnaît à votre table. Le chat va aux
            joueurs de votre table et n&apos;est pas enregistré. Si vous partagez l&apos;image d&apos;une partie terminée sur un réseau social, l&apos;image, avec les noms de la table, est gardée sur une page que toute
            personne qui a le lien peut voir.
          </P>

          <Sub>Quand vous cherchez un jeu</Sub>
          <P>Les mots que vous tapez dans la recherche, comptés par jour sans votre nom, votre compte ni votre adresse IP, pour choisir les prochains jeux (notre intérêt légitime). Si vous indiquez qu&apos;un jeu que nous n&apos;avons pas encore vous intéresse, nous gardons ce jeu avec votre compte ou, en invité, avec un code aléatoire de votre appareil.</P>

          <Sub>Quand vous avez un compte</Sub>
          <Bullets
            items={[
              <>
                <Lead>La connexion.</Lead> Votre adresse e-mail, ou ce que Google, Discord ou Steam nous transmettent (un identifiant, votre nom et votre photo). Nous ne voyons jamais votre mot de passe.
              </>,
              <>
                <Lead>Votre profil.</Lead> Votre nom d&apos;utilisateur, votre photo, votre niveau et ce que vous choisissez d&apos;ajouter. Il est public ; vous pouvez le réserver à vos amis et masquer votre activité.
              </>,
              <>
                <Lead>Vos parties.</Lead> Vos résultats, vos rangs et vos chiffres dans chaque jeu, et les jeux que vous ajoutez à vos favoris.
              </>,
              <>
                <Lead>Vos paramètres.</Lead> Vos préférences et, si vous les donnez, votre pays et votre date de naissance. Votre date de naissance n&apos;est demandée que pour les jeux qui ont une limite
                d&apos;âge, et elle n&apos;est jamais montrée aux autres joueurs. Nous gardons aussi la version de nos conditions que vous avez acceptée, et quand.
              </>,
              <>
                <Lead>Amis et messages.</Lead> Vos amis, vos groupes et vos messages. Seuls votre ami et vous voyez un message, mais les messages ne sont pas chiffrés de bout en bout.
              </>,
              <>
                <Lead>La sécurité.</Lead> Vos sessions et un journal de vos connexions, avec votre adresse IP.
              </>,
              <>
                <Lead>Votre présence.</Lead> La dernière fois que vous avez été vu, pour montrer à vos amis que vous êtes là.
              </>,
            ]}
          />

          <Sub>E-mails</Sub>
          <P>Ce dont votre compte a besoin, les changements de nos conditions et, seulement si vous l&apos;acceptez, la newsletter ou l&apos;annonce de la sortie d&apos;un jeu que vous attendez.</P>

          <Sub>Retours</Sub>
          <P>Ce que vous envoyez avec le bouton de retour ou un sondage : votre message et, si vous les ajoutez, votre adresse e-mail et une capture d&apos;écran.</P>

          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              Comment le site est utilisé : pages, clics, erreurs et ce qui se passe aux tables. Ce qui vous suit d&apos;une visite à l&apos;autre, seulement si vous l&apos;acceptez. Voir{" "}
              <Here to="cookies">Cookies</Here>.
            </P>
          ) : (
            <P>Les plateaux de jeu comptent les visites sans cookie et sans garder d&apos;identifiant.</P>
          )}
        </>
      ),
    },
    {
      id: "why",
      title: "Utilisation de vos données",
      body: (
        <>
          <P>La loi demande une raison pour chaque usage de données personnelles. Les nôtres sont :</P>
          <Bullets
            items={[
              <>
                <Lead>Vous rendre le service</Lead> : vous asseoir à une table, vous connecter, garder vos paramètres, vos parties et votre rang, et vérifier votre âge quand un jeu le demande.
              </>,
              <>
                <Lead>Notre intérêt légitime</Lead> à avoir un site sûr qui marche : limiter les requêtes, bloquer les abus, les journaux techniques, les retours, compter ce qui se passe aux tables pour
                corriger les jeux, et garder un compte supprimé {jours(ACCOUNT_DELETION_GRACE_DAYS)} au cas où vous changeriez d&apos;avis. Vous pouvez vous y opposer.
              </>,
              <>
                <Lead>Votre consentement</Lead> pour {ANALYTICS_ENABLED ? "l'identifiant de statistiques et l'enregistrement des sessions, " : ""}la newsletter, l&apos;e-mail d&apos;un jeu que vous attendez
                et le pays ou la région que vous indiquez. Vous pouvez le retirer à tout moment.
              </>,
            ]}
          />
          <P>
            Les données d&apos;un compte sont nécessaires pour en avoir un, et votre date de naissance seulement pour jouer à un jeu qui la demande. Nous ne prenons aucune décision automatisée qui ait sur vous
            un effet juridique ou similaire.
          </P>
        </>
      ),
    },
    {
      id: "who-sees-it",
      title: "Destinataires",
      body: (
        <>
          <Bullets
            items={[
              <>
                <Lead>Les joueurs de votre table</Lead> voient votre nom, votre photo et vos messages du chat.
              </>,
              <>
                <Lead>Tous les visiteurs</Lead> peuvent voir votre profil public, une table publique qui attend des joueurs avec les noms et photos des gens assis, et les meilleurs joueurs de chaque jeu.
              </>,
              <>
                <Lead>Vos amis</Lead> voient si vous êtes en ligne et à quel jeu vous jouez, jamais une table ni son code. <Lead>Les membres de votre groupe</Lead> voient la même chose, ainsi que votre nom et votre
                photo. Quelqu&apos;un que vous bloquez ne voit rien de vous.
              </>,
              <>
                <Lead>La personne qui fait tourner le site</Lead> peut lire la base de données et les retours.
              </>,
            ]}
          />
          <P>Quelques entreprises nous aident à faire tourner le site et traitent les données selon nos instructions. Les fournisseurs de connexion agissent pour leur propre compte, selon leurs propres règles.</P>
          <LegalTable
            head={["Service", "Ce qu'il fait", "Où"]}
            rows={[
              ["Vercel", "Héberge le site et fait tourner ses serveurs", "Paris"],
              ["Supabase", "Base de données, connexion et mises à jour en direct des tables", "Paris"],
              ["Loops", "Envoie les e-mails du site et la newsletter", "États-Unis"],
              ["Slack", "Prévient la personne qui gère le site d'un nouveau compte (nom, adresse e-mail, page d'où il a été créé) et d'une partie qui commence", "États-Unis"],
              ...(ANALYTICS_ENABLED ? [["PostHog", "Statistiques", "Union européenne"]] : []),
              ["Google Drive", "Garde quelques vidéos de parties, sans aucun nom", "États-Unis"],
              ["Sanity", "Stocke les textes, images et vidéos des jeux", "Réseau mondial"],
              ["Geoapify", "Trouve les villes du profil, à partir des lettres que notre serveur envoie", "Chypre"],
              ["BoardGameGeek", "Trouve des jeux dans la recherche, à partir des mots que notre serveur envoie", "États-Unis"],
              ["Google, Discord, Steam (Valve), Twitch", "Connexion et comptes liés, seulement si vous les utilisez", "Les leurs"],
            ]}
          />
          <P>Nous ne vendons pas vos données. Nous ne les donnons à une autorité que quand la loi l&apos;exige.</P>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <>
          <P>
            Nous appelons &laquo;&nbsp;cookies&nbsp;&raquo; les cookies et les espaces de stockage semblables de votre navigateur. Rien n&apos;est gardé à votre arrivée, seulement quand vous faites quelque
            chose qui en a besoin. Aucune publicité, aucun suivi d&apos;un site à l&apos;autre.
          </P>
          <Sub>Ce dont le site a besoin</Sub>
          <P>Ils font marcher le site, ils ne demandent donc pas d&apos;accord.</P>
          <LegalTable
            head={["À quoi il sert", "Durée"]}
            rows={[
              ["Vous reconnaître à votre table", "30 jours"],
              ["Vous garder connecté", "Tant que vous restez connecté"],
              ["Terminer une connexion avec Steam ou la vérification d'une adresse e-mail", "10 minutes"],
              ["Retenir votre réponse au bandeau des cookies", "13 mois"],
              ["Garder votre recherche de table", "Jusqu'à la fermeture de l'onglet"],
              ["Garder la table que vous ouvrez ou rejoignez pendant votre connexion, ou votre choix de continuer en invité", "Jusqu'à la fermeture de l'onglet"],
              ["Retenir les jeux qui vous intéressent", "Jusqu'à ce que vous vidiez votre navigateur"],
            ]}
          />
          <Sub>Vos choix sur cet appareil</Sub>
          <P>Ils retiennent vos préférences (votre langue, votre pseudo et votre avatar d&apos;invité, vos réglages d&apos;affichage, votre son, les annonces que vous avez fermées) pendant un an, ou jusqu&apos;à ce que vous vidiez votre navigateur.</P>
          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              Quoi que vous choisissiez, nous comptons les visites et ce qui se passe aux tables, sans rien garder sur votre appareil qui vous suive. Seulement si vous acceptez, nous gardons un identifiant
              sur votre appareil et enregistrons certaines visites, avec ce que vous tapez masqué. Si vous refusez, rien
              n&apos;est gardé. Si vous avez accepté et êtes connecté, cet identifiant est lié à votre compte, pour que nous puissions vous
              ouvrir une nouveauté avant tout le monde.
            </P>
          ) : (
            <P>Les plateaux de jeu comptent les visites anonymement, sans cookie.</P>
          )}
          <P>
            {ANALYTICS_ENABLED && (
              <>
                Changez votre réponse à tout moment avec <Consent>ce lien</Consent>.{" "}
              </>
            )}
            Vous pouvez aussi supprimer les cookies dans les réglages de votre navigateur.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "Sécurité",
      body: (
        <P>
          La connexion au site est chiffrée. Votre navigateur ne peut pas lire la base de données : seuls nos serveurs le peuvent. Les mots de passe sont stockés brouillés, les captures d&apos;écran dans
          un espace privé, et le chat n&apos;est pas enregistré du tout.
        </P>
      ),
    },
    {
      id: "how-long",
      title: "Durée de conservation",
      body: (
        <>
          <LegalTable
            head={["Données", "Durée"]}
            rows={[
              ["Votre compte et tout ce qu'il contient", `Jusqu'à sa suppression, puis ${jours(ACCOUNT_DELETION_GRACE_DAYS)} au cas où vous changeriez d'avis`],
              ["Une table", `Jusqu'au départ de son dernier joueur, ${jours(TABLE_RETENTION_DAYS)} au plus`],
              ["Le chat", "Pas enregistré"],
              ["Les parties non classées", `${UNRANKED_SEAT_RETENTION_MONTHS} mois, puis seuls vos totaux restent`],
              ["Les messages", jours(MESSAGE_RETENTION_DAYS)],
              ["Les images de parties partagées", jours(SHARE_PICTURE_RETENTION_DAYS)],
              ["Les demandes d'ami sans réponse", jours(FRIEND_REQUEST_RETENTION_DAYS)],
              ["Les invitations", jours(INVITATION_RETENTION_DAYS)],
              ["Les groupes", `${jours(GROUP_IDLE_DAYS)} sans activité au plus`],
              ["Votre dernière présence en ligne", jours(PRESENCE_RETENTION_DAYS)],
              ["Les mots recherchés et les jeux qui vous intéressent", `${SEARCH_RETENTION_MONTHS} mois`],
              ["Les retours et captures d'écran", `${FEEDBACK_RETENTION_MONTHS} mois`],
              ...(ANALYTICS_ENABLED ? [["Les statistiques", "12 mois ; les enregistrements de session 30 jours. Quelques vidéos de parties, sans aucun nom, peuvent être gardées plus longtemps pour l'histoire du site."]] : []),
              ["L'avis que nous recevons quand vous créez un compte", jours(SIGNUP_NOTICE_RETENTION_DAYS)],
              ["Les sessions", "Jusqu'à votre déconnexion"],
            ]}
          />
        </>
      ),
    },
    {
      id: "deleting-your-account",
      title: "Suppression du compte",
      body: (
        <>
          <P>
            Vous supprimez votre compte vous-même, dans vos paramètres. Il est fermé tout de suite et nous vous envoyons par e-mail un lien qui le rouvre pendant {jours(ACCOUNT_DELETION_GRACE_DAYS)}. Ensuite,
            il est supprimé avec tout ce qu&apos;il contient, et vos anciennes parties n&apos;affichent plus votre nom ni votre photo.
          </P>
          <P>Les statistiques, la trace des e-mails envoyés et les journaux techniques restent le temps de leur conservation. Écrivez-nous si vous voulez qu&apos;ils soient effacés plus tôt.</P>
        </>
      ),
    },
    {
      id: "children",
      title: "Enfants",
      body: (
        <P>
          Le site est destiné aux personnes de 13 ans et plus. Si vous pensez qu&apos;un enfant de moins de 13 ans nous a donné des données, écrivez à <Mail /> et nous les supprimons.
        </P>
      ),
    },
    {
      id: "your-rights",
      title: "Vos droits",
      body: (
        <>
          <P>
            Vous pouvez demander à voir les données que nous avons sur vous, à les corriger, les supprimer, limiter leur usage ou les recevoir dans un format réutilisable, et vous pouvez vous opposer à ce
            que nous faisons au titre de notre intérêt légitime.{" "}
            {ANALYTICS_ENABLED && (
              <>
                Vous pouvez retirer votre accord aux statistiques à tout moment avec <Consent>ce lien</Consent>.
              </>
            )}
          </P>
          <P>
            Écrivez à <Mail />, depuis l&apos;adresse de votre compte si vous en avez un (pour un compte Steam, envoyez le lien de votre profil Steam). Nous répondons sous un mois. En invité, vous n&apos;êtes qu&apos;un
            code aléatoire : nous ne pouvons retrouver vos données que si vous nous donnez le lien de la table et le pseudo utilisé.
          </P>
          <P>
            Si vous pensez que nous ne respectons pas vos droits, vous pouvez vous plaindre à la <Out href="https://www.cnil.fr">CNIL</Out>, l&apos;autorité française de protection des données, ou à celle de
            votre pays.
          </P>
        </>
      ),
    },
    {
      id: "outside-the-eu",
      title: "Transferts hors de l'UE",
      body: (
        <P>
          Nos serveurs et notre base de données sont en France{ANALYTICS_ENABLED ? ", et le cloud de PostHog est dans l'UE" : ""}. Mais plusieurs des entreprises ci-dessus sont basées aux États-Unis ou
          y ont leur maison mère, Loops y garde ses registres, et les images des jeux et des joueurs viennent de serveurs du monde entier. Ces transferts sont encadrés par les clauses contractuelles types
          de la Commission européenne ou par le Data Privacy Framework UE–États-Unis.
        </P>
      ),
    },
    {
      id: "changes",
      title: "Modifications",
      body: <P>Nous mettons à jour cette politique quand le site change ce qu&apos;il fait de vos données. Si un changement vous concerne, nous le disons sur le site avant qu&apos;il s&apos;applique.</P>,
    },
    {
      id: "contact",
      title: "Contact",
      body: <P>
          Pour toute question sur cette politique ou sur vos données, écrivez à <Mail />. Nous répondons sous un mois.
        </P>,
    },
  ],
}
