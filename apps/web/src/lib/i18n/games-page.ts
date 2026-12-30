import type { SiteLocale } from "./locales"
import { plural } from "./plural"

// The words of what `/games` has beside its rows, in each language of the hub: the new games at the top, the figure of the Top 10, the interlude of the open tables and the game put forward between two rows. The names of the rows are `HUB_TEXTS`'.
//
// Arabic, Bengali and Hindi are a first translation that a native speaker has yet to read again.

export type GamesPageTexts = {
  /** The games at the top of the page, to a screen reader, and the badge of each. */
  newGames: string
  isNew: string
  /** The button of a small cover that brings its game to the top. */
  show: (game: string) => string
  /** The row of the most played games. */
  top: string
  /** How many different people finished a game in the last 30 days, under its card in that row. */
  players: (count: number) => string
  /** The interlude of the open tables: the line under its title, and the button of a table. */
  tablesHint: string
  join: string
  allTables: string
  /** The same interlude while no table is open. */
  openOne: string
  openOneHint: string
  /** What is over the name of the game put forward between two rows. */
  spotlight: string
}

const number = (locale: SiteLocale, count: number) => new Intl.NumberFormat(locale).format(count)

export const GAMES_PAGE_TEXTS: Record<SiteLocale, GamesPageTexts> = {
  en: {
    newGames: "New games", isNew: "New", show: (game) => `Show ${game}`, top: "Top 10 right now",
    players: (n) => `${number("en", n)} ${n === 1 ? "player" : "players"} in 30 days`,
    tablesHint: "These players are waiting for you.", join: "Join", allTables: "All tables",
    openOne: "Open a table", openOneHint: "Pick a game, then share the link with your friends or let anyone join.", spotlight: "In the spotlight",
  },
  fr: {
    newGames: "Nouveaux jeux", isNew: "Nouveau", show: (game) => `Afficher ${game}`, top: "Top 10 du moment",
    players: (n) => `${number("fr", n)} ${n < 2 ? "joueur" : "joueurs"} en 30 jours`,
    tablesHint: "Ces joueurs t'attendent.", join: "Rejoindre", allTables: "Toutes les tables",
    openOne: "Ouvre une table", openOneHint: "Choisis un jeu, puis partage le lien à tes amis ou laisse la table ouverte à tous.", spotlight: "Coup de projecteur",
  },
  es: {
    newGames: "Juegos nuevos", isNew: "Nuevo", show: (game) => `Mostrar ${game}`, top: "Top 10 del momento",
    players: (n) => `${number("es", n)} ${n === 1 ? "jugador" : "jugadores"} en 30 días`,
    tablesHint: "Estos jugadores te esperan.", join: "Unirse", allTables: "Todas las mesas",
    openOne: "Abre una mesa", openOneHint: "Elige un juego y comparte el enlace con tus amigos, o deja que se una cualquiera.", spotlight: "Juego destacado",
  },
  de: {
    newGames: "Neue Spiele", isNew: "Neu", show: (game) => `${game} anzeigen`, top: "Top 10 zurzeit",
    players: (n) => `${number("de", n)} Spieler in 30 Tagen`,
    tablesHint: "Diese Spieler warten auf dich.", join: "Beitreten", allTables: "Alle Tische",
    openOne: "Eröffne einen Tisch", openOneHint: "Wähle ein Spiel und teile den Link mit deinen Freunden, oder lass alle mitspielen.", spotlight: "Im Rampenlicht",
  },
  zh: {
    newGames: "新游戏", isNew: "新", show: (game) => `显示 ${game}`, top: "当前热门 Top 10",
    players: (n) => `30 天内 ${number("zh", n)} 名玩家`,
    tablesHint: "这些玩家正在等你。", join: "加入", allTables: "所有牌桌",
    openOne: "开一张牌桌", openOneHint: "选一款游戏，把链接分享给朋友，或让任何人加入。", spotlight: "焦点游戏",
  },
  ja: {
    newGames: "新しいゲーム", isNew: "新着", show: (game) => `${game}を表示`, top: "いま人気のTop 10",
    players: (n) => `30日間で${number("ja", n)}人がプレイ`,
    tablesHint: "プレイヤーが参加を待っています。", join: "参加する", allTables: "すべてのテーブル",
    openOne: "テーブルを開こう", openOneHint: "ゲームを選んで、友だちにリンクを送るか、誰でも参加できるようにしよう。", spotlight: "注目のゲーム",
  },
  ru: {
    newGames: "Новые игры", isNew: "Новинка", show: (game) => `Показать ${game}`, top: "Топ-10 сейчас",
    players: (n) => `${number("ru", n)} ${plural("ru", n, { one: "игрок", few: "игрока", many: "игроков", other: "игрока" })} за 30 дней`,
    tablesHint: "Эти игроки ждут тебя.", join: "Присоединиться", allTables: "Все столы",
    openOne: "Открой стол", openOneHint: "Выбери игру и отправь ссылку друзьям или открой стол для всех.", spotlight: "В центре внимания",
  },
  ar: {
    newGames: "ألعاب جديدة", isNew: "جديد", show: (game) => `عرض ${game}`, top: "أفضل 10 ألعاب الآن",
    players: (n) => `${number("ar", n)} ${plural("ar", n, { few: "لاعبين", many: "لاعبًا", other: "لاعب" })} خلال 30 يومًا`,
    tablesHint: "هؤلاء اللاعبون في انتظارك.", join: "انضم", allTables: "كل الطاولات",
    openOne: "افتح طاولة", openOneHint: "اختر لعبة ثم شارك الرابط مع أصدقائك، أو اجعل الطاولة مفتوحة للجميع.", spotlight: "تحت الضوء",
  },
  bn: {
    newGames: "নতুন গেম", isNew: "নতুন", show: (game) => `${game} দেখাও`, top: "এই মুহূর্তের সেরা ১০",
    players: (n) => `৩০ দিনে ${number("bn", n)} জন খেলোয়াড়`,
    tablesHint: "এই খেলোয়াড়রা তোমার অপেক্ষায় আছে।", join: "যোগ দাও", allTables: "সব টেবিল",
    openOne: "একটি টেবিল খোলো", openOneHint: "একটি গেম বেছে নাও, তারপর বন্ধুদের লিংক পাঠাও বা সবাইকে যোগ দিতে দাও।", spotlight: "আলোচিত গেম",
  },
  hi: {
    newGames: "नए गेम", isNew: "नया", show: (game) => `${game} दिखाओ`, top: "अभी के टॉप 10",
    players: (n) => `30 दिनों में ${number("hi", n)} खिलाड़ी`,
    tablesHint: "ये खिलाड़ी तुम्हारा इंतज़ार कर रहे हैं।", join: "शामिल हों", allTables: "सभी टेबल",
    openOne: "एक टेबल खोलो", openOneHint: "कोई गेम चुनो, फिर दोस्तों को लिंक भेजो या सबको शामिल होने दो।", spotlight: "खास गेम",
  },
  pt: {
    newGames: "Jogos novos", isNew: "Novo", show: (game) => `Mostrar ${game}`, top: "Top 10 do momento",
    players: (n) => `${number("pt", n)} ${n === 1 ? "jogador" : "jogadores"} em 30 dias`,
    tablesHint: "Estes jogadores esperam por você.", join: "Entrar", allTables: "Todas as mesas",
    openOne: "Abra uma mesa", openOneHint: "Escolha um jogo e compartilhe o link com seus amigos, ou deixe qualquer pessoa entrar.", spotlight: "Em destaque",
  },
  ko: {
    newGames: "새 게임", isNew: "새 게임", show: (game) => `${game} 보기`, top: "지금 인기 Top 10",
    players: (n) => `30일 동안 ${number("ko", n)}명 플레이`,
    tablesHint: "플레이어들이 기다리고 있습니다.", join: "참가", allTables: "모든 테이블",
    openOne: "테이블 열기", openOneHint: "게임을 고르고 친구에게 링크를 보내거나 누구나 참가할 수 있게 하세요.", spotlight: "주목할 게임",
  },
}
