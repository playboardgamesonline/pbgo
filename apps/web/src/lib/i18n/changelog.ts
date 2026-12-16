import type { SiteLocale } from "./locales"

// The changelog of the site (`/changelog`, `/fr/changelog`…): what changed for the players, one dated entry per day that something shipped, the newest first, written in every language of the hub's
// pages. The owner's rules (2026-12-15): minimal. A date and two or three short sentences at most, friendly but plain: say what improved, without making a fuss, and nothing that brings nothing
// (no "today was all about feel"). Each entry opens with a greeting and ends with a sign-off, as Arc's notes do (owner, 2026-12-15 23:04 Paris), all in the same paragraph as the text (`entryText`); About shows the latest entries word for word as the changelog does (`latestChangelog`). Ask of each item whether a player cares: small fixes (the cookie banner) and details (a badge) stay out. No title, no list, no picture.
// An entry is added at the top of `CHANGELOG`, in all twelve languages (`i18n.test.ts` refuses one that lacks a language).

export type ChangelogEntry = {
  /** The entry's anchor on the page, `#<id>`: stable once published, since links point at it. */
  id: string
  /** The day it went out, `YYYY-MM-DD`. */
  date: string
  /** The opening line, a greeting, in each language (the way Arc's release notes start). */
  hello: Record<SiteLocale, string>
  /** What changed, two or three plain sentences, in each language: the summary of the cards is cut from it. */
  texts: Record<SiteLocale, string>
  /** The closing line, a sign-off, in each language. */
  bye: Record<SiteLocale, string>
}

/** A short line of an entry, for a card (the home's "What's new"): its first sentences, up to about `max` characters (at least one full sentence past a very short one), cut at the end of a sentence. */
export function summaryOf(text: string, max = 240): string {
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]+\s*/g) ?? [text]
  let summary = ""
  for (const sentence of sentences) {
    if (summary.length > 60 && (summary + sentence).length > max) break
    summary += sentence
  }
  return summary.trim()
}

/** The whole paragraph of an entry, as the changelog shows it: its greeting, what changed and its sign-off, run together in one paragraph (no line between them, the owner's word). */
export const entryText = (entry: ChangelogEntry, locale: SiteLocale) => [entry.hello[locale], entry.texts[locale], entry.bye[locale]].join(locale === "zh" || locale === "ja" ? "" : " ")

/** The day of an entry, in the page's language ("15 December 2026", "15 décembre 2026", "2026年12月15日"). */
export const entryDay = (date: string, locale: SiteLocale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))

/** The words of the page itself. */
export const CHANGELOG_PAGE: Record<SiteLocale, { title: string; lead: string }> = {
  en: { title: "Changelog", lead: "What's new on Play Board Games Online: the new games, the features and the fixes, update after update." },
  fr: { title: "Nouveautés", lead: "Ce qui change sur Play Board Games Online : les nouveaux jeux, les nouvelles fonctions et les corrections, mise à jour après mise à jour." },
  es: { title: "Novedades", lead: "Lo nuevo en Play Board Games Online: los juegos nuevos, las funciones y las correcciones, actualización tras actualización." },
  de: { title: "Neuigkeiten", lead: "Was es Neues auf Play Board Games Online gibt: neue Spiele, Funktionen und Korrekturen, Update für Update." },
  zh: { title: "更新日志", lead: "Play Board Games Online 的最新动态：新游戏、新功能和修复，一次次更新都记录在这里。" },
  ja: { title: "更新履歴", lead: "Play Board Games Online の最新情報です。新しいゲーム、機能、修正をアップデートごとにお知らせします。" },
  ru: { title: "Что нового", lead: "Что нового на Play Board Games Online: новые игры, функции и исправления, обновление за обновлением." },
  ar: { title: "ما الجديد", lead: "الجديد في Play Board Games Online: الألعاب الجديدة والميزات والإصلاحات، تحديثًا بعد تحديث." },
  bn: { title: "নতুন কী", lead: "Play Board Games Online-এ নতুন কী: নতুন গেম, ফিচার আর সংশোধন, প্রতিটি আপডেটে।" },
  hi: { title: "नया क्या है", lead: "Play Board Games Online पर नया क्या है: नए गेम, नई सुविधाएँ और सुधार, हर अपडेट के साथ।" },
  pt: { title: "Novidades", lead: "O que há de novo no Play Board Games Online: jogos novos, recursos e correções, atualização após atualização." },
  ko: { title: "업데이트 소식", lead: "Play Board Games Online의 새로운 소식이에요. 새 게임, 기능, 수정 사항을 업데이트마다 알려 드려요." },
}


export const CHANGELOG: ChangelogEntry[] = [
  {
    id: "2026-12-15",
    date: "2026-12-15",
    hello: {
      en: "Good evening!",
      fr: "Bonsoir !",
      es: "¡Buenas noches!",
      de: "Guten Abend!",
      zh: "晚上好！",
      ja: "こんばんは！",
      ru: "Добрый вечер!",
      ar: "مساء الخير!",
      bn: "শুভ সন্ধ্যা!",
      hi: "शुभ संध्या!",
      pt: "Boa noite!",
      ko: "좋은 저녁이에요!",
    },
    bye: {
      en: "Happy playing, and see you soon!",
      fr: "Bonnes parties, et à très vite !",
      es: "¡Buenas partidas, y hasta muy pronto!",
      de: "Viel Spaß beim Spielen, bis ganz bald!",
      zh: "玩得开心，很快再见！",
      ja: "楽しいゲームを。またすぐに！",
      ru: "Хороших партий, до скорого!",
      ar: "لعبًا ممتعًا، وإلى اللقاء قريبًا!",
      bn: "ভালো খেলো, শিগগিরই দেখা হবে!",
      hi: "खेल का मज़ा लें, जल्द मिलते हैं!",
      pt: "Boas partidas, e até breve!",
      ko: "즐거운 게임 되세요, 곧 또 만나요!",
    },
    texts: {
      en: "Reworked in-game transitions: the opening, the end of a round and a new end-of-game window. You can now drag your cards onto the table, in every game. And the game aids have their own switch in Settings › Helpers.",
      fr: "Les transitions en partie ont été revues : l'ouverture, la fin de manche et une nouvelle fenêtre de fin de partie. Tu peux maintenant glisser tes cartes sur la table, dans tous les jeux. Et les aides de jeu ont leur réglage dans Paramètres › Helpers.",
      es: "Hemos renovado las transiciones de la partida: el inicio, el final de ronda y una nueva ventana de fin de partida. Ahora puedes arrastrar tus cartas a la mesa, en todos los juegos. Y las ayudas de juego tienen su propio ajuste en Ajustes › Helpers.",
      de: "Die Übergänge im Spiel sind überarbeitet: der Start, das Rundenende und ein neues Fenster am Spielende. Du kannst deine Karten jetzt in allen Spielen auf den Tisch ziehen. Und die Spielhilfen haben ihren eigenen Schalter unter Einstellungen › Helpers.",
      zh: "游戏内的过场重新设计了：开局、回合结束，以及全新的终局窗口。现在在所有游戏中，都可以把牌拖到桌上。游戏辅助也有了自己的开关，在「设置 › Helpers」中。",
      ja: "ゲーム中の演出を見直しました：オープニング、ラウンドの終わり、そして新しいゲーム終了ウィンドウ。すべてのゲームで、カードをテーブルへドラッグできるようになりました。ゲーム補助は 設定 › Helpers で切り替えられます。",
      ru: "Переработаны переходы в игре: начало, конец раунда и новое окно конца партии. Теперь во всех играх карты можно перетаскивать на стол. А у игровых подсказок появился свой переключатель в «Настройки › Helpers».",
      ar: "أعدنا تصميم الانتقالات داخل اللعب: البداية، ونهاية الجولة، ونافذة جديدة لنهاية المباراة. يمكنك الآن سحب أوراقك إلى الطاولة في كل الألعاب. ولمساعدات اللعب مفتاحها الخاص في الإعدادات › Helpers.",
      bn: "খেলার ভেতরের ট্রানজিশনগুলো নতুন করে সাজানো হয়েছে: শুরু, রাউন্ডের শেষ আর খেলা শেষের নতুন উইন্ডো। এখন সব গেমেই কার্ড টেনে টেবিলে রাখা যায়। আর খেলার সহায়তাগুলোর নিজস্ব সুইচ আছে সেটিংস › Helpers-এ।",
      hi: "गेम के भीतर के ट्रांज़िशन नए सिरे से बनाए गए हैं: शुरुआत, राउंड का अंत और गेम खत्म होने की नई विंडो। अब हर गेम में आप कार्ड खींचकर टेबल पर रख सकते हैं। और खेल की मदद का अपना स्विच अब सेटिंग्स › Helpers में है।",
      pt: "As transições da partida foram refeitas: a abertura, o fim da rodada e uma nova janela de fim de partida. Agora você pode arrastar suas cartas para a mesa, em todos os jogos. E as ajudas de jogo têm seu próprio ajuste em Configurações › Helpers.",
      ko: "게임 속 전환 연출을 새로 다듬었어요: 시작, 라운드 종료, 그리고 새 게임 종료 창. 이제 모든 게임에서 카드를 테이블로 끌어다 놓을 수 있어요. 게임 도우미는 설정 › Helpers에서 켜고 끌 수 있어요.",
    },
  },
  {
    id: "2026-12-14",
    date: "2026-12-14",
    hello: {
      en: "Hello again!",
      fr: "Re-bonjour !",
      es: "¡Hola de nuevo!",
      de: "Hallo nochmal!",
      zh: "又见面啦！",
      ja: "また会いましたね！",
      ru: "И снова привет!",
      ar: "مرحبًا من جديد!",
      bn: "আবার হ্যালো!",
      hi: "फिर से नमस्ते!",
      pt: "Olá de novo!",
      ko: "다시 안녕하세요!",
    },
    bye: {
      en: "Have fun, and see you tomorrow.",
      fr: "Amuse-toi bien, et à demain.",
      es: "Diviértete, y hasta mañana.",
      de: "Viel Spaß, und bis morgen.",
      zh: "玩得开心，明天见。",
      ja: "楽しんでね。また明日。",
      ru: "Удачной игры, до завтра.",
      ar: "استمتع، وإلى الغد.",
      bn: "মজা করো, কাল দেখা হবে।",
      hi: "मज़े करो, कल मिलते हैं।",
      pt: "Divirta-se, e até amanhã.",
      ko: "재밌게 즐기세요, 내일 또 만나요.",
    },
    texts: {
      en: "Better animations and a better feel for the cards in every game, with extra care for Love Letter.",
      fr: "Des animations et un feeling des cartes améliorés dans tous les jeux, avec un soin particulier pour Love Letter.",
      es: "Mejores animaciones y mejor sensación con las cartas en todos los juegos, con un cuidado especial para Love Letter.",
      de: "Bessere Animationen und ein besseres Kartengefühl in allen Spielen, mit besonderer Sorgfalt für Love Letter.",
      zh: "所有游戏的动画和卡牌手感都有提升，Love Letter 更是重点打磨。",
      ja: "すべてのゲームでアニメーションとカードの手ざわりを改善しました。Love Letter は特に念入りに。",
      ru: "Анимации и ощущение карт стали лучше во всех играх, а Love Letter получила особое внимание.",
      ar: "رسوم متحركة أفضل وإحساس أفضل بالأوراق في كل الألعاب، مع عناية خاصة بـ Love Letter.",
      bn: "সব গেমে আরও ভালো অ্যানিমেশন আর কার্ডের অনুভূতি, Love Letter-এ বিশেষ যত্নসহ।",
      hi: "सभी गेम में बेहतर एनिमेशन और कार्ड का बेहतर एहसास, Love Letter पर ख़ास ध्यान के साथ।",
      pt: "Animações melhores e uma sensação melhor das cartas em todos os jogos, com um cuidado especial para Love Letter.",
      ko: "모든 게임에서 애니메이션과 카드의 손맛이 좋아졌어요. Love Letter는 특히 공을 들였어요.",
    },
  },
  {
    id: "2026-12-13",
    date: "2026-12-13",
    hello: {
      en: "Hi friends!",
      fr: "Salut tout le monde !",
      es: "¡Hola a todos!",
      de: "Hallo zusammen!",
      zh: "朋友们好！",
      ja: "みなさん、こんにちは！",
      ru: "Привет, друзья!",
      ar: "مرحبًا يا أصدقاء!",
      bn: "হ্যালো বন্ধুরা!",
      hi: "नमस्ते दोस्तों!",
      pt: "Oi, pessoal!",
      ko: "안녕하세요, 여러분!",
    },
    bye: {
      en: "See you around the table.",
      fr: "On se retrouve autour de la table.",
      es: "Nos vemos alrededor de la mesa.",
      de: "Wir sehen uns am Tisch.",
      zh: "桌边见。",
      ja: "テーブルでお会いしましょう。",
      ru: "Увидимся за столом.",
      ar: "نلتقي حول الطاولة.",
      bn: "টেবিলে দেখা হবে।",
      hi: "टेबल पर मिलते हैं।",
      pt: "Nos vemos em volta da mesa.",
      ko: "테이블에서 만나요.",
    },
    texts: {
      en: "We're open! 11 games are playable in beta. For the next ones, press “Notify me when it's live” so you don't miss them.",
      fr: "C'est l'ouverture ! 11 jeux sont jouables en bêta. Pour les prochains, clique sur « Préviens-moi quand il sort » pour ne pas les rater.",
      es: "¡Abrimos! 11 juegos ya se pueden jugar en beta. Para los próximos, pulsa «Avísame cuando salga» y no te los pierdas.",
      de: "Wir sind gestartet! 11 Spiele sind in der Beta spielbar. Für die nächsten drück auf „Benachrichtige mich zum Start“, damit du sie nicht verpasst.",
      zh: "正式开放！11 款游戏已可在公测中游玩。之后的游戏，点击「上线时通知我」，就不会错过。",
      ja: "オープンしました！11 のゲームがベータで遊べます。次のゲームは「公開されたら通知」を押せば見逃しません。",
      ru: "Мы открылись! В бете доступно 11 игр. Чтобы не пропустить следующие, нажми «Сообщить о выходе».",
      ar: "افتتحنا! 11 لعبة متاحة للعب في النسخة التجريبية. وللألعاب القادمة، اضغط «أعلمني عند الإطلاق» كي لا تفوتك.",
      bn: "আমরা খুলে গেছি! বেটায় ১১টি গেম খেলা যায়। পরের গেমগুলো মিস না করতে “চালু হলে জানিও” চাপো।",
      hi: "हम खुल गए! बीटा में 11 गेम खेले जा सकते हैं। अगले गेम न चूकें, इसके लिए “लाइव होने पर बताएँ” दबाएँ।",
      pt: "Abrimos! 11 jogos já podem ser jogados em beta. Para os próximos, clique em “Avise-me quando lançar” para não perdê-los.",
      ko: "오픈했어요! 베타에서 11개 게임을 즐길 수 있어요. 다음 게임을 놓치지 않으려면 '출시되면 알려 주기'를 눌러 주세요.",
    },
  },
]

/** An entry as the pages draw it: its anchor, its day (the machine's and the reader's) and its whole paragraph (`entryText`). */
export type ChangelogItem = { id: string; date: string; day: string; text: string }

/** Every entry of the changelog in a language, newest first: what `/changelog` lists, and the one source of the latest entries that About shows (`latestChangelog`), so the two never differ. */
export const changelogItems = (locale: SiteLocale): ChangelogItem[] => CHANGELOG.map((entry) => ({ id: entry.id, date: entry.date, day: entryDay(entry.date, locale), text: entryText(entry, locale) }))

/** The `count` latest entries, word for word as `/changelog` shows them (About's timeline): a new entry of `CHANGELOG` reaches both at once. */
export const latestChangelog = (locale: SiteLocale, count: number): ChangelogItem[] => changelogItems(locale).slice(0, count)
