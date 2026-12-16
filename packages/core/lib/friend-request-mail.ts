import type { PlatformLanguage } from "@pbgo/accounts"
import { mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a friend request: another member asked to be the member's friend (`/api/hub/friends/request`). Short, one button to the site, where the request waits in the social panel. Pure, so that the words are tested; the site's name,
// contact address and origin come from the app (`apps/web/src/lib/friend-request-mail.ts`), and `server/friend-request-mail.ts` sends it through Loops. It is written in the recipient's language (the one their account keeps, English when
// they chose none): the template of Loops, `friend-request`, holds no words of its own, every line is a variable that this module fills (`mail-templates.ts`), so one template serves the thirteen languages of the platform.
// It is a notification of the account, not marketing: on until the member switches it off (Settings › Notifications, `emailFriendRequests`), and every one says where.

export type FriendRequestMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain greeting. */
  name: string
  /** The handle of the member who sent the request, as the platform writes it (`Alex#0042`). */
  friend: string
  /** The recipient's language (their account's, else English). */
  language: PlatformLanguage
  /** Where the request waits: the site, whose social panel lists it. */
  link: string
  /** The address of the Notifications section of the settings, where this e-mail is switched off. */
  settingsUrl: string
}

/** The words of the e-mail in one language. `{name}`, `{friend}` and `{site}` are filled in. */
export type FriendRequestWords = {
  /** The greeting with the member's username (`Hi @{name},`), and the one with no name. */
  hi: string
  hiPlain: string
  subject: string
  preheader: string
  title: string
  news: string
  button: string
  why: string
  /** The foot, before the contact address. */
  questions: string
}

/** Every language of the platform (`PLATFORM_LANGUAGES`), English (UK) reading English. The French, like the site, says "tu". */
export const FRIEND_REQUEST_WORDS: Record<Exclude<PlatformLanguage, "en-GB">, FriendRequestWords> = {
  en: {
    hi: "Hi @{name},",
    hiPlain: "Hi,",
    subject: "{friend} sent you a friend request",
    preheader: "Answer it on {site}.",
    title: "New friend request",
    news: "{friend} wants to be your friend on {site}. Accept their request to see when they're online and to invite each other to a game.",
    button: "See the request",
    why: "You get this e-mail because someone sent you a friend request. You can turn these e-mails off in your notification settings.",
    questions: "Questions? Write to",
  },
  fr: {
    hi: "Salut @{name},",
    hiPlain: "Salut,",
    subject: "{friend} t'a envoyé une demande d'ami",
    preheader: "Réponds-lui sur {site}.",
    title: "Nouvelle demande d'ami",
    news: "{friend} veut être ton ami sur {site}. Accepte sa demande pour voir quand vous êtes en ligne et vous inviter à une partie.",
    button: "Voir la demande",
    why: "Tu reçois cet e-mail parce que quelqu'un t'a envoyé une demande d'ami. Tu peux couper ces e-mails dans tes paramètres de notification.",
    questions: "Une question ? Écris à",
  },
  es: {
    hi: "Hola, @{name}:",
    hiPlain: "Hola:",
    subject: "{friend} te ha enviado una solicitud de amistad",
    preheader: "Respóndela en {site}.",
    title: "Nueva solicitud de amistad",
    news: "{friend} quiere ser tu amigo en {site}. Acepta su solicitud para ver cuándo estáis conectados e invitaros a una partida.",
    button: "Ver la solicitud",
    why: "Recibes este correo porque alguien te ha enviado una solicitud de amistad. Puedes desactivar estos correos en tus ajustes de notificaciones.",
    questions: "¿Alguna pregunta? Escribe a",
  },
  de: {
    hi: "Hallo @{name},",
    hiPlain: "Hallo,",
    subject: "{friend} hat dir eine Freundschaftsanfrage geschickt",
    preheader: "Antworte auf {site}.",
    title: "Neue Freundschaftsanfrage",
    news: "{friend} möchte auf {site} mit dir befreundet sein. Nimm die Anfrage an, um zu sehen, wann ihr online seid, und euch gegenseitig zu Partien einzuladen.",
    button: "Anfrage ansehen",
    why: "Du bekommst diese E-Mail, weil dir jemand eine Freundschaftsanfrage geschickt hat. Du kannst diese E-Mails in deinen Benachrichtigungseinstellungen ausschalten.",
    questions: "Fragen? Schreib an",
  },
  zh: {
    hi: "@{name}，你好：",
    hiPlain: "你好：",
    subject: "{friend} 向你发送了好友请求",
    preheader: "前往 {site} 回复。",
    title: "新的好友请求",
    news: "{friend} 想在 {site} 上加你为好友。接受请求后，你们可以看到对方是否在线，并互相邀请一起玩。",
    button: "查看请求",
    why: "你收到这封邮件，是因为有人向你发送了好友请求。你可以在通知设置中关闭这类邮件。",
    questions: "有问题？请写信至",
  },
  ja: {
    hi: "@{name} さん、こんにちは。",
    hiPlain: "こんにちは。",
    subject: "{friend} さんからフレンド申請が届きました",
    preheader: "{site} で返信しましょう。",
    title: "新しいフレンド申請",
    news: "{friend} さんが {site} であなたとフレンドになりたいそうです。申請を承認すると、お互いのオンライン状況がわかり、ゲームに誘い合えるようになります。",
    button: "申請を見る",
    why: "フレンド申請が届いたため、このメールをお送りしています。このメールは通知設定からオフにできます。",
    questions: "ご質問はこちらまで：",
  },
  ru: {
    hi: "Привет, @{name}!",
    hiPlain: "Привет!",
    subject: "{friend} хочет добавить тебя в друзья",
    preheader: "Ответь на {site}.",
    title: "Новый запрос в друзья",
    news: "{friend} хочет добавить тебя в друзья на {site}. Прими запрос, чтобы видеть, когда вы в сети, и приглашать друг друга в игру.",
    button: "Посмотреть запрос",
    why: "Ты получил(а) это письмо, потому что кто-то отправил тебе запрос в друзья. Такие письма можно отключить в настройках уведомлений.",
    questions: "Есть вопросы? Пиши на",
  },
  ar: {
    hi: "مرحبًا @{name}،",
    hiPlain: "مرحبًا،",
    subject: "أرسل لك {friend} طلب صداقة",
    preheader: "رُدّ عليه على {site}.",
    title: "طلب صداقة جديد",
    news: "يريد {friend} أن يكون صديقك على {site}. اقبل طلبه لتعرفا متى يكون كل منكما متصلًا وتدعوا بعضكما إلى اللعب.",
    button: "عرض الطلب",
    why: "تصلك هذه الرسالة لأن أحدهم أرسل لك طلب صداقة. يمكنك إيقاف هذه الرسائل من إعدادات الإشعارات.",
    questions: "لديك سؤال؟ راسلنا على",
  },
  bn: {
    hi: "হাই @{name},",
    hiPlain: "হাই,",
    subject: "{friend} তোমাকে বন্ধুত্বের অনুরোধ পাঠিয়েছে",
    preheader: "{site}-এ উত্তর দাও।",
    title: "নতুন বন্ধুত্বের অনুরোধ",
    news: "{friend} {site}-এ তোমার বন্ধু হতে চায়। অনুরোধটি গ্রহণ করলে তোমরা দেখতে পাবে কে কখন অনলাইনে আছে, আর একে অপরকে খেলায় আমন্ত্রণ জানাতে পারবে।",
    button: "অনুরোধ দেখো",
    why: "কেউ তোমাকে বন্ধুত্বের অনুরোধ পাঠিয়েছে বলে তুমি এই ই-মেইল পাচ্ছ। নোটিফিকেশন সেটিংসে গিয়ে এই ই-মেইলগুলো বন্ধ করতে পারো।",
    questions: "কোনো প্রশ্ন? লেখো",
  },
  hi: {
    hi: "नमस्ते @{name},",
    hiPlain: "नमस्ते,",
    subject: "{friend} ने तुम्हें दोस्ती का अनुरोध भेजा है",
    preheader: "{site} पर जवाब दो।",
    title: "दोस्ती का नया अनुरोध",
    news: "{friend} {site} पर तुम्हारा दोस्त बनना चाहता है। अनुरोध स्वीकार करो, ताकि तुम दोनों देख सको कि कौन कब ऑनलाइन है और एक-दूसरे को खेल में बुला सको।",
    button: "अनुरोध देखो",
    why: "तुम्हें यह ई-मेल इसलिए मिला क्योंकि किसी ने तुम्हें दोस्ती का अनुरोध भेजा है। तुम ये ई-मेल अपनी सूचना सेटिंग्स में बंद कर सकते हो।",
    questions: "कोई सवाल? लिखो",
  },
  pt: {
    hi: "Oi, @{name}!",
    hiPlain: "Oi!",
    subject: "{friend} te enviou um pedido de amizade",
    preheader: "Responda no {site}.",
    title: "Novo pedido de amizade",
    news: "{friend} quer ser seu amigo no {site}. Aceite o pedido para ver quando vocês estão online e convidar um ao outro para uma partida.",
    button: "Ver o pedido",
    why: "Você recebeu este e-mail porque alguém te enviou um pedido de amizade. Você pode desativar estes e-mails nas suas configurações de notificação.",
    questions: "Dúvidas? Escreva para",
  },
  ko: {
    hi: "@{name}님, 안녕하세요.",
    hiPlain: "안녕하세요.",
    subject: "{friend}님이 친구 요청을 보냈어요",
    preheader: "{site}에서 답해 주세요.",
    title: "새 친구 요청",
    news: "{friend}님이 {site}에서 친구가 되고 싶어 해요. 요청을 수락하면 서로 접속 중인지 보고 게임에 초대할 수 있어요.",
    button: "요청 보기",
    why: "누군가 친구 요청을 보내서 이 이메일을 받으셨어요. 알림 설정에서 이 이메일을 끌 수 있어요.",
    questions: "문의는 다음 주소로 보내 주세요:",
  },
}

/** The words of a language, English (UK) reading English. */
export const friendRequestWords = (language: PlatformLanguage): FriendRequestWords => FRIEND_REQUEST_WORDS[language === "en-GB" ? "en" : language] ?? FRIEND_REQUEST_WORDS.en

/** The variables of the template in Loops: every line of the e-mail, already in the recipient's language, and the address of the site. */
export const FRIEND_REQUEST_VARIABLES = ["subject", "preheader", "title", "greeting", "news", "button", "why", "questions", "link"] as const
export type FriendRequestMailVariables = Record<(typeof FRIEND_REQUEST_VARIABLES)[number], string>

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all)

/** The username as a greeting reads it: 20 characters at most, a leading @ not doubled, no markup. */
const username = (name: string) => plainVariable(Array.from(name.trim().replace(/^@+/, "")).slice(0, 20).join(""))

/** Every line of the e-mail in the recipient's language, with who asked and the site in it. */
export function friendRequestVariables(site: Pick<MailSite, "siteName">, input: Pick<FriendRequestMailInput, "name" | "friend" | "language" | "link">): FriendRequestMailVariables {
  const words = friendRequestWords(input.language)
  const values = { name: username(input.name), friend: plainVariable(input.friend), site: site.siteName }
  return {
    subject: fill(words.subject, values),
    preheader: fill(words.preheader, values),
    title: words.title,
    greeting: values.name ? fill(words.hi, values) : words.hiPlain,
    news: fill(words.news, values),
    button: words.button,
    why: words.why,
    questions: words.questions,
    link: input.link,
  }
}

/** The e-mail: who asked, the button to answer, and why the member gets it (with the way to stop). Built of the variables alone, so that the template of Loops is this very frame with a placeholder in each line. */
export function friendRequestMailParts(site: Pick<MailSite, "contact">, vars: FriendRequestMailVariables, settingsUrl?: string): MailFrame & { text: string } {
  return {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [mailParagraph(vars.greeting), mailParagraph(vars.news), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.why, { small: true, last: true })],
    text: [vars.greeting, "", vars.news, "", `${vars.button}: ${vars.link}`, "", settingsUrl ? `${vars.why} ${settingsUrl}` : vars.why, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeFriendRequestMail(site: MailSite, input: FriendRequestMailInput): MailMessage {
  const variables = friendRequestVariables(site, input)
  const parts = friendRequestMailParts(site, variables, input.settingsUrl)
  return { to: input.to, template: "friend-request", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, input.language) }
}
