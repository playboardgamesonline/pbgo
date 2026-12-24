import type { PlatformLanguage } from "@pbgo/accounts"
import { fillAll, MAIL_COMMON, mailDate, mailGreeting, mailLanguageOf, type MailLanguage } from "./mail-language"
import { mailButton, mailLayout, mailParagraph, mailRule, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"
import { TERMS_REQUIRED_FROM } from "./terms"

// The e-mail that tells every member the terms change, and the words of what changes, which the window of the hub that asks to accept them says too (`TermsUpdate`). It is a message about the account and only that: no news, no game, no offer,
// so it goes to every member with an address, whatever they answered about the newsletter. Pure, in the recipient's language, through the template `terms-update` of Loops, whose every line is a variable (`mail-templates.ts`).
// The next change of the terms writes `TERMS_CHANGES` again. docs/accounts.md, "New terms".

/** What this version of the terms (`TERMS_VERSION`) changes, in a sentence each: `emails`, what we write to a member about, and `changes`, how a new version is told and accepted. */
export const TERMS_CHANGES: Record<MailLanguage, { emails: string; changes: string }> = {
  en: {
    emails: "We write to you about your account: signing in, security and changes to the terms. Our news is separate, and you only get it if you say yes.",
    changes: "When the terms change, we tell you on the site and by e-mail, and we ask you to accept them. We keep the version you accepted.",
  },
  fr: {
    emails: "On t'écrit pour ton compte : la connexion, la sécurité et les changements de conditions. Nos actualités sont à part, et tu ne les reçois que si tu dis oui.",
    changes: "Quand les conditions changent, on te prévient sur le site et par e-mail, et on te demande de les accepter. On garde la version que tu as acceptée.",
  },
  es: {
    emails: "Te escribimos por tu cuenta: el inicio de sesión, la seguridad y los cambios en las condiciones. Nuestras novedades van aparte, y solo las recibes si dices que sí.",
    changes: "Cuando las condiciones cambian, te avisamos en el sitio y por correo, y te pedimos que las aceptes. Guardamos la versión que has aceptado.",
  },
  de: {
    emails: "Wir schreiben dir zu deinem Konto: Anmeldung, Sicherheit und Änderungen der Bedingungen. Unsere Neuigkeiten sind davon getrennt, und du bekommst sie nur, wenn du Ja sagst.",
    changes: "Wenn sich die Bedingungen ändern, sagen wir es dir auf der Website und per E-Mail und bitten dich, sie zu akzeptieren. Wir speichern, welche Fassung du akzeptiert hast.",
  },
  zh: {
    emails: "我们会就你的账户给你写信：登录、安全和条款变更。我们的新闻邮件是分开的，只有你同意才会收到。",
    changes: "条款变更时，我们会在网站上并通过邮件告诉你，并请你接受。我们会保存你接受的版本。",
  },
  ja: {
    emails: "ログイン、セキュリティ、規約の変更など、アカウントについてメールをお送りします。ニュースは別で、希望した場合にだけ届きます。",
    changes: "規約が変わるときは、サイトとメールでお知らせし、同意をお願いします。同意した版は記録されます。",
  },
  ru: {
    emails: "Мы пишем тебе о твоём аккаунте: вход, безопасность и изменения условий. Наши новости — отдельно, они приходят, только если ты согласишься.",
    changes: "Когда условия меняются, мы сообщаем об этом на сайте и по почте и просим их принять. Мы храним версию, которую ты принимаешь.",
  },
  ar: {
    emails: "نراسلك بشأن حسابك: تسجيل الدخول والأمان وتغييرات الشروط. أما أخبارنا فمنفصلة، ولا تصلك إلا إذا وافقت.",
    changes: "عندما تتغيّر الشروط، نخبرك على الموقع وعبر البريد الإلكتروني ونطلب منك قبولها. ونحتفظ بالنسخة التي قبلتها.",
  },
  bn: {
    emails: "আমরা তোমার অ্যাকাউন্ট নিয়ে লিখি: সাইন-ইন, নিরাপত্তা আর শর্তাবলির পরিবর্তন। আমাদের খবর আলাদা, তুমি হ্যাঁ বললে তবেই পাবে।",
    changes: "শর্তাবলি বদলালে আমরা সাইটে ও ই-মেইলে জানাই, আর তোমাকে তা মেনে নিতে বলি। তুমি যে সংস্করণ মেনে নিয়েছ তা আমরা রাখি।",
  },
  hi: {
    emails: "हम तुम्हें तुम्हारे खाते के बारे में लिखते हैं: साइन-इन, सुरक्षा और शर्तों में बदलाव। हमारी ख़बरें अलग हैं, और तुम्हारे हाँ कहने पर ही मिलती हैं।",
    changes: "शर्तें बदलने पर हम साइट पर और ई-मेल से बताते हैं, और तुमसे उन्हें स्वीकार करने को कहते हैं। तुमने जो संस्करण स्वीकार किया, उसे हम रखते हैं।",
  },
  pt: {
    emails: "Escrevemos sobre a sua conta: o acesso, a segurança e as mudanças nos termos. Nossas novidades são à parte, e você só as recebe se disser sim.",
    changes: "Quando os termos mudam, avisamos no site e por e-mail e pedimos que você os aceite. Guardamos a versão que você aceitou.",
  },
  ko: {
    emails: "로그인, 보안, 약관 변경처럼 계정에 관한 내용을 이메일로 보내드려요. 새 소식은 별개이고, 받겠다고 한 경우에만 보내드려요.",
    changes: "약관이 바뀌면 사이트와 이메일로 알려드리고 동의를 요청해요. 동의한 버전은 보관해요.",
  },
}

/** The words of the e-mail in one language. `{site}` and `{date}`, the day the new terms apply, are filled in. */
export type TermsUpdateWords = { subject: string; preheader: string; title: string; news: string; action: string; button: string; why: string }

export const TERMS_UPDATE_WORDS: Record<MailLanguage, TermsUpdateWords> = {
  en: {
    subject: "Our Terms of Use change on {date}",
    preheader: "What changes, in two points.",
    title: "Our terms are changing",
    news: "The new Terms of Use of {site} apply from {date}. Here is what changes:",
    action: "The next time you visit the site, we'll ask you to accept them. If you don't agree, you can delete your account in your settings.",
    button: "Read the terms",
    why: "You get this e-mail because you have an account on {site}. It is about your account, not our newsletter.",
  },
  fr: {
    subject: "Nos conditions d'utilisation changent le {date}",
    preheader: "Ce qui change, en deux points.",
    title: "Nos conditions changent",
    news: "Les nouvelles conditions d'utilisation de {site} s'appliquent à partir du {date}. Voici ce qui change :",
    action: "À ta prochaine visite sur le site, on te demandera de les accepter. Si tu n'es pas d'accord, tu peux supprimer ton compte dans tes paramètres.",
    button: "Lire les conditions",
    why: "Tu reçois cet e-mail parce que tu as un compte sur {site}. Il concerne ton compte, ce n'est pas notre newsletter.",
  },
  es: {
    subject: "Nuestras condiciones de uso cambian el {date}",
    preheader: "Lo que cambia, en dos puntos.",
    title: "Nuestras condiciones cambian",
    news: "Las nuevas condiciones de uso de {site} se aplican a partir del {date}. Esto es lo que cambia:",
    action: "En tu próxima visita al sitio te pediremos que las aceptes. Si no estás de acuerdo, puedes eliminar tu cuenta en tus ajustes.",
    button: "Leer las condiciones",
    why: "Recibes este correo porque tienes una cuenta en {site}. Trata de tu cuenta, no es nuestro boletín.",
  },
  de: {
    subject: "Unsere Nutzungsbedingungen ändern sich am {date}",
    preheader: "Was sich ändert, in zwei Punkten.",
    title: "Unsere Bedingungen ändern sich",
    news: "Die neuen Nutzungsbedingungen von {site} gelten ab dem {date}. Das ändert sich:",
    action: "Bei deinem nächsten Besuch bitten wir dich, sie zu akzeptieren. Wenn du nicht einverstanden bist, kannst du dein Konto in deinen Einstellungen löschen.",
    button: "Bedingungen lesen",
    why: "Du bekommst diese E-Mail, weil du ein Konto bei {site} hast. Es geht um dein Konto, nicht um unseren Newsletter.",
  },
  zh: {
    subject: "我们的使用条款将于{date}变更",
    preheader: "两点说明变更内容。",
    title: "我们的条款有变更",
    news: "{site} 的新使用条款自{date}起生效。变更内容如下：",
    action: "你下次访问网站时，我们会请你接受新条款。如果你不同意，可以在设置中删除账户。",
    button: "阅读条款",
    why: "你收到这封邮件，是因为你在 {site} 拥有账户。本邮件与你的账户有关，不是新闻邮件。",
  },
  ja: {
    subject: "利用規約が{date}に変わります",
    preheader: "変更点は2つです。",
    title: "利用規約が変わります",
    news: "{site} の新しい利用規約は{date}から適用されます。変更点は次のとおりです。",
    action: "次にサイトを開いたとき、同意をお願いします。同意されない場合は、設定からアカウントを削除できます。",
    button: "規約を読む",
    why: "{site} のアカウントをお持ちのため、このメールをお送りしています。アカウントに関するお知らせで、ニュースレターではありません。",
  },
  ru: {
    subject: "Наши условия использования меняются: {date}",
    preheader: "Что меняется, в двух пунктах.",
    title: "Наши условия меняются",
    news: "Новые условия использования {site} вступают в силу {date}. Вот что меняется:",
    action: "При следующем посещении сайта мы попросим тебя их принять. Если ты не согласишься, аккаунт можно удалить в настройках.",
    button: "Прочитать условия",
    why: "Это письмо пришло, потому что у тебя есть аккаунт на {site}. Оно касается аккаунта, это не наша рассылка.",
  },
  ar: {
    subject: "تتغيّر شروط الاستخدام لدينا في {date}",
    preheader: "ما الذي يتغيّر، في نقطتين.",
    title: "شروطنا تتغيّر",
    news: "تسري شروط الاستخدام الجديدة لموقع {site} ابتداءً من {date}. إليك ما يتغيّر:",
    action: "في زيارتك القادمة للموقع، سنطلب منك قبولها. إذا لم توافق، يمكنك حذف حسابك من الإعدادات.",
    button: "قراءة الشروط",
    why: "تصلك هذه الرسالة لأن لديك حسابًا على {site}. وهي تخص حسابك، وليست نشرتنا الإخبارية.",
  },
  bn: {
    subject: "{date} থেকে আমাদের ব্যবহারের শর্তাবলি বদলাচ্ছে",
    preheader: "কী বদলাচ্ছে, দুটি কথায়।",
    title: "আমাদের শর্তাবলি বদলাচ্ছে",
    news: "{site}-এর নতুন ব্যবহারের শর্তাবলি {date} থেকে কার্যকর হবে। যা বদলাচ্ছে:",
    action: "পরের বার সাইটে এলে আমরা তোমাকে সেগুলো মেনে নিতে বলব। রাজি না হলে সেটিংস থেকে তোমার অ্যাকাউন্ট মুছে ফেলতে পারো।",
    button: "শর্তাবলি পড়ো",
    why: "{site}-এ তোমার অ্যাকাউন্ট আছে বলে তুমি এই ই-মেইল পাচ্ছ। এটি তোমার অ্যাকাউন্ট নিয়ে, আমাদের নিউজলেটার নয়।",
  },
  hi: {
    subject: "{date} से हमारी उपयोग की शर्तें बदल रही हैं",
    preheader: "क्या बदल रहा है, दो बातों में।",
    title: "हमारी शर्तें बदल रही हैं",
    news: "{site} की नई उपयोग की शर्तें {date} से लागू होंगी। यह बदल रहा है:",
    action: "अगली बार साइट पर आने पर हम तुमसे इन्हें स्वीकार करने को कहेंगे। सहमत न होने पर तुम सेटिंग्स में अपना खाता मिटा सकते हो।",
    button: "शर्तें पढ़ो",
    why: "तुम्हें यह ई-मेल इसलिए मिला क्योंकि {site} पर तुम्हारा खाता है। यह तुम्हारे खाते के बारे में है, हमारा न्यूज़लेटर नहीं।",
  },
  pt: {
    subject: "Nossos termos de uso mudam em {date}",
    preheader: "O que muda, em dois pontos.",
    title: "Nossos termos vão mudar",
    news: "Os novos termos de uso do {site} valem a partir de {date}. Veja o que muda:",
    action: "Na sua próxima visita ao site, vamos pedir que você os aceite. Se não concordar, você pode excluir sua conta nas configurações.",
    button: "Ler os termos",
    why: "Você recebeu este e-mail porque tem uma conta no {site}. Ele é sobre a sua conta, não é a nossa newsletter.",
  },
  ko: {
    subject: "{date}부터 이용약관이 바뀌어요",
    preheader: "바뀌는 점 두 가지를 알려드려요.",
    title: "이용약관이 바뀌어요",
    news: "{site}의 새 이용약관이 {date}부터 적용돼요. 바뀌는 점은 다음과 같아요.",
    action: "다음에 사이트를 방문하면 동의를 요청할게요. 동의하지 않으면 설정에서 계정을 삭제할 수 있어요.",
    button: "약관 읽기",
    why: "{site}에 계정이 있어서 이 이메일을 받으셨어요. 계정에 관한 안내이며 뉴스레터가 아니에요.",
  },
}

/** The variables of the template in Loops: every line of the e-mail, already in the recipient's language, and the address of the terms. */
export const TERMS_UPDATE_VARIABLES = ["subject", "preheader", "title", "greeting", "news", "emails", "changes", "action", "button", "why", "questions", "link"] as const
export type TermsUpdateMailVariables = Record<(typeof TERMS_UPDATE_VARIABLES)[number], string>

export type TermsUpdateMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain greeting. */
  name: string
  /** The recipient's language (their account's, else English). */
  language: PlatformLanguage
}

/** Where the terms are, in the recipient's language. */
const termsLink = (origin: string, language: MailLanguage) => `${origin.replace(/\/+$/, "")}${language === "en" ? "" : `/${language}`}/terms`

export function termsUpdateVariables(site: Pick<MailSite, "siteName" | "origin">, input: Omit<TermsUpdateMailInput, "to">): TermsUpdateMailVariables {
  const language = mailLanguageOf(input.language)
  const words = fillAll(TERMS_UPDATE_WORDS[language], { site: site.siteName, date: mailDate(TERMS_REQUIRED_FROM, language) })
  return { ...words, ...TERMS_CHANGES[language], greeting: mailGreeting(language, input.name), questions: MAIL_COMMON[language].questions, link: termsLink(site.origin, language) }
}

/** The e-mail: the day, the two changes, the button to the terms, what comes next and why the member gets it. Built of the variables alone, so that the template of Loops is this very frame with a placeholder in each line. */
export function termsUpdateMailParts(site: Pick<MailSite, "contact">, vars: TermsUpdateMailVariables): MailFrame & { text: string } {
  return {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [
      mailParagraph(vars.greeting),
      mailParagraph(vars.news),
      mailParagraph(vars.emails),
      mailParagraph(vars.changes),
      mailParagraph(vars.action),
      mailButton(vars.button, vars.link),
      mailRule(),
      mailParagraph(vars.why, { small: true, last: true }),
    ],
    text: [vars.greeting, "", vars.news, "", vars.emails, "", vars.changes, "", vars.action, "", `${vars.button}: ${vars.link}`, "", vars.why, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeTermsUpdateMail(site: MailSite, input: TermsUpdateMailInput): MailMessage {
  const variables = termsUpdateVariables(site, input)
  const parts = termsUpdateMailParts(site, variables)
  return { to: input.to, template: "terms-update", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
