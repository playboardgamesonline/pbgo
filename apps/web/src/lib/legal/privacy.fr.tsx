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

const jours = (n: number) => `${n} ${n === 1 ? "jour" : "jours"}`

/** The Privacy Policy in French: the same text as `privacy.en.tsx`, line for line. A change to one is made to the other in the same pull request. */
export const PRIVACY_FR: LegalDoc = {
  title: "Politique de confidentialité",
  description: `Les données personnelles que ${SITE_NAME} collecte, pourquoi, qui les voit, combien de temps elles sont gardées et ce que vous pouvez y faire.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      Cette politique explique quelles données personnelles {SITE_NAME} collecte quand vous utilisez le site, pourquoi, qui les voit, combien de temps nous les gardons et ce que vous pouvez y faire. Ce que le
      site garde sur votre appareil est dans la partie <Here to="cookies">Cookies</Here>.
    </P>
  ),
  sections: [
    {
      id: "who-we-are",
      title: "Qui sommes-nous ?",
      tldr: "Nous faisons tourner le site et répondons de ce qui arrive à vos données.",
      body: (
        <P>
          {SITE_NAME} est édité par <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>, qui décide pourquoi et comment les données décrites ici sont utilisées. Pour toute question ou demande sur vos
          données, écrivez à <Mail />.
        </P>
      ),
    },
    {
      id: "what-we-collect",
      title: "Que collectons-nous ?",
      tldr: "Ce qu'il faut pour jouer : un nom à une table, et un peu plus si vous créez un compte.",
      body: (
        <>
          <Sub>Quand vous visitez le site</Sub>
          <P>
            Comme pour tout site web, notre hébergeur reçoit votre adresse IP, votre navigateur et votre type d&apos;appareil, la page demandée et l&apos;heure, pour vous envoyer la page et bloquer les
            abus. Les images et vidéos des jeux sont chargées depuis le service qui les stocke, qui reçoit votre adresse IP de la même façon. Rien n&apos;est gardé sur votre appareil à votre arrivée.
          </P>

          <Sub>Quand vous jouez</Sub>
          <Bullets
            items={[
              <>
                <Lead>Un identifiant de joueur.</Lead> Un cookie garde un secret aléatoire pour chaque jeu, pendant 30 jours. Les tables utilisent un code tiré de ce secret par un hachage à sens
                unique : il vous reconnaît à votre table pour que vous puissiez partir et revenir, et il ne dit pas qui vous êtes.
              </>,
              <>
                <Lead>Votre nom à la table.</Lead> En invité, le pseudo que vous tapez (20 caractères au plus). Avec un compte, votre nom d&apos;utilisateur, votre tag (les quatre chiffres qui le suivent,
                comme dans Alex#0042) et l&apos;adresse de votre photo.
              </>,
              <>
                <Lead>La table.</Lead> Son code, qui y est assis, ses options et ses réglages, l&apos;état de la partie (les cartes et, dans certains jeux, ce que les joueurs écrivent ou dessinent), les
                coups joués, un journal de ce qui s&apos;est passé et la dernière fois que chaque joueur a été vu.
              </>,
              <>
                <Lead>Le résultat d&apos;une partie.</Lead> Le jeu, quand elle s&apos;est terminée, sa durée, ses options et, pour chaque place, le rang, le score et l&apos;issue, avec le nom et la
                photo affichés. La place d&apos;un membre est liée à son compte ; celle d&apos;un invité n&apos;est liée à personne.
              </>,
              <>
                <Lead>Le chat.</Lead> Les messages et réactions passent par notre serveur jusqu&apos;aux joueurs de la table. Ils ne sont pas enregistrés.
              </>,
            ]}
          />

          <Sub>Quand vous avez un compte</Sub>
          <Bullets
            items={[
              <>
                <Lead>La connexion.</Lead> Avec Google ou Discord, ils nous donnent un identifiant, votre adresse e-mail, votre nom et votre photo. Avec Steam, le numéro de votre compte Steam, le nom et la
                photo de votre profil (Steam ne donne pas d&apos;adresse, nous en inventons donc une qui ne peut recevoir aucun e-mail). Avec un compte e-mail, votre adresse, une forme brouillée de votre mot de
                passe et un nom d&apos;affichage si vous en donnez un. Nous ne voyons jamais votre mot de passe chez un fournisseur. Vous pouvez aussi lier Twitch, qui ne sert pas à se connecter.
              </>,
              <>
                <Lead>Votre profil.</Lead> Une page publique avec votre nom d&apos;utilisateur et votre tag, votre photo, le mois de votre inscription et votre niveau, plus ce que vous choisissez d&apos;ajouter
                (pronoms, une localisation, jusqu&apos;à cinq jeux préférés, une courte bio, les langues que vous parlez). Sauf si vous masquez votre historique, elle montre aussi vos rangs, vos chiffres et
                vos dix dernières parties. Nous demandons aux moteurs de recherche de ne pas la référencer. Pour trouver une ville, notre serveur envoie les lettres que vous tapez à un service de cartes, qui
                ne sait jamais qui vous êtes.
              </>,
              <>
                <Lead>Vos paramètres.</Lead> Votre langue, vos choix d&apos;affichage et de notifications, les aides que vous avez désactivées et, si vous les donnez, votre pays ou votre région (privés) et votre date
                de naissance.
              </>,
              <>
                <Lead>Votre date de naissance.</Lead> Demandée seulement pour jouer à un jeu ou une extension qui a une limite d&apos;âge. Vous la donnez une fois et nous vous croyons sur parole. Elle est gardée
                à part, lue seulement par notre serveur, et jamais montrée aux autres joueurs. Une date de moins de 13 ans est refusée.
              </>,
              <>
                <Lead>La sécurité.</Lead> Vos sessions et un journal des connexions avec votre adresse IP, tenus par notre service de connexion. Si vous activez la connexion en deux étapes, il garde
                le secret de votre application d&apos;authentification ; nous ne voyons jamais ses codes.
              </>,
              <>
                <Lead>Vos parties.</Lead> Vos totaux dans chaque jeu (parties, victoires, temps de jeu), votre expérience et votre niveau et, pour les parties classées, vos points de rang et une cote
                cachée, jamais affichée ni envoyée à votre navigateur. Les meilleurs joueurs d&apos;un jeu sont listés sur sa page.
              </>,
              <>
                <Lead>Votre présence.</Lead> Tant qu&apos;un onglet du site est ouvert et visible, l&apos;heure à laquelle vous avez été vu pour la dernière fois, pour compter les joueurs en ligne et montrer
                à vos amis que vous êtes là.
              </>,
            ]}
          />

          <Sub>Amis, messages et groupes</Sub>
          <P>
            Nous gardons qui sont vos amis et depuis quand, les demandes en attente et les membres que vous bloquez. Vos messages à un ami sont enregistrés avec le moment où ils ont été écrits et lus : seuls
            votre ami et vous les voyez, mais ils ne sont pas chiffrés de bout en bout, nos serveurs peuvent donc les lire pour les remettre. Nous ne les lisons pas autrement et nous ne nous en servons pas pour les
            statistiques. Pour un groupe, nous gardons qui le mène et qui en fait partie et, pour une invitation, qui l&apos;a envoyée à qui, pour quoi et ce qu&apos;elle est devenue.
          </P>

          <Sub>E-mails</Sub>
          <P>
            Nous vous envoyons ce dont votre compte a besoin : le code qui confirme votre adresse, le lien qui rouvre un compte fermé, une demande d&apos;ami (vous pouvez les désactiver) et, si vous le demandez en
            signalant un bug, un e-mail le jour où il est corrigé. Seulement avec votre accord : la newsletter, et un e-mail quand un jeu que vous attendez sort. Pour ceux-là, nous gardons quand et où vous avez
            accepté, et les mots que vous avez acceptés. Sans compte, vous pouvez laisser votre adresse pour un jeu à venir : notre prestataire d&apos;e-mails la garde, vous demande d&apos;abord de la confirmer,
            et chaque e-mail contient un lien de désinscription.
          </P>

          <Sub>Retours et sondages</Sub>
          <P>
            Le bouton de retour nous envoie votre message et, si vous les ajoutez, une adresse e-mail et une capture d&apos;écran, avec la page où vous étiez, votre table, votre pseudo, votre navigateur et une
            empreinte de votre adresse IP qui sert seulement à limiter le nombre de messages par personne. De temps en temps, nous pouvons vous demander de noter une partie ou ce que vous pensez du site : votre
            réponse et votre commentaire vont à notre service de statistiques.
          </P>

          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              Pour voir comment le site est utilisé et corriger ce qui casse, nous comptons ce qui se passe aux tables (avec votre identifiant de joueur et le nom sous lequel vous jouez), quelques
              événements avec un code à usage unique, et les pages que vous visitez, les clics, les temps de chargement et les erreurs, sans aucun identifiant et avec les adresses IP supprimées.
              Seulement si vous acceptez, nous gardons un identifiant sur votre appareil et nous enregistrons des visites, avec ce que vous tapez masqué. Le détail est dans la partie{" "}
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
      title: "Comment utilisons-nous vos données ?",
      tldr: "Pour faire tourner le site et le protéger. Les statistiques et les e-mails, seulement avec votre accord.",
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
      title: "Qui voit vos données ?",
      tldr: "Les joueurs de votre table, les visiteurs de votre profil public et les quelques services qui font tourner le site. Rien n'est vendu.",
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
              ...(ANALYTICS_ENABLED ? [["PostHog", "Statistiques", "Union européenne"]] : []),
              ["Sanity", "Stocke les textes, images et vidéos des jeux", "Réseau mondial"],
              ["Geoapify", "Trouve les villes du profil, à partir des lettres que notre serveur envoie", "Chypre"],
              ["Google, Discord, Steam (Valve), Twitch", "Connexion et comptes liés, seulement si vous les utilisez", "Les leurs"],
            ]}
          />
          <P>Nous ne vendons pas vos données. Nous ne les donnons à une autorité que quand la loi l&apos;exige.</P>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Et les cookies ?",
      tldr: "Seulement ce dont le site a besoin et les choix que vous faites. Les cookies de statistiques, seulement si vous acceptez.",
      body: (
        <>
          <P>
            Un cookie est un petit fichier que votre navigateur garde pour un site. Le stockage local et le stockage de session sont des espaces semblables que seul le site qui y a écrit peut lire. Nous
            appelons les trois &laquo;&nbsp;cookies&nbsp;&raquo;. Rien n&apos;est écrit à votre arrivée : seulement quand vous faites ce qui en a besoin, ou quand vous répondez au bandeau des cookies. Aucun
            cookie publicitaire, aucun suivi d&apos;un site à l&apos;autre.
          </P>
          <Sub>Ce dont le site a besoin</Sub>
          <P>Ils font marcher le site, ils ne demandent donc pas d&apos;accord.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["<game>_player", "Vous reconnaît à votre table pour que vous puissiez partir et revenir (un par jeu). Envoyé à ce site seulement, illisible par les scripts des pages.", "30 jours"],
              ["sb-…", "Vous garde connecté, et tient une connexion ou une inscription en cours.", "Tant que vous restez connecté, 400 jours au plus"],
              ["pbgo-steam-state", "Relie le retour de Steam au navigateur qui a lancé la connexion.", "10 minutes"],
              ["pbgo_email_code", "Vérifie le code envoyé par e-mail quand vous ajoutez une adresse à un compte Steam. Garde l'adresse et une preuve brouillée, jamais le code.", "10 minutes"],
              ["pbgo-consent", "Votre réponse au bandeau des cookies et sa date.", "13 mois, puis nous vous redemandons"],
              ["pbgo:queue", "Votre recherche de table, pour qu'un rechargement de la page ne la perde pas.", "Jusqu'à la fermeture de l'onglet"],
              ["gamemaster_session", "Ouvre l'administration, pour la personne qui fait tourner le site. Les visiteurs ne l'ont jamais.", "7 jours"],
            ]}
          />
          <Sub>Vos choix sur cet appareil</Sub>
          <P>Ils retiennent ce que vous avez choisi, pour que le site s&apos;affiche et sonne comme vous l&apos;avez laissé.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["pbgo-locale", "Votre langue.", "1 an"],
              ["pbgo-motion, pbgo-transparency", "Si le site réduit ses animations et rend opaques les surfaces transparentes (aucun avec « Comme mon appareil »).", "1 an"],
              ["<game>:profile, :sound, :music, :volumes", "Votre pseudo et vos réglages de son dans un jeu.", "Jusqu'à ce que vous vidiez votre navigateur"],
              ["pbgo:aids-off, pbgo:folded-games, pbgo:closed-launches", "Les aides de jeu désactivées, les jeux repliés dans votre liste d'amis, les annonces de nouveaux jeux fermées.", "Jusqu'à ce que vous vidiez votre navigateur"],
              ["pbgo:session-rating, pbgo:platform-survey", "Quand cet appareil a été invité pour la dernière fois à noter une partie ou le site, pour que la question reste rare. Jamais envoyé.", "Jusqu'à ce que vous vidiez votre navigateur"],
            ]}
          />
          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <Bullets
              items={[
                <>
                  <Lead>Quoi que vous choisissiez</Lead>, nous comptons ce qui se passe aux tables avec un code tiré de votre cookie de joueur, jamais un pseudo ni un message du chat ; quelques événements, comme
                  une connexion, avec un code à usage unique ; et les pages visitées, sans aucun identifiant sur votre appareil. Les codes de table et les noms dans les adresses de profil sont retirés.
                </>,
                <>
                  <Lead>Si vous acceptez</Lead>, un identifiant aléatoire est gardé dans un cookie et dans le stockage local (des noms qui commencent par{" "}
                  <span className="font-mono text-sm">ph_</span>), pour savoir quand le même navigateur revient, et vos visites peuvent être enregistrées pour voir où les gens bloquent. Ce que vous tapez,
                  le chat et les pseudos sont masqués, mais un plateau de jeu est enregistré tel qu&apos;il est affiché.
                </>,
                <>
                  <Lead>Si vous refusez</Lead>, rien n&apos;est gardé pour les statistiques et rien n&apos;est enregistré.
                </>,
              ]}
            />
          ) : null}
          <P>
            Les plateaux de jeu mesurent aussi leur audience, anonymement et sans cookie. Le choix « marketing » du bandeau ne change rien pour l&apos;instant : le site n&apos;utilise aucun cookie
            marketing, et nous vous redemanderons avant d&apos;en utiliser un.
          </P>
          <P>
            {ANALYTICS_ENABLED && (
              <>
                Changez votre réponse à tout moment avec <Consent>ce lien</Consent> ou depuis le menu des paramètres d&apos;un jeu.{" "}
              </>
            )}
            Vous pouvez aussi supprimer les cookies dans les réglages de votre navigateur ; le site oublie alors vos choix sur cet appareil.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "Comment protégeons-nous vos données ?",
      tldr: "La connexion est chiffrée et seuls nos serveurs peuvent lire la base de données.",
      body: (
        <P>
          La connexion au site est chiffrée. Votre navigateur ne peut pas lire la base de données : seuls nos serveurs le peuvent. Les mots de passe sont stockés brouillés, les captures d&apos;écran dans
          un espace privé, et le chat n&apos;est pas enregistré du tout.
        </P>
      ),
    },
    {
      id: "how-long",
      title: "Combien de temps les gardons-nous ?",
      tldr: "Chaque type de données a sa durée, listée ci-dessous. Votre compte reste jusqu'à ce que vous le supprimiez.",
      body: (
        <>
          <LegalTable
            head={["Données", "Durée"]}
            rows={[
              ["Votre compte, votre profil, vos paramètres, vos parties, vos rangs, vos amis et vos blocages", `Jusqu'à la suppression de votre compte, puis ${jours(ACCOUNT_DELETION_GRACE_DAYS)} au cas où vous le rouvririez`],
              [
                "Une table",
                `Supprimée quand son dernier joueur part, sinon ${jours(TABLE_RETENTION_DAYS)} après le dernier coup (${ABANDONED_TABLE_HOURS} heures pour une partie que personne n'a finie). Les cartes cachées et le journal d'une partie finie : ${FINISHED_STATE_RETENTION_HOURS} heures`,
              ],
              ["Le chat", "Pas enregistré"],
              ["Les places d'une partie qui ne comptait pas pour le classement", `${UNRANKED_SEAT_RETENTION_MONTHS} mois, puis seuls les totaux restent`],
              ["Les messages", jours(MESSAGE_RETENTION_DAYS)],
              ["Les demandes d'ami sans réponse", jours(FRIEND_REQUEST_RETENTION_DAYS)],
              ["Les invitations", jours(INVITATION_RETENTION_DAYS)],
              ["Un groupe", `Jusqu'à ce qu'il ait moins de deux membres, ou que personne n'y ait été vu depuis ${jours(GROUP_IDLE_DAYS)}`],
              ["Votre dernière présence en ligne", jours(PRESENCE_RETENTION_DAYS)],
              ["Les retours et captures d'écran", `${FEEDBACK_RETENTION_MONTHS} mois`],
              ...(ANALYTICS_ENABLED ? [["Les statistiques", "12 mois ; les enregistrements de session 30 jours"]] : []),
              ["Les sessions et le journal des connexions", "Jusqu'à votre déconnexion ; le journal peu de temps"],
            ]}
          />
          <P>Un nettoyage tourne chaque nuit. Le résultat d&apos;une partie finie ne nomme personne et il est gardé ; les places des parties classées restent tant que le compte existe.</P>
        </>
      ),
    },
    {
      id: "deleting-your-account",
      title: "Comment supprimer votre compte ?",
      tldr: `Depuis vos paramètres. Vous avez ${ACCOUNT_DELETION_GRACE_DAYS} jours pour changer d'avis.`,
      body: (
        <>
          <P>
            Vous supprimez votre compte vous-même, dans vos paramètres. Il est fermé tout de suite et nous vous envoyons par e-mail un lien qui le rouvre pendant {jours(ACCOUNT_DELETION_GRACE_DAYS)}. Ensuite,
            il est supprimé avec tout ce qu&apos;il contient, et vos parties restent comme celles d&apos;un joueur supprimé, sans votre nom ni votre photo. Un compte créé avec Steam n&apos;a pas
            d&apos;adresse e-mail : ajoutez-en une dans vos paramètres d&apos;abord, ou écrivez-nous.
          </P>
          <P>
            Quelques éléments restent le temps qu&apos;ils sont gardés ailleurs : les statistiques, qui portent un identifiant de joueur et jamais votre compte (écrivez-nous et nous effaçons le nom qui y est
            lié), la trace que notre prestataire d&apos;e-mails garde de ce qu&apos;il a envoyé, et les journaux techniques de notre hébergeur.
          </P>
        </>
      ),
    },
    {
      id: "children",
      title: "Et les enfants ?",
      tldr: "Le site est destiné aux personnes de 13 ans et plus.",
      body: (
        <P>
          Le site est destiné aux personnes de 13 ans et plus. Si vous pensez qu&apos;un enfant de moins de 13 ans nous a donné des données, écrivez à <Mail /> et nous les supprimons.
        </P>
      ),
    },
    {
      id: "your-rights",
      title: "Quels sont vos droits ?",
      tldr: "Vous pouvez voir, corriger, supprimer ou récupérer vos données, et vous opposer à ce que nous en faisons.",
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
      title: "Vos données quittent-elles l'UE ?",
      tldr: "Une partie oui, avec les garanties que la loi demande.",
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
      title: "Et si cette politique change ?",
      tldr: "Nous vous prévenons sur le site avant qu'un changement qui vous concerne s'applique.",
      body: <P>Nous mettons à jour cette politique quand le site change ce qu&apos;il fait de vos données. Si un changement vous concerne, nous le disons sur le site avant qu&apos;il s&apos;applique.</P>,
    },
    {
      id: "contact",
      title: "Comment nous joindre ?",
      tldr: "Une seule adresse pour toutes vos questions.",
      body: <P>
          Pour toute question sur cette politique ou sur vos données, écrivez à <Mail />. Nous répondons sous un mois.
        </P>,
    },
  ],
}
