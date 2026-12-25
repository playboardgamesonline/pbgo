// The two phrases that a game's page is found by. They live in a file of their own, with no import, so that `pnpm check:production` (run by Node itself, which cannot load `seo.ts`: its imports have no
// extension) says exactly the words that the page says: `seo.ts` re-exports them and builds the page's title and description from them, and the checks of production read them from here.

/**
 * The languages a game's page is written in, each at an address of its own: English at `/game/<slug>`, every other language of the hub under its code (`/fr/game/<slug>`, `/ja/game/<slug>`). The page in a language is for the
 * searches made in it ("jouer à Skyjo en ligne"): its title, heading, description, last line and the words of the hub around them are in it. It is indexed only where the game has a description in that language (`gameLocales`).
 */
export const PAGE_LOCALES = ["en", "fr", "es", "de", "zh", "ja", "ru", "ar", "bn", "hi", "pt", "ko"] as const
export type PageLocale = (typeof PAGE_LOCALES)[number]

/** The address of a page of the hub in a language: the path as it is in English, under `/<code>` in any other. */
export const localePath = (path: string, locale: PageLocale) => (locale === "en" ? path : `/${locale}${path === "/" ? "" : path}`)

const TITLES: Record<PageLocale, (name: string) => string> = {
  en: (name) => `Play ${name} online`,
  fr: (name) => `Jouer à ${name} en ligne`,
  es: (name) => `Jugar a ${name} online`,
  de: (name) => `${name} online spielen`,
  zh: (name) => `在线玩 ${name}`,
  ja: (name) => `${name}をオンラインでプレイ`,
  ru: (name) => `Играть в ${name} онлайн`,
  ar: (name) => `العب ${name} عبر الإنترنت`,
  bn: (name) => `অনলাইনে ${name} খেলো`,
  hi: (name) => `${name} ऑनलाइन खेलो`,
  pt: (name) => `Jogar ${name} online`,
  ko: (name) => `${name} 온라인 플레이`,
}

/** The phrase that a game's page is found by, "Play Courtisans online" ("Jouer à Courtisans en ligne"): its title in search results and its heading. */
export const playTitle = (name: string, locale: PageLocale = "en") => TITLES[locale](name)

const FREE_TITLES: Record<PageLocale, (name: string) => string> = {
  en: (name) => `Play ${name} online for free`,
  fr: (name) => `Jouer à ${name} en ligne gratuitement`,
  es: (name) => `Jugar a ${name} online gratis`,
  de: (name) => `${name} kostenlos online spielen`,
  zh: (name) => `免费在线玩 ${name}`,
  ja: (name) => `${name}を無料でオンラインプレイ`,
  ru: (name) => `Играть в ${name} онлайн бесплатно`,
  ar: (name) => `العب ${name} عبر الإنترنت مجانًا`,
  bn: (name) => `অনলাইনে বিনামূল্যে ${name} খেলো`,
  hi: (name) => `${name} ऑनलाइन मुफ़्त खेलो`,
  pt: (name) => `Jogar ${name} online grátis`,
  ko: (name) => `${name} 온라인 무료 플레이`,
}

/**
 * The title of a game's page in search results. A live game's says that it is free, the word many of the searches carry ("skyjo kostenlos spielen", "flip 7 online free"); a game to come
 * keeps the bare phrase, since nothing can be played there yet. The heading of the page stays `playTitle`.
 */
export const searchTitle = ({ name, live }: { name: string; live: boolean }, locale: PageLocale = "en") => (live ? FREE_TITLES[locale](name) : playTitle(name, locale))

const LEADS: Record<PageLocale, { live: (name: string) => string; soon: (name: string) => string }> = {
  en: { live: (name) => `Play ${name} online for free, no download, with friends and players from around the world.`, soon: (name) => `Play ${name} online, coming soon.` },
  fr: { live: (name) => `Jouez à ${name} en ligne gratuitement et sans téléchargement, avec vos amis et des joueurs du monde entier.`, soon: (name) => `Jouer à ${name} en ligne : bientôt disponible.` },
  es: { live: (name) => `Juega a ${name} online gratis y sin descargas, con amigos y jugadores de todo el mundo.`, soon: (name) => `Jugar a ${name} online: próximamente.` },
  de: { live: (name) => `Spiel ${name} kostenlos online, ohne Download, mit Freunden und Spielern aus aller Welt.`, soon: (name) => `${name} online spielen: demnächst.` },
  zh: { live: (name) => `免费在线玩 ${name}，无需下载，和朋友以及世界各地的玩家一起。`, soon: (name) => `在线玩 ${name}：即将推出。` },
  ja: { live: (name) => `${name}を無料・ダウンロード不要でオンラインプレイ。友達や世界中のプレイヤーと遊べます。`, soon: (name) => `${name}をオンラインでプレイ：近日公開。` },
  ru: { live: (name) => `Играй в ${name} онлайн бесплатно и без загрузки, с друзьями и игроками со всего мира.`, soon: (name) => `Играть в ${name} онлайн: скоро.` },
  ar: { live: (name) => `العب ${name} عبر الإنترنت مجانًا ودون تنزيل، مع أصدقائك ولاعبين من حول العالم.`, soon: (name) => `العب ${name} عبر الإنترنت: قريبًا.` },
  bn: { live: (name) => `বিনামূল্যে, কিছু ডাউনলোড না করে অনলাইনে ${name} খেলো, বন্ধুদের আর সারা বিশ্বের খেলোয়াড়দের সাথে।`, soon: (name) => `অনলাইনে ${name} খেলো: শীঘ্রই আসছে।` },
  hi: { live: (name) => `${name} ऑनलाइन मुफ़्त खेलो, बिना डाउनलोड, दोस्तों और दुनिया भर के खिलाड़ियों के साथ।`, soon: (name) => `${name} ऑनलाइन खेलो: जल्द आ रहा है।` },
  pt: { live: (name) => `Jogue ${name} online de graça, sem download, com amigos e jogadores do mundo todo.`, soon: (name) => `Jogar ${name} online: em breve.` },
  ko: { live: (name) => `${name}을(를) 다운로드 없이 무료로, 친구들과 전 세계 플레이어와 함께 온라인으로 즐기세요.`, soon: (name) => `${name} 온라인 플레이: 출시 예정.` },
}

/**
 * The sentence that opens the description of a game's page in search results and on social cards: it starts with the phrase, "Play Courtisans
 * online". A game that is not live cannot be played yet, and its description says it is coming soon, so that a search result never promises a
 * table that is not there (the line of the page itself, `playLine`, is the same for every game: the page says the rest).
 */
export const playLead = ({ name, live }: { name: string; live: boolean }, locale: PageLocale = "en") => (live ? LEADS[locale].live(name) : LEADS[locale].soon(name))
