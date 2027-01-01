import type { GameEntry } from "@pbgo/core/lib/binding"

/**
 * Every game served by apps/web, at playboardgamesonline.app/game/<slug> (`/<slug>` rewrites to it). Pure data: the hub, the sitemap and the router
 * read it without loading any game. The game's code is loaded on demand: `LOADERS` (server, `./index.ts`) and
 * `RUNTIMES` (client, `./runtime.tsx`), keyed by the same slugs.
 *
 * `live`: playable in production (else its home page says "coming soon"; every game stays playable outside production).
 * `indexable`: listed in the sitemap and without `noindex`. Set both when the game goes live.
 * `beta`: a live game still being polished wears a "Beta" badge on the hub (owner: Skull King, Flip 7: With a Vengeance, Pili Pili, The Game, The Mind, Skull and Présages).
 */
export const GAMES = [
  {
    slug: "courtisans",
    name: "Courtisans",
    names: { es: "Cortesanos", de: "Hof-Verrat", ja: "クルティザン", ru: "Придворные", pt: "Cortesãos", ko: "궁신" },
    tagline: "The Queen's banquet, online with friends.",
    players: { min: 2, max: 5 },
    duration: { min: 30, max: 30 },
    sanityProjectId: "2lo2f5sv",
    live: true,
    indexable: true,
    aids: ["card-powers"],
  },
  {
    slug: "6-nimmt",
    name: "6 nimmt!",
    names: { fr: "6 qui prend !", es: "¡Toma 6!", zh: "谁是牛头王", ja: "ニムト", ru: "Корова 006", pt: "Pega em 6!", ko: "젝스 님트!" },
    tagline: "The bullheads card game, online.",
    players: { min: 2, max: 10 },
    sanityProjectId: "t5dwtve1",
    live: false,
    indexable: false,
  },
  {
    slug: "7-wonders",
    name: "7 Wonders",
    names: { zh: "七大奇迹", ja: "世界の七不思議", ru: "7 Чудес", ko: "7 원더스" },
    tagline: "Build a wonder of the ancient world, online.",
    players: { min: 3, max: 7 },
    sanityProjectId: "xpof03pw",
    live: false,
    indexable: false,
  },
  {
    slug: "cry-baby",
    name: "Cry Baby",
    names: { fr: "Chouineurs", es: "Lloricas", ja: "クライ・ベイビィ" },
    tagline: "The card game, online.",
    sanityProjectId: "o2gqqcvf",
    live: false,
    indexable: false,
  },
  {
    slug: "dracula-vs-van-helsing",
    name: "Dracula vs Van Helsing",
    names: { ru: "Дракула против Ван Хельсинга" },
    tagline: "The card duel between the vampire and the hunter, online.",
    players: { min: 2, max: 2 },
    sanityProjectId: "8kl9j1dh",
    live: false,
    indexable: false,
  },
  {
    slug: "exploding-kittens",
    name: "Exploding Kittens",
    names: { zh: "爆炸猫", ja: "こねこばくはつ", ru: "Взрывные котята", ko: "익스플로딩 키튼" },
    tagline: "The kitty-powered card game, online.",
    players: { min: 2, max: 5 },
    sanityProjectId: "iz9kkgyd",
    live: false,
    indexable: false,
  },
  {
    slug: "flip-7",
    name: "Flip 7",
    names: { zh: "7连翻", ja: "フリップ7", ar: "اقلب 7", ko: "플립 7" },
    tagline: "The press-your-luck card game, online.",
    players: { min: 3, max: 8 },
    sanityProjectId: "ky3exlhe",
    live: true,
    indexable: true,
    aids: ["card-powers", "discard-view"],
  },
  {
    slug: "hanabi",
    name: "Hanabi",
    names: { zh: "花火", ja: "花火", ru: "Ханаби", ko: "하나비" },
    tagline: "The cooperative fireworks card game by Antoine Bauza.",
    players: { min: 2, max: 5 },
    sanityProjectId: "ho5ap9a6",
    live: true,
    indexable: true,
    aids: ["clue-notes", "discard-view"],
  },
  {
    slug: "love-letter",
    name: "Love Letter",
    names: { zh: "情书", ja: "ラブレター", ru: "Тайное послание", ko: "러브 레터" },
    tagline: "The princess deduction card game, online.",
    players: { min: 2, max: 6 },
    sanityProjectId: "8h6tuu2t",
    live: true,
    indexable: true,
    aids: ["card-powers", "guess-hints", "unplayable-cards"],
  },
  {
    slug: "odin",
    name: "Odin",
    names: { zh: "维京怒火", ru: "Воины Одина", ko: "오딘" },
    tagline: "The Viking card game, online.",
    players: { min: 2, max: 6 },
    sanityProjectId: "xkfqz8gl",
    live: true,
    aids: ["unplayable-cards"],
    indexable: true,
  },
  {
    slug: "omens",
    name: "Omens",
    names: { fr: "Présages", de: "Vision", zh: "奥秘小队", ru: "Знамения", ko: "프리세이지" },
    tagline: "The card game of omens, online.",
    sanityProjectId: "093zdodk",
    players: { min: 4, max: 6 },
    aids: ["card-powers", "unplayable-cards"],
    live: true,
    indexable: true,
    beta: true,
    launchedAt: "2026-12-31",
  },
  {
    slug: "skull-king",
    name: "Skull King",
    names: { zh: "骷髅王", ja: "スカルキング", ko: "스컬킹" },
    tagline: "The pirate trick-taking game, online.",
    players: { min: 2, max: 8 },
    sanityProjectId: "k6kmi323",
    live: true,
    indexable: true,
    beta: true,
    aids: ["card-powers", "unplayable-cards"],
  },
  {
    slug: "sky-team",
    name: "Sky Team",
    names: { zh: "天合小队", ja: "スカイチーム", ru: "Крутое пике", ko: "스카이 팀" },
    tagline: "The cooperative two-player landing game, online.",
    players: { min: 2, max: 2 },
    sanityProjectId: "3hw190ly",
    live: false,
    indexable: false,
  },
  {
    slug: "skyjo",
    name: "Skyjo",
    tagline: "The family card game, online.",
    players: { min: 2, max: 8 },
    sanityProjectId: "0kx7tx6t",
    live: true,
    indexable: true,
  },
  {
    slug: "timebomb",
    name: "TimeBomb",
    tagline: "The bluffing and hidden-roles game, online.",
    players: { min: 4, max: 8 },
    sanityProjectId: "4rks8k3m",
    // Offline since 2026-12-20, at its publisher's request (Iello), while we talk with them.
    live: false,
    indexable: false,
  },
  {
    slug: "trio",
    name: "Trio",
    names: { zh: "回忆三重奏", ja: "トリオ", ru: "Трио", ko: "트리오" },
    tagline: "The memory and deduction game, online.",
    players: { min: 3, max: 6 },
    sanityProjectId: "pwo03jld",
    live: true,
    indexable: true,
  },
  {
    slug: "welcome-to",
    name: "Welcome To",
    names: { zh: "欢迎来到", ru: "Бумажные кварталы", pt: "Welcome to... Seu Lar Perfeito", ko: "웰컴 투..." },
    tagline: "The dream-neighbourhood flip & write, online.",
    players: { min: 1, max: 100 },
    sanityProjectId: "ljyif8yt",
    live: false,
    indexable: false,
  },
  {
    slug: "flip-7-vengeance",
    name: "Flip 7: With a Vengeance",
    names: { fr: "Flip 7 Vengeance", es: "Flip 7: Venganza", de: "Flip 7: Voll Fies!" },
    tagline: "Flip 7: With a Vengeance, online with friends.",
    players: { min: 3, max: 8 },
    sanityProjectId: "ztuwgkfd",
    live: true,
    indexable: true,
    beta: true,
    aids: ["card-powers", "discard-view"],
  },
  {
    slug: "dnup",
    name: "dnup",
    names: { zh: "反转王牌", ja: "ダウン・アップ", ru: "dnup: туда-сюда" },
    tagline: "dnup, online with friends.",
    players: { min: 2, max: 5 },
    duration: { min: 15, max: 15 },
    sanityProjectId: "mw8i8v45",
    live: true,
    aids: ["unplayable-cards"],
    indexable: true,
  },
  {
    slug: "pili-pili",
    name: "Pili Pili",
    tagline: "Pili Pili, online with friends.",
    players: { min: 2, max: 8 },
    sanityProjectId: "psdhn66g",
    aids: ["card-powers", "unplayable-cards"],
    live: true,
    indexable: true,
    beta: true,
    launchedAt: "2026-12-23",
  },
  {
    slug: "skull",
    name: "Skull",
    names: { zh: "骷髅牌", ja: "スカル", ar: "جمجمة", ko: "스컬" },
    tagline: "The bluffing game of flowers and skulls, online.",
    players: { min: 3, max: 6 },
    duration: { min: 45, max: 45 },
    sanityProjectId: "ducsuh8t",
    aids: [],
    live: true,
    indexable: true,
    beta: true,
    launchedAt: "2026-12-31",
  },
  {
    slug: "schadenfreude",
    name: "Schadenfreude",
    names: { ja: "シャーデンフロイデ" },
    tagline: "Schadenfreude, online with friends.",
    players: { min: 3, max: 5 },
    sanityProjectId: "cd3ps8i8",
    aids: ["unplayable-cards"],
    live: false,
    indexable: false,
  },
  {
    slug: "the-game",
    name: "The Game",
    names: { ja: "ザ・ゲーム", ko: "더 게임" },
    tagline: "The Game, online with friends.",
    sanityProjectId: "7o5sn0tg",
    live: true,
    indexable: true,
    beta: true,
    launchedAt: "2026-12-30",
    aids: ["unplayable-cards"],
  },
  {
    slug: "the-mind",
    name: "The Mind",
    names: { zh: "心灵同步", ja: "ザ・マインド", ru: "Разум", ko: "더 마인드" },
    tagline: "The Mind, online with friends.",
    sanityProjectId: "042cie4c",
    live: true,
    indexable: true,
    beta: true,
    launchedAt: "2026-12-30",
    aids: ["unplayable-cards"],
  },
] as const satisfies readonly GameEntry[]

export type GameSlug = (typeof GAMES)[number]["slug"]

/** Registry entry of a slug, null when no game has it. */
export const findGame = (slug: string): GameEntry | null => GAMES.find((g) => g.slug === slug) ?? null

/** Whether a game wears the "Beta" badge on the hub: a live game whose registry entry says `beta`. */
export const isBetaGame = (slug: string): boolean => {
  const game = findGame(slug)
  return game !== null && game.live && game.beta === true
}

/** Games shown on the hub: the live ones. */
export const listedGames = (): readonly GameEntry[] => GAMES.filter((g) => g.live)

/** How many days a game that went live is told as new on the front page of the hub (`HomeGameNotice`). */
export const LAUNCH_NOTICE_DAYS = 14

/** A game told as new: its slug, its name (and the ones it has in other languages: `gameNameIn`) and the day it went live. */
export type Launch = Pick<GameEntry, "slug" | "name" | "names"> & { at: string }

/**
 * The games that went live in the last `LAUNCH_NOTICE_DAYS` days (their `launchedAt`), the latest first: what the notice of the hub offers to close. A day that is not a date, or in the future, tells nothing. Pure, so that the notice and the
 * tests read it the same way.
 */
export function recentLaunches(now: Date, games: readonly GameEntry[] = GAMES, days = LAUNCH_NOTICE_DAYS): Launch[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return games
    .flatMap((game) => {
      if (!game.live || !game.launchedAt || !/^\d{4}-\d{2}-\d{2}$/.test(game.launchedAt)) return []
      const at = Date.parse(`${game.launchedAt}T00:00:00Z`)
      const age = (today - at) / 86_400_000
      return Number.isFinite(at) && age >= 0 && age < days ? [{ slug: game.slug, name: game.name, ...(game.names ? { names: game.names } : {}), at: game.launchedAt }] : []
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}
