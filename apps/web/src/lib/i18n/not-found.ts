import type { SiteLocale } from "./locales"

// The words of the 404 of the site (`SiteNotFound`), in each language of the hub.

/** `again` is the name of the button that the dice are, for a screen reader. A title with no spaces says where it may be cut, with a `\u200b`. */
export type NotFoundTexts = { title: string; text: string; games: string; again: string }

export const NOT_FOUND_TEXTS: Record<SiteLocale, NotFoundTexts> = {
  en: { title: "Page not found", text: "This page does not exist, or the game is not here.", games: "All games", again: "Roll the dice again" },
  fr: { title: "Page introuvable", text: "Cette page n'existe pas, ou le jeu n'est pas ici.", games: "Tous les jeux", again: "Relancer les dés" },
  es: { title: "Página no encontrada", text: "Esta página no existe, o el juego no está aquí.", games: "Todos los juegos", again: "Volver a tirar los dados" },
  de: { title: "Seite nicht gefunden", text: "Diese Seite gibt es nicht, oder das Spiel ist nicht hier.", games: "Alle Spiele", again: "Noch einmal würfeln" },
  zh: { title: "页面未找到", text: "此页面不存在，或者这里没有这款游戏。", games: "全部游戏", again: "再掷一次骰子" },
  ja: { title: "ページが\u200b見つかりません", text: "このページは存在しないか、ゲームがここにありません。", games: "すべてのゲーム", again: "もう一度サイコロを振る" },
  ru: { title: "Страница не найдена", text: "Такой страницы нет, или этой игры здесь нет.", games: "Все игры", again: "Бросить кубики ещё раз" },
  ar: { title: "الصفحة غير موجودة", text: "هذه الصفحة غير موجودة، أو أن اللعبة ليست هنا.", games: "كل الألعاب", again: "ارمِ النرد مرة أخرى" },
  bn: { title: "পেজটি পাওয়া যায়নি", text: "এই পেজটি নেই, অথবা গেমটি এখানে নেই।", games: "সব গেম", again: "আবার পাশা ছুড়ুন" },
  hi: { title: "पेज नहीं मिला", text: "यह पेज मौजूद नहीं है, या गेम यहाँ नहीं है।", games: "सभी गेम", again: "पासे फिर से फेंकें" },
  pt: { title: "Página não encontrada", text: "Esta página não existe, ou o jogo não está aqui.", games: "Todos os jogos", again: "Lançar os dados de novo" },
  ko: { title: "페이지를 찾을 수 없습니다", text: "이 페이지가 없거나 게임이 여기에 없습니다.", games: "모든 게임", again: "주사위 다시 굴리기" },
}
