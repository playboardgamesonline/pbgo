import { fillAll, MAIL_COMMON, mailDate, mailGreeting, mailLanguageOf, type MailLanguage, type MailWords } from "./mail-language"
import { mailButton, mailLayout, mailParagraph, mailRule, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"
import { ACCOUNT_DELETION_GRACE_DAYS } from "./retention"

// The e-mail that a member gets when they delete their account (PLT-36): it says the account is closed, gives the button that reopens it with the day it stops working, what is deleted for good after that and what stays, and what to do if it was
// not them. Pure, so that the words are tested; the site's own name, contact address and origin come from the app (`apps/web/src/lib/deletion-mail.ts`), the frame from `mail-layout.ts`, and `server/mail.ts` sends it through Loops. It is
// written in the member's language (`mail-language.ts`): the template of Loops, `account-closed`, is this frame with a variable in each line (`mail-templates.ts`).

export { escapeHtml, type MailMessage } from "./mail-layout"

/** What the e-mail says of the site that sends it (`MailSite`). */
export type DeletionMailSite = MailSite

/** Who it goes to, how they are greeted, in which language, the link, whose token only this e-mail holds (`reopenLink` of `@pbgo/accounts`), and the day it works until (an ISO date, written in the language by `mailDate`). */
export type DeletionMailInput = { to: string; name: string; language: string | null; link: string; until: string }

type Line = "subject" | "preheader" | "title" | "closed" | "chance" | "button" | "linkLead" | "after" | "notYou"

/** The words in every language. `{site}`, `{days}` (the days of grace, seven: the plurals are written for it) and `{until}` are filled in. `linkLead` is the text part's line before the link written out. */
export const DELETION_WORDS: MailWords<Line> = {
  en: {
    subject: "Your {site} account is closed",
    preheader: "You have {days} days to reopen it, until {until}.",
    title: "Your account is closed",
    closed: "You deleted your {site} account. It is closed and you are signed out everywhere.",
    chance: "Changed your mind? You have {days} days to reopen it: the button works until {until}.",
    button: "Reopen my account",
    linkLead: "You have {days} days to reopen it. This link works until {until}:",
    after: "After that, your profile, your totals and your ranks are deleted for good. The games you played stay, without your name or your picture.",
    notYou: "Not you? Reopen your account, then change your password.",
  },
  fr: {
    subject: "Ton compte {site} est fermé",
    preheader: "Tu as {days} jours pour le rouvrir, jusqu'au {until}.",
    title: "Ton compte est fermé",
    closed: "Tu as supprimé ton compte {site}. Il est fermé et tu es déconnecté partout.",
    chance: "Tu as changé d'avis ? Tu as {days} jours pour le rouvrir : le bouton marche jusqu'au {until}.",
    button: "Rouvrir mon compte",
    linkLead: "Tu as {days} jours pour le rouvrir. Ce lien marche jusqu'au {until} :",
    after: "Ensuite, ton profil, tes totaux et tes rangs sont supprimés pour de bon. Les parties que tu as jouées restent, sans ton nom ni ta photo.",
    notYou: "Ce n'était pas toi ? Rouvre ton compte, puis change ton mot de passe.",
  },
  es: {
    subject: "Tu cuenta de {site} está cerrada",
    preheader: "Tienes {days} días para reabrirla, hasta el {until}.",
    title: "Tu cuenta está cerrada",
    closed: "Has eliminado tu cuenta de {site}. Está cerrada y has cerrado sesión en todas partes.",
    chance: "¿Has cambiado de idea? Tienes {days} días para reabrirla: el botón funciona hasta el {until}.",
    button: "Reabrir mi cuenta",
    linkLead: "Tienes {days} días para reabrirla. Este enlace funciona hasta el {until}:",
    after: "Después, tu perfil, tus totales y tus rangos se eliminan para siempre. Las partidas que jugaste se quedan, sin tu nombre ni tu foto.",
    notYou: "¿No has sido tú? Reabre tu cuenta y cambia tu contraseña.",
  },
  de: {
    subject: "Dein {site}-Konto ist geschlossen",
    preheader: "Du hast {days} Tage Zeit, es wieder zu öffnen, bis zum {until}.",
    title: "Dein Konto ist geschlossen",
    closed: "Du hast dein {site}-Konto gelöscht. Es ist geschlossen und du bist überall abgemeldet.",
    chance: "Doch anders entschieden? Du hast {days} Tage Zeit, es wieder zu öffnen: Der Button funktioniert bis zum {until}.",
    button: "Mein Konto wieder öffnen",
    linkLead: "Du hast {days} Tage Zeit, es wieder zu öffnen. Dieser Link funktioniert bis zum {until}:",
    after: "Danach werden dein Profil, deine Statistiken und deine Ränge endgültig gelöscht. Die Partien, die du gespielt hast, bleiben, ohne deinen Namen und dein Bild.",
    notYou: "Das warst nicht du? Öffne dein Konto wieder und ändere dann dein Passwort.",
  },
  zh: {
    subject: "你的 {site} 账户已关闭",
    preheader: "你有 {days} 天时间重新开启，截至 {until}。",
    title: "你的账户已关闭",
    closed: "你已删除你的 {site} 账户。账户已关闭，你已在所有设备上退出登录。",
    chance: "改变主意了？你有 {days} 天时间重新开启：按钮在 {until} 前有效。",
    button: "重新开启我的账户",
    linkLead: "你有 {days} 天时间重新开启。此链接在 {until} 前有效：",
    after: "之后，你的个人资料、统计数据和段位将被永久删除。你玩过的对局会保留，但不再显示你的名字和头像。",
    notYou: "不是你本人操作？请重新开启账户，然后修改密码。",
  },
  ja: {
    subject: "{site} のアカウントを閉鎖しました",
    preheader: "{until} まで、{days} 日以内なら再開できます。",
    title: "アカウントを閉鎖しました",
    closed: "{site} のアカウントを削除しました。アカウントは閉鎖され、すべての端末からログアウトしています。",
    chance: "気が変わりましたか？{days} 日以内なら再開できます。ボタンは {until} まで有効です。",
    button: "アカウントを再開する",
    linkLead: "{days} 日以内なら再開できます。このリンクは {until} まで有効です：",
    after: "その後、プロフィール、累計、ランクは完全に削除されます。プレイしたゲームは、名前と写真を外した形で残ります。",
    notYou: "心当たりがない場合は、アカウントを再開してからパスワードを変更してください。",
  },
  ru: {
    subject: "Твой аккаунт {site} закрыт",
    preheader: "У тебя есть {days} дней, чтобы восстановить его, до {until}.",
    title: "Твой аккаунт закрыт",
    closed: "Ты удалил(а) свой аккаунт {site}. Он закрыт, и ты вышел(а) из него на всех устройствах.",
    chance: "Передумал(а)? У тебя есть {days} дней, чтобы восстановить его: кнопка работает до {until}.",
    button: "Восстановить аккаунт",
    linkLead: "У тебя есть {days} дней, чтобы восстановить его. Ссылка работает до {until}:",
    after: "После этого твой профиль, статистика и ранги будут удалены навсегда. Сыгранные партии останутся, но без твоего имени и фото.",
    notYou: "Это был(а) не ты? Восстанови аккаунт и смени пароль.",
  },
  ar: {
    subject: "تم إغلاق حسابك على {site}",
    preheader: "أمامك {days} أيام لإعادة فتحه، حتى {until}.",
    title: "تم إغلاق حسابك",
    closed: "لقد حذفت حسابك على {site}. الحساب مغلق وتم تسجيل خروجك من كل الأجهزة.",
    chance: "غيّرت رأيك؟ أمامك {days} أيام لإعادة فتحه: يعمل الزر حتى {until}.",
    button: "إعادة فتح حسابي",
    linkLead: "أمامك {days} أيام لإعادة فتحه. يعمل هذا الرابط حتى {until}:",
    after: "بعد ذلك، يُحذف ملفك الشخصي وإحصاءاتك ورتبك نهائيًا. تبقى المباريات التي لعبتها، لكن من دون اسمك أو صورتك.",
    notYou: "لست أنت؟ أعد فتح حسابك، ثم غيّر كلمة المرور.",
  },
  bn: {
    subject: "তোমার {site} অ্যাকাউন্ট বন্ধ হয়েছে",
    preheader: "{until} পর্যন্ত, {days} দিনের মধ্যে আবার চালু করতে পারবে।",
    title: "তোমার অ্যাকাউন্ট বন্ধ হয়েছে",
    closed: "তুমি তোমার {site} অ্যাকাউন্ট মুছে দিয়েছ। এটি বন্ধ, আর সব জায়গা থেকে তুমি সাইন আউট হয়ে গেছ।",
    chance: "মত বদলেছ? আবার চালু করতে তোমার হাতে {days} দিন আছে: বোতামটি {until} পর্যন্ত কাজ করবে।",
    button: "আমার অ্যাকাউন্ট আবার চালু করো",
    linkLead: "আবার চালু করতে তোমার হাতে {days} দিন আছে। এই লিংকটি {until} পর্যন্ত কাজ করবে:",
    after: "এরপর তোমার প্রোফাইল, পরিসংখ্যান আর র‍্যাঙ্ক চিরতরে মুছে যাবে। তোমার খেলা গেমগুলো থাকবে, তবে তোমার নাম বা ছবি ছাড়া।",
    notYou: "তুমি করোনি? অ্যাকাউন্টটি আবার চালু করো, তারপর পাসওয়ার্ড বদলে নাও।",
  },
  hi: {
    subject: "तुम्हारा {site} अकाउंट बंद हो गया है",
    preheader: "{until} तक, {days} दिनों के अंदर तुम इसे फिर से खोल सकते हो।",
    title: "तुम्हारा अकाउंट बंद हो गया है",
    closed: "तुमने अपना {site} अकाउंट मिटा दिया है। यह बंद है और तुम हर जगह से साइन आउट हो गए हो।",
    chance: "मन बदल गया? इसे फिर से खोलने के लिए तुम्हारे पास {days} दिन हैं: बटन {until} तक काम करेगा।",
    button: "मेरा अकाउंट फिर से खोलो",
    linkLead: "इसे फिर से खोलने के लिए तुम्हारे पास {days} दिन हैं। यह लिंक {until} तक काम करेगा:",
    after: "उसके बाद तुम्हारी प्रोफ़ाइल, आँकड़े और रैंक हमेशा के लिए मिट जाएँगे। तुम्हारे खेले गए गेम बने रहेंगे, पर तुम्हारे नाम या फ़ोटो के बिना।",
    notYou: "यह तुमने नहीं किया? अपना अकाउंट फिर से खोलो, फिर पासवर्ड बदल दो।",
  },
  pt: {
    subject: "Sua conta no {site} foi encerrada",
    preheader: "Você tem {days} dias para reabri-la, até {until}.",
    title: "Sua conta foi encerrada",
    closed: "Você excluiu sua conta no {site}. Ela está encerrada e você saiu de todos os dispositivos.",
    chance: "Mudou de ideia? Você tem {days} dias para reabri-la: o botão funciona até {until}.",
    button: "Reabrir minha conta",
    linkLead: "Você tem {days} dias para reabri-la. Este link funciona até {until}:",
    after: "Depois disso, seu perfil, seus totais e suas classificações são excluídos para sempre. As partidas que você jogou continuam, sem seu nome nem sua foto.",
    notYou: "Não foi você? Reabra sua conta e depois troque sua senha.",
  },
  ko: {
    subject: "{site} 계정이 닫혔어요",
    preheader: "{until}까지 {days}일 안에 다시 열 수 있어요.",
    title: "계정이 닫혔어요",
    closed: "{site} 계정을 삭제하셨어요. 계정은 닫혔고 모든 기기에서 로그아웃되었어요.",
    chance: "마음이 바뀌셨나요? {days}일 안에 다시 열 수 있어요. 버튼은 {until}까지 작동해요.",
    button: "계정 다시 열기",
    linkLead: "{days}일 안에 다시 열 수 있어요. 이 링크는 {until}까지 작동해요:",
    after: "그 후에는 프로필, 누적 기록, 랭크가 영구히 삭제돼요. 플레이한 게임은 이름과 사진 없이 남아요.",
    notYou: "본인이 아니신가요? 계정을 다시 연 다음 비밀번호를 바꿔 주세요.",
  },
}

/** The variables of the template in Loops: every line in the member's language, and the link. */
export const DELETION_VARIABLES = ["subject", "preheader", "title", "greeting", "closed", "chance", "button", "after", "notYou", "questions", "link"] as const
export type DeletionMailVariables = Record<(typeof DELETION_VARIABLES)[number], string>

/** Every line of the e-mail in the member's language, with the site, the days of grace and the last day in it (written as the language writes a day, `mailDate`), and the lead of the text part. */
export function deletionVariables(site: Pick<MailSite, "siteName">, input: { name: string; language: string | null; link: string; until: string }): DeletionMailVariables & { linkLead: string } {
  const language: MailLanguage = mailLanguageOf(input.language)
  const words = fillAll(DELETION_WORDS[language], { site: site.siteName, days: String(ACCOUNT_DELETION_GRACE_DAYS), until: mailDate(input.until, language) })
  return { ...words, greeting: mailGreeting(language, input.name), questions: MAIL_COMMON[language].questions, link: input.link }
}

/**
 * The e-mail of the link: short, one button. The plain-text part holds the link written out, for a client that shows no HTML; the page has the button alone, since a long address in the body is what a reader skips (and the button is a
 * plain link, which every client follows). Built of the variables alone.
 */
export function deletionMailParts(site: Pick<MailSite, "contact">, vars: DeletionMailVariables & { linkLead?: string }): MailFrame & { text: string } {
  const text = [vars.greeting, "", vars.closed, "", vars.linkLead ?? vars.chance, "", vars.link, "", vars.after, "", vars.notYou, "", `${vars.questions} ${site.contact}`].join("\n")
  const frame = {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [mailParagraph(vars.greeting), mailParagraph(vars.closed), mailParagraph(vars.chance), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.after, { small: true }), mailParagraph(vars.notYou, { small: true, last: true })],
  }
  return { ...frame, text }
}

export function composeDeletionMail(site: DeletionMailSite, input: DeletionMailInput): MailMessage {
  const { linkLead, ...variables } = deletionVariables(site, input)
  const parts = deletionMailParts(site, { ...variables, linkLead })
  return { to: input.to, template: "account-closed", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
