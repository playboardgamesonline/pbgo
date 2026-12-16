import { EMAIL_CODE_TTL_SECONDS } from "@pbgo/accounts"
import { fillAll, MAIL_COMMON, mailGreeting, mailLanguageOf, type MailWords } from "./mail-language"
import { mailCode, mailLayout, mailParagraph, mailRule, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail that holds the code a member types to add this address to their account (docs/accounts.md, "Adding an address"). Pure, so that the words are tested; the site's name, contact address and origin come from the app
// (`apps/web/src/lib/email-code-mail.ts`), the frame from `mail-layout.ts`, and `server/mail.ts` sends it through Loops. It is written in the member's language (`mail-language.ts`): the template of Loops, `email-code`, is this frame
// with a variable in each line (`mail-templates.ts`).

/** Who it goes to, how they are greeted, in which language, and the six digits. */
export type EmailCodeMailInput = { to: string; name: string; language: string | null; code: string }

type Line = "subject" | "preheader" | "title" | "lead" | "notYou"

/** The words in every language. `{code}`, `{site}` and `{minutes}` (ten: the plurals are written for it) are filled in. */
export const EMAIL_CODE_WORDS: MailWords<Line> = {
  en: {
    subject: "{code} is your {site} code",
    preheader: "It works for {minutes} minutes.",
    title: "Your code",
    lead: "Type this code in your {site} settings to add this address and your password to your account. It works for {minutes} minutes.",
    notYou: "Did not ask for it? Ignore this e-mail: nothing changes without the code.",
  },
  fr: {
    subject: "{code} est ton code {site}",
    preheader: "Il marche pendant {minutes} minutes.",
    title: "Ton code",
    lead: "Tape ce code dans tes paramètres {site} pour ajouter cette adresse et ton mot de passe à ton compte. Il marche pendant {minutes} minutes.",
    notYou: "Tu ne l'as pas demandé ? Ignore cet e-mail : rien ne change sans le code.",
  },
  es: {
    subject: "{code} es tu código de {site}",
    preheader: "Funciona durante {minutes} minutos.",
    title: "Tu código",
    lead: "Escribe este código en tus ajustes de {site} para añadir esta dirección y tu contraseña a tu cuenta. Funciona durante {minutes} minutos.",
    notYou: "¿No lo has pedido? Ignora este correo: nada cambia sin el código.",
  },
  de: {
    subject: "{code} ist dein {site}-Code",
    preheader: "Er gilt {minutes} Minuten lang.",
    title: "Dein Code",
    lead: "Gib diesen Code in deinen {site}-Einstellungen ein, um diese Adresse und dein Passwort zu deinem Konto hinzuzufügen. Er gilt {minutes} Minuten lang.",
    notYou: "Nicht angefordert? Ignoriere diese E-Mail: Ohne den Code ändert sich nichts.",
  },
  zh: {
    subject: "{code} 是你的 {site} 验证码",
    preheader: "{minutes} 分钟内有效。",
    title: "你的验证码",
    lead: "在 {site} 的设置中输入此验证码，即可将这个邮箱地址和你的密码添加到账户。验证码 {minutes} 分钟内有效。",
    notYou: "不是你申请的？请忽略这封邮件：没有验证码，什么都不会改变。",
  },
  ja: {
    subject: "{site} の確認コードは {code} です",
    preheader: "{minutes} 分間有効です。",
    title: "確認コード",
    lead: "{site} の設定でこのコードを入力すると、このメールアドレスとパスワードがアカウントに追加されます。コードは {minutes} 分間有効です。",
    notYou: "心当たりがない場合は、このメールを無視してください。コードがなければ何も変わりません。",
  },
  ru: {
    subject: "{code} — твой код {site}",
    preheader: "Он действует {minutes} минут.",
    title: "Твой код",
    lead: "Введи этот код в настройках {site}, чтобы добавить этот адрес и пароль к своему аккаунту. Код действует {minutes} минут.",
    notYou: "Не запрашивал(а)? Просто проигнорируй это письмо: без кода ничего не изменится.",
  },
  ar: {
    subject: "{code} هو رمزك على {site}",
    preheader: "يعمل لمدة {minutes} دقائق.",
    title: "رمزك",
    lead: "اكتب هذا الرمز في إعداداتك على {site} لإضافة هذا العنوان وكلمة مرورك إلى حسابك. يعمل لمدة {minutes} دقائق.",
    notYou: "لم تطلبه؟ تجاهل هذه الرسالة: لا يتغيّر شيء من دون الرمز.",
  },
  bn: {
    subject: "{code} তোমার {site} কোড",
    preheader: "এটি {minutes} মিনিট কাজ করবে।",
    title: "তোমার কোড",
    lead: "এই ঠিকানা আর তোমার পাসওয়ার্ড অ্যাকাউন্টে যোগ করতে {site}-এর সেটিংসে এই কোডটি লেখো। এটি {minutes} মিনিট কাজ করবে।",
    notYou: "তুমি চাওনি? এই ই-মেইলটি উপেক্ষা করো: কোড ছাড়া কিছুই বদলাবে না।",
  },
  hi: {
    subject: "{code} तुम्हारा {site} कोड है",
    preheader: "यह {minutes} मिनट तक काम करेगा।",
    title: "तुम्हारा कोड",
    lead: "यह पता और अपना पासवर्ड अकाउंट में जोड़ने के लिए {site} की सेटिंग्स में यह कोड डालो। यह {minutes} मिनट तक काम करेगा।",
    notYou: "तुमने नहीं माँगा? इस ई-मेल को अनदेखा करो: कोड के बिना कुछ नहीं बदलेगा।",
  },
  pt: {
    subject: "{code} é o seu código do {site}",
    preheader: "Ele vale por {minutes} minutos.",
    title: "Seu código",
    lead: "Digite este código nas suas configurações do {site} para adicionar este endereço e sua senha à sua conta. Ele vale por {minutes} minutos.",
    notYou: "Não pediu? Ignore este e-mail: nada muda sem o código.",
  },
  ko: {
    subject: "{site} 인증 코드는 {code}예요",
    preheader: "{minutes}분 동안 유효해요.",
    title: "인증 코드",
    lead: "{site} 설정에 이 코드를 입력하면 이 주소와 비밀번호가 계정에 추가돼요. 코드는 {minutes}분 동안 유효해요.",
    notYou: "요청하지 않으셨나요? 이 이메일은 무시하셔도 돼요. 코드 없이는 아무것도 바뀌지 않아요.",
  },
}

/** The variables of the template in Loops: every line in the member's language, and the code. */
export const EMAIL_CODE_VARIABLES = ["subject", "preheader", "title", "greeting", "lead", "notYou", "questions", "code"] as const
export type EmailCodeMailVariables = Record<(typeof EMAIL_CODE_VARIABLES)[number], string>

export function emailCodeVariables(site: Pick<MailSite, "siteName">, input: Pick<EmailCodeMailInput, "name" | "language" | "code">): EmailCodeMailVariables {
  const language = mailLanguageOf(input.language)
  const words = fillAll(EMAIL_CODE_WORDS[language], { code: input.code, site: site.siteName, minutes: String(Math.round(EMAIL_CODE_TTL_SECONDS / 60)) })
  return { ...words, greeting: mailGreeting(language, input.name), questions: MAIL_COMMON[language].questions, code: input.code }
}

export function emailCodeMailParts(site: Pick<MailSite, "contact">, vars: EmailCodeMailVariables): MailFrame & { text: string } {
  return {
    subject: vars.subject,
    preheader: vars.preheader,
    title: vars.title,
    questions: vars.questions,
    body: [mailParagraph(vars.greeting), mailParagraph(vars.lead), mailCode(vars.code), mailRule(), mailParagraph(vars.notYou, { small: true, last: true })],
    text: [vars.greeting, "", vars.lead, "", vars.code, "", vars.notYou, "", `${vars.questions} ${site.contact}`].join("\n"),
  }
}

export function composeEmailCodeMail(site: MailSite, input: EmailCodeMailInput): MailMessage {
  const variables = emailCodeVariables(site, input)
  const parts = emailCodeMailParts(site, variables)
  return { to: input.to, template: "email-code", variables, subject: parts.subject, text: parts.text, html: mailLayout(site, parts, mailLanguageOf(input.language)) }
}
