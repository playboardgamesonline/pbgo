import { fillAll, MAIL_COMMON, mailGreeting, mailLanguageOf, type MailWords } from "./mail-language"
import { mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a launch: a member asked to be told when a game to come goes live ("Notify me when it's live", `game_alerts`), and the game is live. Short, one button to the game's page. Pure, so that the words are tested; the site's
// name, contact address and origin come from the app (`apps/web/src/lib/launch-mail.ts`), the frame from `mail-layout.ts`, and `server/game-alerts.ts` sends it through Loops, once per request, when the gamemaster presses the button.
// It is written in the member's language (`mail-language.ts`): the template of Loops, `game-launch`, is this frame with a variable in each line (`mail-templates.ts`). It is a transactional e-mail: one per member, who asked for it, for that game.

export type LaunchMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain greeting. */
  name: string
  /** The member's language (their account's, else English). */
  language: string | null
  /** The game's name and the address of its page (`<origin>/game/<slug>`). */
  game: { name: string; url: string }
  /** The address of the Notifications section of the settings, where the member's requests are listed (in the text alone). */
  settingsUrl: string
}

type Line = "subject" | "preheader" | "title" | "news" | "button" | "why" | "others"

/** The words in every language. `{game}` and `{site}` are filled in. */
export const LAUNCH_WORDS: MailWords<Line> = {
  en: {
    subject: "{game} is live on {site}",
    preheader: "You can play {game} online now.",
    title: "{game} is live",
    news: "You asked us to tell you when {game} came out. It's here: you can play it online now, for free, with your friends or with anyone.",
    button: "Play {game}",
    why: "You get this e-mail once, because you asked on the page of {game} to be told when it went live. We won't write to you about it again.",
    others: "The other games you asked for are listed in your notification settings.",
  },
  fr: {
    subject: "{game} est dispo sur {site}",
    preheader: "Tu peux jouer à {game} en ligne dès maintenant.",
    title: "{game} est dispo",
    news: "Tu nous as demandé de te prévenir quand {game} sortirait. C'est fait : tu peux y jouer en ligne dès maintenant, gratuitement, avec tes amis ou avec n'importe qui.",
    button: "Jouer à {game}",
    why: "Tu reçois cet e-mail une seule fois, parce que tu as demandé sur la page de {game} à être prévenu de sa sortie. On ne t'en reparlera plus.",
    others: "Les autres jeux que tu attends sont listés dans tes paramètres de notification.",
  },
  es: {
    subject: "{game} ya está disponible en {site}",
    preheader: "Ya puedes jugar a {game} en línea.",
    title: "{game} ya está disponible",
    news: "Nos pediste que te avisáramos cuando saliera {game}. Ya está aquí: puedes jugarlo en línea ahora, gratis, con tus amigos o con cualquiera.",
    button: "Jugar a {game}",
    why: "Recibes este correo una sola vez, porque pediste en la página de {game} que te avisáramos cuando saliera. No volveremos a escribirte sobre ello.",
    others: "Los demás juegos que esperas aparecen en tus ajustes de notificaciones.",
  },
  de: {
    subject: "{game} ist jetzt auf {site} verfügbar",
    preheader: "Du kannst {game} jetzt online spielen.",
    title: "{game} ist da",
    news: "Du wolltest Bescheid bekommen, wenn {game} erscheint. Jetzt ist es da: Du kannst es ab sofort online spielen, kostenlos, mit deinen Freunden oder mit allen anderen.",
    button: "{game} spielen",
    why: "Du bekommst diese E-Mail nur einmal, weil du auf der Seite von {game} gebeten hast, beim Start Bescheid zu bekommen. Wir schreiben dir dazu nicht noch einmal.",
    others: "Die anderen Spiele, auf die du wartest, findest du in deinen Benachrichtigungseinstellungen.",
  },
  zh: {
    subject: "{game} 已在 {site} 上线",
    preheader: "现在就能在线玩 {game}。",
    title: "{game} 已上线",
    news: "你曾让我们在 {game} 上线时通知你。现在它来了：你可以立即免费在线玩，和朋友一起，或和任何人一起。",
    button: "玩 {game}",
    why: "你只会收到这一封邮件，因为你曾在 {game} 的页面上要求在它上线时收到通知。我们不会再就此打扰你。",
    others: "你在等待的其他游戏都列在通知设置中。",
  },
  ja: {
    subject: "{game} が {site} で遊べるようになりました",
    preheader: "{game} を今すぐオンラインで遊べます。",
    title: "{game} が登場",
    news: "{game} が出たら知らせてほしいとのことでしたね。ついに登場しました。友だちとでも、誰とでも、今すぐ無料でオンラインで遊べます。",
    button: "{game} で遊ぶ",
    why: "{game} のページで公開時のお知らせを希望されたため、このメールを一度だけお送りしています。この件で再びご連絡することはありません。",
    others: "お待ちのほかのゲームは、通知設定に一覧があります。",
  },
  ru: {
    subject: "{game} уже на {site}",
    preheader: "В {game} уже можно играть онлайн.",
    title: "{game} уже здесь",
    news: "Ты просил(а) сообщить, когда выйдет {game}. Игра вышла: в неё уже можно играть онлайн, бесплатно, с друзьями или с кем угодно.",
    button: "Играть в {game}",
    why: "Ты получаешь это письмо один раз, потому что попросил(а) на странице {game} сообщить о выходе игры. Больше мы об этом не напишем.",
    others: "Остальные игры, которых ты ждёшь, собраны в настройках уведомлений.",
  },
  ar: {
    subject: "{game} متاحة الآن على {site}",
    preheader: "يمكنك لعب {game} عبر الإنترنت الآن.",
    title: "{game} متاحة الآن",
    news: "طلبت منا أن نخبرك عند صدور {game}. لقد صدرت: يمكنك لعبها عبر الإنترنت الآن، مجانًا، مع أصدقائك أو مع أي شخص.",
    button: "العب {game}",
    why: "تصلك هذه الرسالة مرة واحدة فقط، لأنك طلبت في صفحة {game} أن نخبرك عند صدورها. لن نراسلك بشأنها مرة أخرى.",
    others: "الألعاب الأخرى التي تنتظرها موجودة في إعدادات الإشعارات.",
  },
  bn: {
    subject: "{game} এখন {site}-এ চালু",
    preheader: "{game} এখন অনলাইনে খেলতে পারো।",
    title: "{game} চালু হয়েছে",
    news: "{game} এলে জানাতে বলেছিলে। এসে গেছে: এখনই অনলাইনে, বিনামূল্যে, বন্ধুদের সঙ্গে বা যে কারও সঙ্গে খেলতে পারো।",
    button: "{game} খেলো",
    why: "তুমি {game}-এর পাতায় চালু হলে জানাতে বলেছিলে, তাই এই ই-মেইলটি একবারই পাচ্ছ। এ নিয়ে আর লিখব না।",
    others: "তুমি যে অন্য গেমগুলোর অপেক্ষায় আছ, সেগুলো নোটিফিকেশন সেটিংসে আছে।",
  },
  hi: {
    subject: "{game} अब {site} पर उपलब्ध है",
    preheader: "अब तुम {game} ऑनलाइन खेल सकते हो।",
    title: "{game} आ गया है",
    news: "तुमने कहा था कि {game} आने पर तुम्हें बताएँ। यह आ गया है: अब तुम इसे ऑनलाइन, मुफ़्त में, अपने दोस्तों के साथ या किसी के भी साथ खेल सकते हो।",
    button: "{game} खेलो",
    why: "तुम्हें यह ई-मेल एक ही बार मिला है, क्योंकि तुमने {game} के पेज पर इसके आने की सूचना माँगी थी। इस बारे में हम दोबारा नहीं लिखेंगे।",
    others: "जिन दूसरे गेम्स का तुम इंतज़ार कर रहे हो, वे तुम्हारी सूचना सेटिंग्स में हैं।",
  },
  pt: {
    subject: "{game} chegou ao {site}",
    preheader: "Você já pode jogar {game} online.",
    title: "{game} chegou",
    news: "Você pediu para avisarmos quando {game} saísse. Chegou: você já pode jogar online, de graça, com seus amigos ou com qualquer pessoa.",
    button: "Jogar {game}",
    why: "Você recebe este e-mail uma única vez, porque pediu na página de {game} para ser avisado do lançamento. Não vamos escrever de novo sobre isso.",
    others: "Os outros jogos que você está esperando aparecem nas suas configurações de notificação.",
  },
  ko: {
    subject: "{game}, 이제 {site}에서 플레이할 수 있어요",
    preheader: "지금 바로 {game}을(를) 온라인으로 즐겨 보세요.",
    title: "{game} 출시",
    news: "{game}이(가) 나오면 알려 달라고 하셨죠. 드디어 나왔어요. 지금 바로 무료로, 친구와 함께 또는 누구와든 온라인으로 플레이할 수 있어요.",
    button: "{game} 플레이",
    why: "{game} 페이지에서 출시 알림을 요청하셔서 이 이메일을 한 번만 보내 드려요. 이 일로 다시 연락드리지 않아요.",
    others: "기다리시는 다른 게임은 알림 설정에서 볼 수 있어요.",
  },
}

/** The variables of the template in Loops: every line in the member's language, and the address of the game's page. */
export const LAUNCH_VARIABLES = ["subject", "preheader", "title", "greeting", "news", "button", "why", "others", "questions", "link"] as const
export type LaunchMailVariables = Record<(typeof LAUNCH_VARIABLES)[number], string>

export function launchVariables(site: Pick<MailSite, "siteName">, input: Pick<LaunchMailInput, "name" | "language" | "game">): LaunchMailVariables {
  const language = mailLanguageOf(input.language)
  const words = fillAll(LAUNCH_WORDS[language], { game: plainVariable(input.game.name), site: site.siteName })
  return { ...words, greeting: mailGreeting(language, input.name), questions: MAIL_COMMON[language].questions, link: input.game.url }
}

/** The e-mail: the game is live, the button to its page, and why the member gets it (they asked, once, for this game). Built of the variables alone. */
export function launchMailParts(site: Pick<MailSite, "contact" | "origin">, vars: LaunchMailVariables, settingsUrl = `${site.origin.replace(/\/+$/, "")}/me/settings/notifications`): MailFrame & { text: string } {
  return {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [mailParagraph(vars.greeting), mailParagraph(vars.news), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.why, { small: true }), mailParagraph(vars.others, { small: true, last: true })],
    text: [vars.greeting, "", vars.news, "", `${vars.button}: ${vars.link}`, "", vars.why, `${vars.others} ${settingsUrl}`, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeLaunchMail(site: MailSite, input: LaunchMailInput): MailMessage {
  const variables = launchVariables(site, input)
  const parts = launchMailParts(site, variables, input.settingsUrl)
  return { to: input.to, template: "game-launch", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
