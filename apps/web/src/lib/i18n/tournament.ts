import type { SiteLocale } from "./locales"

/** The words of a tournament's row (`TournamentRow`), on a game's page and on a member's home, and of the button of the empty Tournaments tab (`TournamentsInterest`), in each language of the hub. */
export type TournamentTexts = {
  /** The badge of a tournament whose places are all taken. */
  full: string
  /** How many played in a tournament that has begun. */
  players: (count: number) => string
  /** How many signed up, over the places there are. */
  registered: (count: number, places: number) => string
  /** The bar of the places taken, for a screen reader. */
  placesTaken: string
  /** The button of the Tournaments tab while there is none: the visitor would play in one. */
  interested: string
}

export const TOURNAMENT_TEXTS: Record<SiteLocale, TournamentTexts> = {
  en: { full: "Full", players: (n) => `${n} ${n === 1 ? "player" : "players"}`, registered: (n, p) => `${n} / ${p} registered`, placesTaken: "Places taken", interested: "I'm interested" },
  fr: { full: "Complet", players: (n) => `${n} ${n <= 1 ? "joueur" : "joueurs"}`, registered: (n, p) => `${n} / ${p} inscrits`, placesTaken: "Places prises", interested: "Je suis intéressé" },
  es: { full: "Completo", players: (n) => `${n} ${n === 1 ? "jugador" : "jugadores"}`, registered: (n, p) => `${n} / ${p} inscritos`, placesTaken: "Plazas ocupadas", interested: "Me interesa" },
  de: { full: "Voll", players: (n) => `${n} Spieler`, registered: (n, p) => `${n} / ${p} angemeldet`, placesTaken: "Belegte Plätze", interested: "Interessiert mich" },
  zh: { full: "已满", players: (n) => `${n} 名玩家`, registered: (n, p) => `已报名 ${n} / ${p}`, placesTaken: "已占名额", interested: "我感兴趣" },
  ja: { full: "満員", players: (n) => `${n} 人のプレイヤー`, registered: (n, p) => `${n} / ${p} 人が登録`, placesTaken: "埋まった枠", interested: "興味があります" },
  ru: { full: "Мест нет", players: (n) => `Игроков: ${n}`, registered: (n, p) => `Записались: ${n} / ${p}`, placesTaken: "Занятые места", interested: "Мне интересно" },
  ar: { full: "مكتملة", players: (n) => `${n} لاعبين`, registered: (n, p) => `${n} / ${p} مسجّلين`, placesTaken: "الأماكن المحجوزة", interested: "يهمّني ذلك" },
  bn: { full: "পূর্ণ", players: (n) => `${n} জন খেলোয়াড়`, registered: (n, p) => `${n} / ${p} জন নিবন্ধিত`, placesTaken: "নেওয়া জায়গা", interested: "আমি আগ্রহী" },
  hi: { full: "भर गया", players: (n) => `${n} खिलाड़ी`, registered: (n, p) => `${n} / ${p} पंजीकृत`, placesTaken: "भरी हुई जगहें", interested: "मुझे दिलचस्पी है" },
  pt: { full: "Completo", players: (n) => `${n} ${n === 1 ? "jogador" : "jogadores"}`, registered: (n, p) => `${n} / ${p} inscritos`, placesTaken: "Vagas ocupadas", interested: "Tenho interesse" },
  ko: { full: "마감", players: (n) => `플레이어 ${n}명`, registered: (n, p) => `${n} / ${p}명 등록`, placesTaken: "채워진 자리", interested: "관심 있어요" },
}
