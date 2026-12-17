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
  description: `Les données personnelles que ${SITE_NAME} collecte, pourquoi, qui les voit, combien de temps elles sont gardées et ce que tu peux y faire.`,
  updated: "2026-12-17",
  draft: true,
  intro: (
    <P>
      Cette politique explique quelles données personnelles {SITE_NAME} collecte quand tu utilises le site, pourquoi, qui les voit, combien de temps on les garde et ce que tu peux y faire. Ce que le
      site garde sur ton appareil est dans la partie <Here to="cookies">Cookies</Here>.
    </P>
  ),
  summary: [
    { title: "Pas besoin de compte", text: "Tu peux jouer en invité, avec un pseudo et rien d'autre." },
    { title: "Pas de pub, rien de vendu", text: "On ne vend jamais tes données et on ne s'en sert jamais pour de la publicité." },
    { title: "Les statistiques, si tu veux", text: "Rien n'est gardé sur ton appareil pour les statistiques sans ton accord, et tu peux changer d'avis." },
    { title: "Tu gardes la main", text: "Supprime ton compte depuis tes paramètres, ou écris-nous pour voir, corriger ou effacer tes données." },
  ],
  sections: [
    {
      id: "who-we-are",
      title: "Qui sommes-nous",
      body: (
        <P>
          {SITE_NAME} est édité par <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>, qui décide pourquoi et comment les données décrites ici sont utilisées. Pour toute question ou demande sur tes
          données, écris à <Mail />.
        </P>
      ),
    },
    {
      id: "what-we-collect",
      title: "Ce que l'on collecte",
      body: (
        <>
          <Sub>Quand tu visites le site</Sub>
          <P>
            Comme pour tout site web, notre hébergeur reçoit ton adresse IP, ton navigateur et ton type d&apos;appareil, la page demandée et l&apos;heure, pour t&apos;envoyer la page et bloquer les
            abus. Les images et vidéos des jeux sont chargées depuis le service qui les stocke, qui reçoit ton adresse IP de la même façon. Rien n&apos;est gardé sur ton appareil à ton arrivée.
          </P>

          <Sub>Quand tu joues</Sub>
          <Bullets
            items={[
              <>
                <Lead>Un identifiant de joueur.</Lead> Un cookie garde un secret aléatoire pour chaque jeu, pendant 30 jours. Les tables utilisent un code tiré de ce secret par un hachage à sens
                unique : il te reconnaît à ta table pour que tu puisses partir et revenir, et il ne dit pas qui tu es.
              </>,
              <>
                <Lead>Ton nom à la table.</Lead> En invité, le pseudo que tu tapes (20 caractères au plus). Avec un compte, ton nom d&apos;utilisateur, ton tag (les quatre chiffres qui le suivent,
                comme dans Alex#0042) et l&apos;adresse de ta photo.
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

          <Sub>Quand tu as un compte</Sub>
          <Bullets
            items={[
              <>
                <Lead>La connexion.</Lead> Avec Google ou Discord, ils nous donnent un identifiant, ton adresse e-mail, ton nom et ta photo. Avec Steam, le numéro de ton compte Steam, le nom et la
                photo de ton profil (Steam ne donne pas d&apos;adresse, on en invente donc une qui ne peut recevoir aucun e-mail). Avec un compte e-mail, ton adresse, une forme brouillée de ton mot de
                passe et un nom d&apos;affichage si tu en donnes un. On ne voit jamais ton mot de passe chez un fournisseur. Tu peux aussi lier Twitch, qui ne sert pas à se connecter.
              </>,
              <>
                <Lead>Ton profil.</Lead> Une page publique avec ton nom d&apos;utilisateur et ton tag, ta photo, le mois de ton inscription et ton niveau, plus ce que tu choisis d&apos;ajouter
                (pronoms, une localisation, jusqu&apos;à cinq jeux préférés, une courte bio, les langues que tu parles). Sauf si tu masques ton historique, elle montre aussi tes rangs, tes chiffres et
                tes dix dernières parties. On demande aux moteurs de recherche de ne pas la référencer. Pour trouver une ville, notre serveur envoie les lettres que tu tapes à un service de cartes, qui
                ne sait jamais qui tu es.
              </>,
              <>
                <Lead>Tes paramètres.</Lead> Ta langue, tes choix d&apos;affichage et de notifications, les aides que tu as désactivées et, si tu les donnes, ton pays ou ta région (privés) et ta date
                de naissance.
              </>,
              <>
                <Lead>Ta date de naissance.</Lead> Demandée seulement pour jouer à un jeu ou une extension qui a une limite d&apos;âge. Tu la donnes une fois et on te croit sur parole. Elle est gardée
                à part, lue seulement par notre serveur, et jamais montrée aux autres joueurs. Une date de moins de 13 ans est refusée.
              </>,
              <>
                <Lead>La sécurité.</Lead> Tes sessions et un journal des connexions avec ton adresse IP, tenus par notre service de connexion. Si tu actives la connexion en deux étapes, il garde
                le secret de ton application d&apos;authentification ; on ne voit jamais ses codes.
              </>,
              <>
                <Lead>Tes parties.</Lead> Tes totaux dans chaque jeu (parties, victoires, temps de jeu), ton expérience et ton niveau et, pour les parties classées, tes points de rang et une cote
                cachée, jamais affichée ni envoyée à ton navigateur. Les meilleurs joueurs d&apos;un jeu sont listés sur sa page.
              </>,
              <>
                <Lead>Ta présence.</Lead> Tant qu&apos;un onglet du site est ouvert et visible, l&apos;heure à laquelle tu as été vu pour la dernière fois, pour compter les joueurs en ligne et montrer
                à tes amis que tu es là.
              </>,
            ]}
          />

          <Sub>Amis, messages et groupes</Sub>
          <P>
            On garde qui sont tes amis et depuis quand, les demandes en attente et les membres que tu bloques. Tes messages à un ami sont enregistrés avec le moment où ils ont été écrits et lus : vous
            seuls les voyez, mais ils ne sont pas chiffrés de bout en bout, nos serveurs peuvent donc les lire pour les remettre. On ne les lit pas autrement et on ne s&apos;en sert pas pour les
            statistiques. Pour un groupe, on garde qui le mène et qui en fait partie et, pour une invitation, qui l&apos;a envoyée à qui, pour quoi et ce qu&apos;elle est devenue.
          </P>

          <Sub>E-mails</Sub>
          <P>
            On t&apos;envoie ce dont ton compte a besoin : le code qui confirme ton adresse, le lien qui rouvre un compte fermé, une demande d&apos;ami (tu peux les désactiver) et, si tu le demandes en
            signalant un bug, un e-mail le jour où il est corrigé. Seulement avec ton accord : la newsletter, et un e-mail quand un jeu que tu attends sort. Pour ceux-là, on garde quand et où tu as
            accepté, et les mots que tu as acceptés. Sans compte, tu peux laisser ton adresse pour un jeu à venir : notre prestataire d&apos;e-mails la garde, te demande d&apos;abord de la confirmer,
            et chaque e-mail contient un lien de désinscription.
          </P>

          <Sub>Retours et sondages</Sub>
          <P>
            Le bouton de retour nous envoie ton message et, si tu les ajoutes, une adresse e-mail et une capture d&apos;écran, avec la page où tu étais, ta table, ton pseudo, ton navigateur et une
            empreinte de ton adresse IP qui sert seulement à limiter le nombre de messages par personne. De temps en temps, on peut te demander de noter une partie ou ce que tu penses du site : ta
            réponse et ton commentaire vont à notre service de statistiques.
          </P>

          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <P>
              Pour voir comment le site est utilisé et corriger ce qui casse, on compte ce qui se passe aux tables (avec ton identifiant de joueur et le nom sous lequel tu joues), quelques
              événements avec un code à usage unique, et les pages que tu visites, les clics, les temps de chargement et les erreurs, sans aucun identifiant et avec les adresses IP supprimées.
              Seulement si tu acceptes, on garde un identifiant sur ton appareil et on enregistre des visites, avec ce que tu tapes masqué. Le détail est dans la partie{" "}
              <Here to="cookies">Cookies</Here>.
            </P>
          ) : (
            <P>Les plateaux de jeu comptent les visites sans cookie et sans garder d&apos;identifiant.</P>
          )}
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <>
          <P>
            Un cookie est un petit fichier que ton navigateur garde pour un site. Le stockage local et le stockage de session sont des espaces semblables que seul le site qui y a écrit peut lire. On
            appelle les trois &laquo;&nbsp;cookies&nbsp;&raquo;. Rien n&apos;est écrit à ton arrivée : seulement quand tu fais ce qui en a besoin, ou quand tu réponds au bandeau des cookies. Aucun
            cookie publicitaire, aucun suivi d&apos;un site à l&apos;autre.
          </P>
          <Sub>Ce dont le site a besoin</Sub>
          <P>Ils font marcher le site, ils ne demandent donc pas d&apos;accord.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["<game>_player", "Te reconnaît à ta table pour que tu puisses partir et revenir (un par jeu). Envoyé à ce site seulement, illisible par les scripts des pages.", "30 jours"],
              ["sb-…", "Te garde connecté, et tient une connexion ou une inscription en cours.", "Tant que tu restes connecté, 400 jours au plus"],
              ["pbgo-steam-state", "Relie le retour de Steam au navigateur qui a lancé la connexion.", "10 minutes"],
              ["pbgo_email_code", "Vérifie le code envoyé par e-mail quand tu ajoutes une adresse à un compte Steam. Garde l'adresse et une preuve brouillée, jamais le code.", "10 minutes"],
              ["pbgo-consent", "Ta réponse au bandeau des cookies et sa date.", "13 mois, puis on te redemande"],
              ["pbgo:queue", "Ta recherche de table, pour qu'un rechargement de la page ne la perde pas.", "Jusqu'à la fermeture de l'onglet"],
              ["gamemaster_session", "Ouvre l'administration, pour la personne qui fait tourner le site. Les visiteurs ne l'ont jamais.", "7 jours"],
            ]}
          />
          <Sub>Tes choix sur cet appareil</Sub>
          <P>Ils retiennent ce que tu as choisi, pour que le site s&apos;affiche et sonne comme tu l&apos;as laissé.</P>
          <LegalTable
            mono
            head={["Nom", "À quoi il sert", "Durée"]}
            rows={[
              ["pbgo-locale", "Ta langue.", "1 an"],
              ["pbgo-motion, pbgo-transparency", "Si le site réduit ses animations et rend opaques les surfaces transparentes (aucun avec « Comme mon appareil »).", "1 an"],
              ["<game>:profile, :sound, :music, :volumes", "Ton pseudo et tes réglages de son dans un jeu.", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:aids-off, pbgo:folded-games, pbgo:closed-launches", "Les aides de jeu désactivées, les jeux repliés dans ta liste d'amis, les annonces de nouveaux jeux fermées.", "Jusqu'à ce que tu vides ton navigateur"],
              ["pbgo:session-rating, pbgo:platform-survey", "Quand cet appareil a été invité pour la dernière fois à noter une partie ou le site, pour que la question reste rare. Jamais envoyé.", "Jusqu'à ce que tu vides ton navigateur"],
            ]}
          />
          <Sub>Statistiques</Sub>
          {ANALYTICS_ENABLED ? (
            <Bullets
              items={[
                <>
                  <Lead>Quoi que tu choisisses</Lead>, on compte ce qui se passe aux tables avec un code tiré de ton cookie de joueur, jamais un pseudo ni un message du chat ; quelques événements, comme
                  une connexion, avec un code à usage unique ; et les pages visitées, sans aucun identifiant sur ton appareil. Les codes de table et les noms dans les adresses de profil sont retirés.
                </>,
                <>
                  <Lead>Si tu acceptes</Lead>, un identifiant aléatoire est gardé dans un cookie et dans le stockage local (des noms qui commencent par{" "}
                  <span className="font-mono text-sm">ph_</span>), pour savoir quand le même navigateur revient, et tes visites peuvent être enregistrées pour voir où les gens bloquent. Ce que tu tapes,
                  le chat et les pseudos sont masqués, mais un plateau de jeu est enregistré tel qu&apos;il est affiché.
                </>,
                <>
                  <Lead>Si tu refuses</Lead>, rien n&apos;est gardé pour les statistiques et rien n&apos;est enregistré.
                </>,
              ]}
            />
          ) : null}
          <P>
            Les plateaux de jeu mesurent aussi leur audience, anonymement et sans cookie. Le choix « marketing » du bandeau ne change rien pour l&apos;instant : le site n&apos;utilise aucun cookie
            marketing, et on te redemandera avant d&apos;en utiliser un.
          </P>
          <P>
            {ANALYTICS_ENABLED && (
              <>
                Change ta réponse à tout moment avec <Consent>ce lien</Consent> ou depuis le menu des paramètres d&apos;un jeu.{" "}
              </>
            )}
            Tu peux aussi supprimer les cookies dans les réglages de ton navigateur ; le site oublie alors tes choix sur cet appareil.
          </P>
        </>
      ),
    },
    {
      id: "why",
      title: "Pourquoi on les utilise",
      body: (
        <>
          <P>La loi demande une raison pour chaque usage de données personnelles. Les nôtres sont :</P>
          <Bullets
            items={[
              <>
                <Lead>Te rendre le service</Lead> : t&apos;asseoir à une table, te connecter, garder tes paramètres, tes parties et ton rang, et vérifier ton âge quand un jeu le demande.
              </>,
              <>
                <Lead>Notre intérêt légitime</Lead> à avoir un site sûr qui marche : limiter les requêtes, bloquer les abus, les journaux techniques, les retours, compter ce qui se passe aux tables pour
                corriger les jeux, et garder un compte supprimé {jours(ACCOUNT_DELETION_GRACE_DAYS)} au cas où tu changerais d&apos;avis. Tu peux t&apos;y opposer.
              </>,
              <>
                <Lead>Ton consentement</Lead> pour {ANALYTICS_ENABLED ? "l'identifiant de statistiques et l'enregistrement des sessions, " : ""}la newsletter, l&apos;e-mail d&apos;un jeu que tu attends
                et le pays ou la région que tu indiques. Tu peux le retirer à tout moment.
              </>,
            ]}
          />
          <P>
            Les données d&apos;un compte sont nécessaires pour en avoir un, et ta date de naissance seulement pour jouer à un jeu qui la demande. On ne prend aucune décision automatisée qui ait sur toi
            un effet juridique ou similaire.
          </P>
        </>
      ),
    },
    {
      id: "who-sees-it",
      title: "Qui les voit",
      body: (
        <>
          <Bullets
            items={[
              <>
                <Lead>Les joueurs de ta table</Lead> voient ton nom, ta photo et tes messages du chat.
              </>,
              <>
                <Lead>Tous les visiteurs</Lead> peuvent voir ton profil public, une table publique qui attend des joueurs avec les noms et photos des gens assis, et les meilleurs joueurs de chaque jeu.
              </>,
              <>
                <Lead>Tes amis</Lead> voient si tu es en ligne et à quel jeu tu joues, jamais une table ni son code. <Lead>Les membres de ton groupe</Lead> voient la même chose, ainsi que ton nom et ta
                photo. Quelqu&apos;un que tu bloques ne voit rien de toi.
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
              ["Google, Discord, Steam (Valve), Twitch", "Connexion et comptes liés, seulement si tu les utilises", "Les leurs"],
            ]}
          />
          <P>On ne vend pas tes données. On ne les donne à une autorité que quand la loi l&apos;exige.</P>
        </>
      ),
    },
    {
      id: "outside-the-eu",
      title: "Hors de l'Union européenne",
      body: (
        <P>
          Nos serveurs et notre base de données sont en France{ANALYTICS_ENABLED ? ", et le cloud de PostHog est dans l'UE" : ""}. Mais plusieurs des entreprises ci-dessus sont basées aux États-Unis ou
          y ont leur maison mère, Loops y garde ses registres, et les images des jeux et des joueurs viennent de serveurs du monde entier. Ces transferts sont encadrés par les clauses contractuelles types
          de la Commission européenne ou par le Data Privacy Framework UE–États-Unis.
        </P>
      ),
    },
    {
      id: "how-long",
      title: "Combien de temps on les garde",
      body: (
        <>
          <LegalTable
            head={["Données", "Durée"]}
            rows={[
              ["Ton compte, ton profil, tes paramètres, tes parties, tes rangs, tes amis et tes blocages", `Jusqu'à la suppression de ton compte, puis ${jours(ACCOUNT_DELETION_GRACE_DAYS)} au cas où tu le rouvrirais`],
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
              ["Ta dernière présence en ligne", jours(PRESENCE_RETENTION_DAYS)],
              ["Les retours et captures d'écran", `${FEEDBACK_RETENTION_MONTHS} mois`],
              ...(ANALYTICS_ENABLED ? [["Les statistiques", "12 mois ; les enregistrements de session 30 jours"]] : []),
              ["Les sessions et le journal des connexions", "Jusqu'à ta déconnexion ; le journal peu de temps"],
            ]}
          />
          <P>Un nettoyage tourne chaque nuit. Le résultat d&apos;une partie finie ne nomme personne et il est gardé ; les places des parties classées restent tant que le compte existe.</P>
        </>
      ),
    },
    {
      id: "deleting-your-account",
      title: "Supprimer ton compte",
      body: (
        <>
          <P>
            Tu supprimes ton compte toi-même, dans tes paramètres. Il est fermé tout de suite et on t&apos;envoie par e-mail un lien qui le rouvre pendant {jours(ACCOUNT_DELETION_GRACE_DAYS)}. Ensuite,
            il est supprimé avec tout ce qu&apos;il contient, et tes parties restent comme celles d&apos;un joueur supprimé, sans ton nom ni ta photo. Un compte créé avec Steam n&apos;a pas
            d&apos;adresse e-mail : ajoutes-en une dans tes paramètres d&apos;abord, ou écris-nous.
          </P>
          <P>
            Quelques éléments restent le temps qu&apos;ils sont gardés ailleurs : les statistiques, qui portent un identifiant de joueur et jamais ton compte (écris-nous et on efface le nom qui y est
            lié), la trace que notre prestataire d&apos;e-mails garde de ce qu&apos;il a envoyé, et les journaux techniques de notre hébergeur.
          </P>
        </>
      ),
    },
    {
      id: "your-rights",
      title: "Tes droits",
      body: (
        <>
          <P>
            Tu peux demander à voir les données qu&apos;on a sur toi, à les corriger, les supprimer, limiter leur usage ou les recevoir dans un format réutilisable, et tu peux t&apos;opposer à ce
            qu&apos;on fait au titre de notre intérêt légitime.{" "}
            {ANALYTICS_ENABLED && (
              <>
                Tu peux retirer ton accord aux statistiques à tout moment avec <Consent>ce lien</Consent>.
              </>
            )}
          </P>
          <P>
            Écris à <Mail />, depuis l&apos;adresse de ton compte si tu en as un (pour un compte Steam, envoie le lien de ton profil Steam). On répond sous un mois. En invité, tu n&apos;es qu&apos;un
            code aléatoire : on ne peut retrouver tes données que si tu nous donnes le lien de la table et le pseudo utilisé.
          </P>
          <P>
            Si tu penses qu&apos;on ne respecte pas tes droits, tu peux te plaindre à la <Out href="https://www.cnil.fr">CNIL</Out>, l&apos;autorité française de protection des données, ou à celle de
            ton pays.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "Sécurité",
      body: (
        <P>
          La connexion au site est chiffrée. Ton navigateur ne peut pas lire la base de données : seuls nos serveurs le peuvent. Les mots de passe sont stockés brouillés, les captures d&apos;écran dans
          un espace privé, et le chat n&apos;est pas enregistré du tout.
        </P>
      ),
    },
    {
      id: "children",
      title: "Enfants",
      body: (
        <P>
          Le site est destiné aux personnes de 13 ans et plus. Si tu penses qu&apos;un enfant de moins de 13 ans nous a donné des données, écris à <Mail /> et on les supprime.
        </P>
      ),
    },
    {
      id: "changes",
      title: "Modifications",
      body: <P>On met à jour cette politique quand le site change ce qu&apos;il fait de tes données. Si un changement te concerne, on le dit sur le site avant qu&apos;il s&apos;applique.</P>,
    },
  ],
}
