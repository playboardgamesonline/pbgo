import type { SiteLocale } from "./locales"

// The words of the news pages (`/news`, `/news/<slug>`, `/fr/news`…) and of the news on About. What a news says is written in the platform's Sanity project, in every language (`@pbgo/catalog/articles`).

export type NewsWords = {
  /** The title of the list and of the block on About. */
  title: string
  /** The description of the list, for its head and the search engines. */
  lead: string
  empty: string
  emptyText: string
  /** "3 min read" */
  minutes: (count: number) => string
  /** The link back to the list from a news. */
  back: string
  /** The button of About to every news. */
  all: string
  /** The button of a game named in a news, to its page. */
  discover: string
  /** The heading of the games that end a news. */
  games: string
  /** The button of a card, on the home. */
  read: string
}

export const NEWS_TEXTS: Record<SiteLocale, NewsWords> = {
  en: { title: "News", lead: "New games, new features and what's coming on Play Board Games Online, with pictures.", empty: "No news yet", emptyText: "New games and updates will be told here.", minutes: (n) => `${n} min read`, back: "All news", all: "All news", discover: "Discover", games: "The games in this news", read: "Read" },
  fr: { title: "Actualités", lead: "Les nouveaux jeux, les nouveautés et ce qui arrive sur Play Board Games Online, en images.", empty: "Pas encore d'actualité", emptyText: "Les nouveaux jeux et les nouveautés seront racontés ici.", minutes: (n) => `${n} min de lecture`, back: "Toutes les actualités", all: "Toutes les actualités", discover: "Découvrir", games: "Les jeux de cette actualité", read: "Lire" },
  es: { title: "Noticias", lead: "Juegos nuevos, novedades y lo que llega a Play Board Games Online, con imágenes.", empty: "Aún no hay noticias", emptyText: "Aquí contaremos los juegos nuevos y las novedades.", minutes: (n) => `${n} min de lectura`, back: "Todas las noticias", all: "Todas las noticias", discover: "Descubrir", games: "Los juegos de esta noticia", read: "Leer" },
  de: { title: "News", lead: "Neue Spiele, Neuerungen und was auf Play Board Games Online kommt, in Bildern.", empty: "Noch keine News", emptyText: "Hier erzählen wir von neuen Spielen und Neuerungen.", minutes: (n) => `${n} Min. Lesezeit`, back: "Alle News", all: "Alle News", discover: "Entdecken", games: "Die Spiele dieser News", read: "Lesen" },
  zh: { title: "新闻", lead: "Play Board Games Online 的新游戏、新功能和即将上线的内容，图文呈现。", empty: "暂无新闻", emptyText: "新游戏和更新会在这里发布。", minutes: (n) => `阅读约 ${n} 分钟`, back: "全部新闻", all: "全部新闻", discover: "了解游戏", games: "本文提到的游戏", read: "阅读" },
  ja: { title: "ニュース", lead: "Play Board Games Online の新しいゲーム、新機能、これからのことを写真つきでお届けします。", empty: "まだニュースはありません", emptyText: "新しいゲームやアップデートはここでお知らせします。", minutes: (n) => `${n} 分で読めます`, back: "ニュース一覧", all: "ニュース一覧", discover: "見てみる", games: "このニュースのゲーム", read: "読む" },
  ru: { title: "Новости", lead: "Новые игры, новые функции и планы Play Board Games Online — с картинками.", empty: "Новостей пока нет", emptyText: "Здесь мы будем рассказывать о новых играх и обновлениях.", minutes: (n) => `${n} мин чтения`, back: "Все новости", all: "Все новости", discover: "Подробнее", games: "Игры из этой новости", read: "Читать" },
  ar: { title: "الأخبار", lead: "ألعاب جديدة وميزات جديدة وما هو قادم على Play Board Games Online، بالصور.", empty: "لا أخبار بعد", emptyText: "سنحكي هنا عن الألعاب الجديدة والتحديثات.", minutes: (n) => `قراءة ${n} د`, back: "كل الأخبار", all: "كل الأخبار", discover: "اكتشف", games: "ألعاب هذا الخبر", read: "اقرأ" },
  bn: { title: "খবর", lead: "Play Board Games Online-এ নতুন গেম, নতুন ফিচার আর আসছে যা, ছবিসহ।", empty: "এখনও কোনো খবর নেই", emptyText: "নতুন গেম আর আপডেটের কথা এখানে বলা হবে।", minutes: (n) => `${n} মিনিটে পড়া`, back: "সব খবর", all: "সব খবর", discover: "দেখো", games: "এই খবরের গেমগুলো", read: "পড়ো" },
  hi: { title: "ख़बरें", lead: "Play Board Games Online पर नए गेम, नई सुविधाएँ और आगे क्या आ रहा है, तस्वीरों के साथ।", empty: "अभी कोई ख़बर नहीं", emptyText: "नए गेम और अपडेट यहाँ बताए जाएँगे।", minutes: (n) => `${n} मिनट में पढ़ें`, back: "सभी ख़बरें", all: "सभी ख़बरें", discover: "देखें", games: "इस ख़बर के गेम", read: "पढ़ें" },
  pt: { title: "Notícias", lead: "Jogos novos, novidades e o que vem por aí no Play Board Games Online, com imagens.", empty: "Ainda não há notícias", emptyText: "Os jogos novos e as novidades serão contados aqui.", minutes: (n) => `${n} min de leitura`, back: "Todas as notícias", all: "Todas as notícias", discover: "Conhecer", games: "Os jogos desta notícia", read: "Ler" },
  ko: { title: "소식", lead: "Play Board Games Online의 새 게임, 새 기능, 앞으로의 소식을 사진과 함께 전해요.", empty: "아직 소식이 없어요", emptyText: "새 게임과 업데이트 소식을 여기서 전해 드릴게요.", minutes: (n) => `${n}분 읽기`, back: "모든 소식", all: "모든 소식", discover: "알아보기", games: "이 소식의 게임", read: "읽기" },
}

/** The day of a news, in the page's language ("13 December 2026", "13 décembre 2026"). */
export const newsDay = (instant: string, locale: SiteLocale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(instant))
