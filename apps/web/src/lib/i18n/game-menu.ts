import type { SiteLocale } from "./locales"

// The words of the bar of a game's page on a phone (`GamePhoneBar`): the tiles and the rows of its menu that no other words say. Arabic, Bengali and Hindi want a native reader's pass.

export type GameMenuTexts = {
  /** The tiles at the top of the menu, one word each: the rules have the page's (`GamePageTexts`) */
  share: string
  favorite: string
  /** What the button of the menu says to a screen reader */
  more: string
  /** The member's own games of this game, on their career */
  history: string
  publisher: (name: string) => string
  bgg: string
  /** The toast when the address could be neither shared nor copied */
  shareFailed: string
}

export const GAME_MENU_TEXTS: Record<SiteLocale, GameMenuTexts> = {
  en: { share: "Share", favorite: "Favorite", more: "More actions", history: "My past games", publisher: (name) => `${name} website`, bgg: "BoardGameGeek page", shareFailed: "The link could not be copied." },
  fr: { share: "Partager", favorite: "Favori", more: "Plus d'actions", history: "Mes parties", publisher: (name) => `Site de ${name}`, bgg: "Fiche BoardGameGeek", shareFailed: "Le lien n'a pas pu être copié." },
  es: { share: "Compartir", favorite: "Favorito", more: "Más acciones", history: "Mis partidas", publisher: (name) => `Web de ${name}`, bgg: "Ficha en BoardGameGeek", shareFailed: "No se pudo copiar el enlace." },
  de: { share: "Teilen", favorite: "Favorit", more: "Weitere Aktionen", history: "Meine Partien", publisher: (name) => `Website von ${name}`, bgg: "Seite auf BoardGameGeek", shareFailed: "Der Link konnte nicht kopiert werden." },
  zh: { share: "分享", favorite: "收藏", more: "更多操作", history: "我的对局", publisher: (name) => `${name} 官网`, bgg: "BoardGameGeek 页面", shareFailed: "无法复制链接。" },
  ja: { share: "共有", favorite: "お気に入り", more: "その他の操作", history: "自分の対戦履歴", publisher: (name) => `${name} の公式サイト`, bgg: "BoardGameGeek のページ", shareFailed: "リンクをコピーできませんでした。" },
  ru: { share: "Поделиться", favorite: "Избранное", more: "Другие действия", history: "Мои партии", publisher: (name) => `Сайт ${name}`, bgg: "Страница на BoardGameGeek", shareFailed: "Не удалось скопировать ссылку." },
  ar: { share: "مشاركة", favorite: "المفضلة", more: "إجراءات أخرى", history: "مبارياتي", publisher: (name) => `موقع ${name}`, bgg: "صفحة BoardGameGeek", shareFailed: "تعذّر نسخ الرابط." },
  bn: { share: "শেয়ার করো", favorite: "প্রিয়", more: "আরও অ্যাকশন", history: "আমার খেলাগুলো", publisher: (name) => `${name}-এর ওয়েবসাইট`, bgg: "BoardGameGeek পেজ", shareFailed: "লিংক কপি করা যায়নি।" },
  hi: { share: "शेयर करो", favorite: "पसंदीदा", more: "और विकल्प", history: "मेरी बाज़ियाँ", publisher: (name) => `${name} की वेबसाइट`, bgg: "BoardGameGeek पेज", shareFailed: "लिंक कॉपी नहीं हो सका।" },
  pt: { share: "Compartilhar", favorite: "Favorito", more: "Mais ações", history: "Minhas partidas", publisher: (name) => `Site da ${name}`, bgg: "Página no BoardGameGeek", shareFailed: "Não foi possível copiar o link." },
  ko: { share: "공유", favorite: "즐겨찾기", more: "더 보기", history: "내 게임 기록", publisher: (name) => `${name} 웹사이트`, bgg: "BoardGameGeek 페이지", shareFailed: "링크를 복사하지 못했어요." },
}
