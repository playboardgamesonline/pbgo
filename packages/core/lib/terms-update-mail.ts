import type { PlatformLanguage } from "@pbgo/accounts"
import { fillAll, MAIL_COMMON, mailDate, mailGreeting, mailLanguageOf, type MailLanguage } from "./mail-language"
import { mailButton, mailLayout, mailParagraph, mailRule, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"
import { TERMS_REQUIRED_FROM } from "./terms"

// The e-mail that tells every member the terms change, and the words of what changes, which the window of the hub that asks to accept them says too (`TermsUpdate`). It is a message about the account and only that: no news, no game, no offer,
// so it goes to every member with an address, whatever they answered about the newsletter. Pure, in the recipient's language, through the template `terms-update` of Loops, whose every line is a variable (`mail-templates.ts`).
// The next change of the terms writes `TERMS_CHANGES` again. docs/accounts.md, "New terms".

/** What this version of the terms (`TERMS_VERSION`) changes, in a sentence each: `emails`, what a member is written to about, and `changes`, how a new version is told and accepted. */
export const TERMS_CHANGES: Record<MailLanguage, { emails: string; changes: string }> = {
  en: {
    emails: "You get e-mails about your account: signing in, security and changes to the terms. The site's news is separate, and only comes if you say yes.",
    changes: "When the terms change, you are told on the site and by e-mail, and asked to accept them. The version you accepted is kept.",
  },
  fr: {
    emails: "Tu reçois des e-mails pour ton compte : la connexion, la sécurité et les changements de conditions. Les actualités du site sont à part, et tu ne les reçois que si tu dis oui.",
    changes: "Quand les conditions changent, un message te prévient sur le site et par e-mail, et ton accord t'est demandé. La version que tu as acceptée est conservée.",
  },
  es: {
    emails: "Recibes correos sobre tu cuenta: el inicio de sesión, la seguridad y los cambios en las condiciones. Las novedades del sitio van aparte, y solo las recibes si dices que sí.",
    changes: "Cuando las condiciones cambian, recibes un aviso en el sitio y por correo, y se te pide que las aceptes. La versión que has aceptado queda guardada.",
  },
  de: {
    emails: "Du bekommst E-Mails zu deinem Konto: Anmeldung, Sicherheit und Änderungen der Bedingungen. Die Neuigkeiten der Website sind davon getrennt, und du bekommst sie nur, wenn du Ja sagst.",
    changes: "Wenn sich die Bedingungen ändern, erfährst du es auf der Website und per E-Mail und wirst gebeten, sie zu akzeptieren. Gespeichert wird, welche Fassung du akzeptiert hast.",
  },
  zh: {
    emails: "你会收到与账户有关的邮件：登录、安全和条款变更。网站的新闻邮件是分开的，只有你同意才会收到。",
    changes: "条款变更时，你会在网站上并通过邮件收到通知，并需要确认接受。你接受的版本会被保存。",
  },
  ja: {
    emails: "ログイン、セキュリティ、規約の変更など、アカウントについてメールをお送りします。ニュースは別で、希望した場合にだけ届きます。",
    changes: "規約が変わるときは、サイトとメールでお知らせし、同意をお願いします。同意した版は記録されます。",
  },
  ru: {
    emails: "Тебе приходят письма о твоём аккаунте: вход, безопасность и изменения условий. Новости сайта — отдельно, они приходят, только если ты согласишься.",
    changes: "Когда условия меняются, об этом сообщается на сайте и по почте, и их нужно принять. Версия, которую ты принимаешь, сохраняется.",
  },
  ar: {
    emails: "تصلك رسائل بشأن حسابك: تسجيل الدخول والأمان وتغييرات الشروط. أما أخبار الموقع فمنفصلة، ولا تصلك إلا إذا وافقت.",
    changes: "عندما تتغيّر الشروط، يصلك إشعار على الموقع وعبر البريد الإلكتروني ويُطلب منك قبولها. وتُحفظ النسخة التي قبلتها.",
  },
  bn: {
    emails: "তোমার অ্যাকাউন্ট নিয়ে তুমি ই-মেইল পাও: সাইন-ইন, নিরাপত্তা আর শর্তাবলির পরিবর্তন। সাইটের খবর আলাদা, তুমি হ্যাঁ বললে তবেই পাবে।",
    changes: "শর্তাবলি বদলালে তুমি সাইটে ও ই-মেইলে জানতে পারো, আর তোমাকে তা মেনে নিতে বলা হয়। তুমি যে সংস্করণ মেনে নিয়েছ তা রাখা হয়।",
  },
  hi: {
    emails: "तुम्हें अपने खाते के बारे में ई-मेल मिलते हैं: साइन-इन, सुरक्षा और शर्तों में बदलाव। साइट की ख़बरें अलग हैं, और तुम्हारे हाँ कहने पर ही मिलती हैं।",
    changes: "शर्तें बदलने पर तुम्हें साइट पर और ई-मेल से बताया जाता है, और उन्हें स्वीकार करने को कहा जाता है। तुमने जो संस्करण स्वीकार किया, वह रखा जाता है।",
  },
  pt: {
    emails: "Você recebe e-mails sobre a sua conta: o acesso, a segurança e as mudanças nos termos. As novidades do site são à parte, e você só as recebe se disser sim.",
    changes: "Quando os termos mudam, você recebe um aviso no site e por e-mail, com o pedido para aceitá-los. A versão que você aceitou fica guardada.",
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
    subject: "Terms of Use update: what changes on {date}",
    preheader: "What changes, in two points.",
    title: "{site} is updating its Terms of Use",
    news: "The new Terms of Use of {site} apply from {date}. Here is what changes:",
    action: "The next time you visit the site, a window will ask you to accept them. If you don't agree, you can delete your account in your settings.",
    button: "Read the terms",
    why: "You get this e-mail because you have an account on {site}.",
  },
  fr: {
    subject: "Mise à jour des conditions d'utilisation : ce qui change le {date}",
    preheader: "Ce qui change, en deux points.",
    title: "{site} met à jour ses conditions d'utilisation",
    news: "Les nouvelles conditions d'utilisation de {site} s'appliquent à partir du {date}. Voici ce qui change :",
    action: "À ta prochaine visite sur le site, une fenêtre te demandera de les accepter. Si tu n'es pas d'accord, tu peux supprimer ton compte dans tes paramètres.",
    button: "Lire les conditions",
    why: "Tu reçois cet e-mail parce que tu as un compte sur {site}.",
  },
  es: {
    subject: "Actualización de las condiciones de uso: lo que cambia el {date}",
    preheader: "Lo que cambia, en dos puntos.",
    title: "{site} actualiza sus condiciones de uso",
    news: "Las nuevas condiciones de uso de {site} se aplican a partir del {date}. Esto es lo que cambia:",
    action: "En tu próxima visita al sitio, una ventana te pedirá que las aceptes. Si no estás de acuerdo, puedes eliminar tu cuenta en tus ajustes.",
    button: "Leer las condiciones",
    why: "Recibes este correo porque tienes una cuenta en {site}.",
  },
  de: {
    subject: "Aktualisierte Nutzungsbedingungen: Das ändert sich am {date}",
    preheader: "Was sich ändert, in zwei Punkten.",
    title: "{site} aktualisiert die Nutzungsbedingungen",
    news: "Die neuen Nutzungsbedingungen von {site} gelten ab dem {date}. Das ändert sich:",
    action: "Bei deinem nächsten Besuch bittet dich ein Fenster, sie zu akzeptieren. Wenn du nicht einverstanden bist, kannst du dein Konto in deinen Einstellungen löschen.",
    button: "Bedingungen lesen",
    why: "Du bekommst diese E-Mail, weil du ein Konto bei {site} hast.",
  },
  zh: {
    subject: "使用条款更新：{date}起的变更",
    preheader: "两点说明变更内容。",
    title: "{site} 更新使用条款",
    news: "{site} 的新使用条款自{date}起生效。变更内容如下：",
    action: "你下次访问网站时，会出现一个窗口请你接受新条款。如果你不同意，可以在设置中删除账户。",
    button: "阅读条款",
    why: "你收到这封邮件，是因为你在 {site} 拥有账户。",
  },
  ja: {
    subject: "利用規約の改定：{date}からの変更点",
    preheader: "変更点は2つです。",
    title: "{site} の利用規約を改定します",
    news: "{site} の新しい利用規約は{date}から適用されます。変更点は次のとおりです。",
    action: "次にサイトを開いたとき、同意を確認する画面が表示されます。同意されない場合は、設定からアカウントを削除できます。",
    button: "規約を読む",
    why: "{site} のアカウントをお持ちのため、このメールをお送りしています。",
  },
  ru: {
    subject: "Обновление условий использования: что изменится {date}",
    preheader: "Что меняется, в двух пунктах.",
    title: "{site} обновляет условия использования",
    news: "Новые условия использования {site} вступают в силу {date}. Вот что меняется:",
    action: "При следующем посещении сайта появится окно с просьбой их принять. Если ты не согласишься, аккаунт можно удалить в настройках.",
    button: "Прочитать условия",
    why: "Это письмо пришло, потому что у тебя есть аккаунт на {site}.",
  },
  ar: {
    subject: "تحديث شروط الاستخدام: ما الذي يتغيّر في {date}",
    preheader: "ما الذي يتغيّر، في نقطتين.",
    title: "{site}: تحديث شروط الاستخدام",
    news: "تسري شروط الاستخدام الجديدة لموقع {site} ابتداءً من {date}. إليك ما يتغيّر:",
    action: "في زيارتك القادمة للموقع، ستظهر نافذة تطلب منك قبولها. إذا لم توافق، يمكنك حذف حسابك من الإعدادات.",
    button: "قراءة الشروط",
    why: "تصلك هذه الرسالة لأن لديك حسابًا على {site}.",
  },
  bn: {
    subject: "ব্যবহারের শর্তাবলির হালনাগাদ: {date} থেকে যা বদলাচ্ছে",
    preheader: "কী বদলাচ্ছে, দুটি কথায়।",
    title: "{site} ব্যবহারের শর্তাবলি হালনাগাদ করছে",
    news: "{site}-এর নতুন ব্যবহারের শর্তাবলি {date} থেকে কার্যকর হবে। যা বদলাচ্ছে:",
    action: "পরের বার সাইটে এলে একটি উইন্ডো তোমাকে সেগুলো মেনে নিতে বলবে। রাজি না হলে সেটিংস থেকে তোমার অ্যাকাউন্ট মুছে ফেলতে পারো।",
    button: "শর্তাবলি পড়ো",
    why: "{site}-এ তোমার অ্যাকাউন্ট আছে বলে তুমি এই ই-মেইল পাচ্ছ।",
  },
  hi: {
    subject: "उपयोग की शर्तों में अपडेट: {date} से क्या बदल रहा है",
    preheader: "क्या बदल रहा है, दो बातों में।",
    title: "{site} अपनी उपयोग की शर्तें अपडेट कर रहा है",
    news: "{site} की नई उपयोग की शर्तें {date} से लागू होंगी। यह बदल रहा है:",
    action: "अगली बार साइट पर आने पर एक विंडो तुमसे इन्हें स्वीकार करने को कहेगी। सहमत न होने पर तुम सेटिंग्स में अपना खाता मिटा सकते हो।",
    button: "शर्तें पढ़ो",
    why: "तुम्हें यह ई-मेल इसलिए मिला क्योंकि {site} पर तुम्हारा खाता है।",
  },
  pt: {
    subject: "Atualização dos termos de uso: o que muda em {date}",
    preheader: "O que muda, em dois pontos.",
    title: "{site} atualiza seus termos de uso",
    news: "Os novos termos de uso do {site} valem a partir de {date}. Veja o que muda:",
    action: "Na sua próxima visita ao site, uma janela vai pedir que você os aceite. Se não concordar, você pode excluir sua conta nas configurações.",
    button: "Ler os termos",
    why: "Você recebeu este e-mail porque tem uma conta no {site}.",
  },
  ko: {
    subject: "이용약관 업데이트: {date}부터 바뀌는 점",
    preheader: "바뀌는 점 두 가지를 알려드려요.",
    title: "{site} 이용약관을 업데이트해요",
    news: "{site}의 새 이용약관이 {date}부터 적용돼요. 바뀌는 점은 다음과 같아요.",
    action: "다음에 사이트를 방문하면 동의를 요청하는 창이 나타나요. 동의하지 않으면 설정에서 계정을 삭제할 수 있어요.",
    button: "약관 읽기",
    why: "{site}에 계정이 있어서 이 이메일을 받으셨어요.",
  },
}

/** Who signs every e-mail to the members: the owner, then the site. One person makes it, so no line says "we". */
const SIGNATURE = "oré ˖ ࣪⊹), Play Board Games Online"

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
      mailParagraph(SIGNATURE),
      mailButton(vars.button, vars.link),
      mailRule(),
      mailParagraph(vars.why, { small: true, last: true }),
    ],
    text: [vars.greeting, "", vars.news, "", vars.emails, "", vars.changes, "", vars.action, "", SIGNATURE, "", `${vars.button}: ${vars.link}`, "", vars.why, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeTermsUpdateMail(site: MailSite, input: TermsUpdateMailInput): MailMessage {
  const variables = termsUpdateVariables(site, input)
  const parts = termsUpdateMailParts(site, variables)
  return { to: input.to, template: "terms-update", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
