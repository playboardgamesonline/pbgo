import type { SiteLocale } from "./locales"

// The words of the notice of a game that went live (`NewGameNotice`), in each language of the hub: the language of the page it is drawn over, as the navbar's. The name of the game stays as it is.

export type LaunchTexts = {
  /** What a screen reader hears of the notice. */
  label: string
  /** The first word, before the sentence. */
  isNew: string
  live: (game: string) => string
  liveInBeta: (game: string) => string
  play: string
  close: (game: string) => string
}

export const LAUNCH_TEXTS: Record<SiteLocale, LaunchTexts> = {
  en: { label: "New game", isNew: "New", live: (game) => `${game} is live`, liveInBeta: (game) => `${game} is live in beta`, play: "Play now", close: (game) => `Close the notice of ${game}` },
  fr: { label: "Nouveau jeu", isNew: "Nouveau", live: (game) => `${game} est en ligne`, liveInBeta: (game) => `${game} arrive en bêta`, play: "Jouer", close: (game) => `Fermer l'annonce de ${game}` },
  es: { label: "Nuevo juego", isNew: "Nuevo", live: (game) => `${game} ya está disponible`, liveInBeta: (game) => `${game} ya está disponible en beta`, play: "Jugar", close: (game) => `Cerrar el aviso de ${game}` },
  de: { label: "Neues Spiel", isNew: "Neu", live: (game) => `${game} ist online`, liveInBeta: (game) => `${game} ist online, als Beta`, play: "Spielen", close: (game) => `Hinweis zu ${game} schließen` },
  zh: { label: "新游戏", isNew: "新", live: (game) => `${game} 已上线`, liveInBeta: (game) => `${game} 测试版已上线`, play: "开始玩", close: (game) => `关闭 ${game} 的通知` },
  ja: { label: "新しいゲーム", isNew: "新着", live: (game) => `${game}を公開しました`, liveInBeta: (game) => `${game}のベータ版を公開しました`, play: "プレイする", close: (game) => `${game}のお知らせを閉じる` },
  ru: { label: "Новая игра", isNew: "Новинка", live: (game) => `${game}: уже доступна`, liveInBeta: (game) => `${game}: доступна бета-версия`, play: "Играть", close: (game) => `Закрыть уведомление об игре ${game}` },
  ar: { label: "لعبة جديدة", isNew: "جديد", live: (game) => `${game} متاحة الآن`, liveInBeta: (game) => `${game} متاحة الآن بنسخة تجريبية`, play: "العب", close: (game) => `إغلاق إشعار ${game}` },
  bn: { label: "নতুন গেম", isNew: "নতুন", live: (game) => `${game} এখন চালু`, liveInBeta: (game) => `${game} এখন বেটায় চালু`, play: "খেলো", close: (game) => `${game}-এর নোটিশ বন্ধ করো` },
  hi: { label: "नया गेम", isNew: "नया", live: (game) => `${game} अब उपलब्ध है`, liveInBeta: (game) => `${game} अब बीटा में उपलब्ध है`, play: "खेलो", close: (game) => `${game} की सूचना बंद करो` },
  pt: { label: "Novo jogo", isNew: "Novo", live: (game) => `${game} já está no ar`, liveInBeta: (game) => `${game} já está no ar em beta`, play: "Jogar", close: (game) => `Fechar o aviso de ${game}` },
  ko: { label: "새 게임", isNew: "새 게임", live: (game) => `${game} 출시`, liveInBeta: (game) => `${game} 베타 출시`, play: "플레이", close: (game) => `${game} 알림 닫기` },
}
