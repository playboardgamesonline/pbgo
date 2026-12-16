import { fillAll, MAIL_COMMON, mailGreeting, mailLanguageOf, type MailWords } from "./mail-language"
import { mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a fixed bug: a player reported a bug with their address and ticked "Tell me when it's fixed" (`feedback.notify_fixed`), and the gamemaster marked it fixed. Short, one button to the game's page. Pure, so that the words
// are tested; the site's name, contact address and origin come from the app (`apps/web/src/lib/feedback-fixed-mail.ts`), and `routes/gamemaster/feedback` sends it through Loops, once, when the gamemaster presses "Mark fixed".
// It is written in the language of the device the report came from (`mail-language.ts`): the template of Loops, `feedback-fixed`, is this frame with a variable in each line (`mail-templates.ts`). It is a transactional e-mail: one, to the player who asked for it, about their report.

/** How much of the player's report the e-mail quotes, so that they know which one it is. */
export const FEEDBACK_EXCERPT_LENGTH = 200

export type FeedbackFixedMailInput = {
  to: string
  /** The nickname the report was sent with, or empty for a plain greeting. */
  name: string
  /** The language of the device the report was sent from (`feedback.locale`), else English. */
  language: string | null
  /** The player's report, quoted (cut to `FEEDBACK_EXCERPT_LENGTH`). */
  message: string
  /** The game's name and the address of its page (`<origin>/game/<slug>`). */
  game: { name: string; url: string }
}

type Line = "subject" | "preheader" | "title" | "news" | "quote" | "button" | "why"

/** The words in every language. `{game}`, `{site}` and `{report}` (the start of the player's report) are filled in. */
export const FEEDBACK_FIXED_WORDS: MailWords<Line> = {
  en: {
    subject: "The bug you reported in {game} is fixed",
    preheader: "Thanks for telling us. You can play {game} again.",
    title: "It's fixed",
    news: "You reported a bug in {game} and asked us to tell you when it was fixed. It is: the fix is live on {site} now. Thank you for taking the time to write to us.",
    quote: "You wrote: “{report}”",
    button: "Play {game}",
    why: "You get this e-mail once, because you asked to be told when it was fixed when you sent your report. We won't write to you about it again.",
  },
  fr: {
    subject: "Le bug que tu as signalé dans {game} est corrigé",
    preheader: "Merci de nous l'avoir dit. Tu peux rejouer à {game}.",
    title: "C'est corrigé",
    news: "Tu as signalé un bug dans {game} et tu nous as demandé de te prévenir une fois corrigé. C'est fait : la correction est en ligne sur {site}. Merci d'avoir pris le temps de nous écrire.",
    quote: "Tu avais écrit : « {report} »",
    button: "Jouer à {game}",
    why: "Tu reçois cet e-mail une seule fois, parce que tu as demandé à être prévenu de la correction en envoyant ton signalement. On ne t'en reparlera plus.",
  },
  es: {
    subject: "El error que señalaste en {game} está corregido",
    preheader: "Gracias por avisarnos. Ya puedes volver a jugar a {game}.",
    title: "Está corregido",
    news: "Nos señalaste un error en {game} y pediste que te avisáramos cuando estuviera corregido. Ya está: la corrección está publicada en {site}. Gracias por tomarte el tiempo de escribirnos.",
    quote: "Escribiste: «{report}»",
    button: "Jugar a {game}",
    why: "Recibes este correo una sola vez, porque al enviar tu aviso pediste que te avisáramos cuando estuviera corregido. No volveremos a escribirte sobre ello.",
  },
  de: {
    subject: "Der Fehler, den du in {game} gemeldet hast, ist behoben",
    preheader: "Danke für deine Meldung. Du kannst {game} wieder spielen.",
    title: "Behoben",
    news: "Du hast einen Fehler in {game} gemeldet und wolltest Bescheid bekommen, sobald er behoben ist. Das ist er: Die Korrektur ist jetzt auf {site} live. Danke, dass du dir die Zeit genommen hast, uns zu schreiben.",
    quote: "Du hattest geschrieben: „{report}“",
    button: "{game} spielen",
    why: "Du bekommst diese E-Mail nur einmal, weil du beim Senden deiner Meldung gebeten hast, über die Behebung informiert zu werden. Wir schreiben dir dazu nicht noch einmal.",
  },
  zh: {
    subject: "你在 {game} 中反馈的问题已修复",
    preheader: "感谢你的反馈。现在可以继续玩 {game} 了。",
    title: "已修复",
    news: "你曾反馈 {game} 中的一个问题，并希望在修复后收到通知。现在已经修复：修正已在 {site} 上线。感谢你抽空写信给我们。",
    quote: "你写道：“{report}”",
    button: "玩 {game}",
    why: "你只会收到这一封邮件，因为你在提交反馈时要求在修复后收到通知。我们不会再就此打扰你。",
  },
  ja: {
    subject: "{game} でご報告いただいた不具合を修正しました",
    preheader: "ご報告ありがとうございます。{game} をまた遊べます。",
    title: "修正しました",
    news: "{game} の不具合をご報告いただき、修正されたら知らせてほしいとのことでした。修正は {site} にすでに反映されています。わざわざご連絡いただき、ありがとうございました。",
    quote: "ご報告内容：「{report}」",
    button: "{game} で遊ぶ",
    why: "報告の送信時に修正のお知らせを希望されたため、このメールを一度だけお送りしています。この件で再びご連絡することはありません。",
  },
  ru: {
    subject: "Ошибка, о которой ты сообщил(а) в {game}, исправлена",
    preheader: "Спасибо, что написал(а). В {game} снова можно играть.",
    title: "Исправлено",
    news: "Ты сообщил(а) об ошибке в {game} и попросил(а) сообщить, когда её исправят. Готово: исправление уже на {site}. Спасибо, что нашёл(ла) время нам написать.",
    quote: "Ты писал(а): «{report}»",
    button: "Играть в {game}",
    why: "Ты получаешь это письмо один раз, потому что при отправке сообщения попросил(а) сообщить об исправлении. Больше мы об этом не напишем.",
  },
  ar: {
    subject: "تم إصلاح الخلل الذي أبلغت عنه في {game}",
    preheader: "شكرًا لإبلاغنا. يمكنك لعب {game} من جديد.",
    title: "تم الإصلاح",
    news: "أبلغت عن خلل في {game} وطلبت أن نخبرك عند إصلاحه. تم ذلك: الإصلاح متاح الآن على {site}. شكرًا لأنك خصصت وقتًا للكتابة إلينا.",
    quote: "كتبت: «{report}»",
    button: "العب {game}",
    why: "تصلك هذه الرسالة مرة واحدة فقط، لأنك طلبت عند إرسال بلاغك أن نخبرك عند إصلاحه. لن نراسلك بشأنه مرة أخرى.",
  },
  bn: {
    subject: "{game}-এ তোমার জানানো সমস্যাটি ঠিক করা হয়েছে",
    preheader: "জানানোর জন্য ধন্যবাদ। আবার {game} খেলতে পারো।",
    title: "ঠিক হয়ে গেছে",
    news: "তুমি {game}-এ একটি সমস্যার কথা জানিয়েছিলে আর ঠিক হলে জানাতে বলেছিলে। ঠিক হয়ে গেছে: সমাধানটি এখন {site}-এ চালু। সময় নিয়ে লেখার জন্য ধন্যবাদ।",
    quote: "তুমি লিখেছিলে: “{report}”",
    button: "{game} খেলো",
    why: "রিপোর্ট পাঠানোর সময় তুমি ঠিক হলে জানাতে বলেছিলে, তাই এই ই-মেইলটি একবারই পাচ্ছ। এ নিয়ে আর লিখব না।",
  },
  hi: {
    subject: "{game} में तुम्हारी बताई गड़बड़ी ठीक हो गई है",
    preheader: "बताने के लिए धन्यवाद। अब तुम फिर से {game} खेल सकते हो।",
    title: "ठीक हो गया",
    news: "तुमने {game} में एक गड़बड़ी बताई थी और कहा था कि ठीक होने पर तुम्हें बताएँ। यह ठीक हो गई है: सुधार अब {site} पर लाइव है। हमें लिखने के लिए समय निकालने का धन्यवाद।",
    quote: "तुमने लिखा था: “{report}”",
    button: "{game} खेलो",
    why: "तुम्हें यह ई-मेल एक ही बार मिला है, क्योंकि रिपोर्ट भेजते समय तुमने ठीक होने की सूचना माँगी थी। इस बारे में हम दोबारा नहीं लिखेंगे।",
  },
  pt: {
    subject: "O bug que você relatou em {game} foi corrigido",
    preheader: "Obrigado por nos avisar. Você já pode jogar {game} de novo.",
    title: "Corrigido",
    news: "Você relatou um bug em {game} e pediu para avisarmos quando fosse corrigido. Pronto: a correção já está no ar no {site}. Obrigado por tirar um tempo para nos escrever.",
    quote: "Você escreveu: “{report}”",
    button: "Jogar {game}",
    why: "Você recebe este e-mail uma única vez, porque pediu para ser avisado da correção ao enviar seu relato. Não vamos escrever de novo sobre isso.",
  },
  ko: {
    subject: "{game}에서 알려 주신 버그를 고쳤어요",
    preheader: "알려 주셔서 고마워요. 이제 다시 {game}을(를) 즐길 수 있어요.",
    title: "고쳤어요",
    news: "{game}의 버그를 알려 주시고 고쳐지면 알려 달라고 하셨죠. 고쳤어요. 수정 사항이 이제 {site}에 반영됐어요. 시간 내어 알려 주셔서 고마워요.",
    quote: "보내 주신 내용: “{report}”",
    button: "{game} 플레이",
    why: "제보를 보내실 때 수정 알림을 요청하셔서 이 이메일을 한 번만 보내 드려요. 이 일로 다시 연락드리지 않아요.",
  },
}

/** The variables of the template in Loops: every line in the player's language, and the address of the game's page. */
export const FEEDBACK_FIXED_VARIABLES = ["subject", "preheader", "title", "greeting", "news", "quote", "button", "why", "questions", "link"] as const
export type FeedbackFixedMailVariables = Record<(typeof FEEDBACK_FIXED_VARIABLES)[number], string>

/** The start of a report, on one line, cut on a word with an ellipsis. */
export function feedbackExcerpt(message: string, max = FEEDBACK_EXCERPT_LENGTH): string {
  const line = message.replace(/\s+/g, " ").trim()
  if (line.length <= max) return line
  const cut = line.slice(0, max)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")}…`
}

export function feedbackFixedVariables(site: Pick<MailSite, "siteName">, input: Pick<FeedbackFixedMailInput, "name" | "language" | "message" | "game">): FeedbackFixedMailVariables {
  const language = mailLanguageOf(input.language)
  const words = fillAll(FEEDBACK_FIXED_WORDS[language], { game: plainVariable(input.game.name), site: site.siteName, report: plainVariable(feedbackExcerpt(input.message)) })
  return { ...words, greeting: mailGreeting(language, input.name), questions: MAIL_COMMON[language].questions, link: input.game.url }
}

/** The e-mail: the bug the player reported is fixed, what they wrote, the button to the game, and why they get it (they asked, once, for this report). Built of the variables alone. */
export function feedbackFixedMailParts(site: Pick<MailSite, "contact">, vars: FeedbackFixedMailVariables): MailFrame & { text: string } {
  return {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [mailParagraph(vars.greeting), mailParagraph(vars.news), mailParagraph(vars.quote, { small: true }), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.why, { small: true, last: true })],
    text: [vars.greeting, "", vars.news, "", vars.quote, "", `${vars.button}: ${vars.link}`, "", vars.why, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeFeedbackFixedMail(site: MailSite, input: FeedbackFixedMailInput): MailMessage {
  const variables = feedbackFixedVariables(site, input)
  const parts = feedbackFixedMailParts(site, variables)
  return { to: input.to, template: "feedback-fixed", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
