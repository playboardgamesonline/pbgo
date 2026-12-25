import { LANGUAGE_KEY } from "@pbgo/accounts"
import { fillAll, MAIL_COMMON, mailLanguageOf, type MailLanguage, type MailWords } from "./mail-language"
import { mailButton, mailCode, mailLayout, mailParagraph, mailRule, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mails that Supabase Auth asks for (the sign-up's code, the change of address), in the frame of the site's own e-mails (`mail-layout.ts`). Supabase calls the site's Send Email hook (`/api/hub/auth-mail`, signed) instead of sending
// them itself, and the site sends them through Loops' API like its own (`server/mail.ts`): Loops' SMTP refused the JSON of Supabase's templates (2026-12-16), and the hook writes them in the member's language (`pbgo_locale` of the
// account's metadata) without a template per language. The page is the template of Loops (`emails/loops/`), this frame with a variable in each line (`mail-templates.ts`): docs/accounts.md, "The e-mails".

/** The site, as the templates name it: the production origin, since a template is the same for every deployment. */
export type AuthTemplateSite = Pick<MailSite, "siteName" | "contact" | "origin">

type SignupLine = "subject" | "preheader" | "title" | "lead" | "orClick" | "button" | "notYou"

/** Confirm signup: the words in every language. `{code}` and `{site}` are filled in. */
export const CONFIRM_SIGNUP_WORDS: MailWords<SignupLine> = {
  en: {
    subject: "{code} is your {site} code",
    preheader: "Type it on the page you signed up on.",
    title: "Confirm your e-mail address",
    lead: "Type this code on the page you signed up on to finish creating your {site} account.",
    orClick: "Or confirm with a click:",
    button: "Confirm my address",
    notYou: "Did not create an account? Ignore this e-mail: nothing happens without the code.",
  },
  fr: {
    subject: "{code} est ton code {site}",
    preheader: "Tape-le sur la page où tu t'es inscrit.",
    title: "Confirme ton adresse e-mail",
    lead: "Tape ce code sur la page où tu t'es inscrit pour finir de créer ton compte {site}.",
    orClick: "Ou confirme d'un clic :",
    button: "Confirmer mon adresse",
    notYou: "Tu n'as pas créé de compte ? Ignore cet e-mail : rien ne se passe sans le code.",
  },
  es: {
    subject: "{code} es tu código de {site}",
    preheader: "Escríbelo en la página donde te registraste.",
    title: "Confirma tu dirección de correo",
    lead: "Escribe este código en la página donde te registraste para terminar de crear tu cuenta de {site}.",
    orClick: "O confirma con un clic:",
    button: "Confirmar mi dirección",
    notYou: "¿No has creado una cuenta? Ignora este correo: no pasa nada sin el código.",
  },
  de: {
    subject: "{code} ist dein {site}-Code",
    preheader: "Gib ihn auf der Seite ein, auf der du dich registriert hast.",
    title: "Bestätige deine E-Mail-Adresse",
    lead: "Gib diesen Code auf der Seite ein, auf der du dich registriert hast, um dein {site}-Konto fertig einzurichten.",
    orClick: "Oder bestätige mit einem Klick:",
    button: "Adresse bestätigen",
    notYou: "Kein Konto erstellt? Ignoriere diese E-Mail: Ohne den Code passiert nichts.",
  },
  zh: {
    subject: "{code} 是你的 {site} 验证码",
    preheader: "请在注册页面输入。",
    title: "确认你的邮箱地址",
    lead: "在注册页面输入此验证码，即可完成 {site} 账户的创建。",
    orClick: "或者点击确认：",
    button: "确认我的邮箱",
    notYou: "没有创建账户？请忽略这封邮件：没有验证码，什么都不会发生。",
  },
  ja: {
    subject: "{site} の確認コードは {code} です",
    preheader: "登録したページで入力してください。",
    title: "メールアドレスの確認",
    lead: "登録したページでこのコードを入力すると、{site} のアカウント作成が完了します。",
    orClick: "またはクリックで確認：",
    button: "メールアドレスを確認する",
    notYou: "アカウントを作成していない場合は、このメールを無視してください。コードがなければ何も起こりません。",
  },
  ru: {
    subject: "{code} — твой код {site}",
    preheader: "Введи его на странице регистрации.",
    title: "Подтверди адрес почты",
    lead: "Введи этот код на странице, где ты регистрировался(ась), чтобы закончить создание аккаунта {site}.",
    orClick: "Или подтверди одним нажатием:",
    button: "Подтвердить адрес",
    notYou: "Не создавал(а) аккаунт? Просто проигнорируй это письмо: без кода ничего не произойдёт.",
  },
  ar: {
    subject: "{code} هو رمزك على {site}",
    preheader: "اكتبه في الصفحة التي سجّلت منها.",
    title: "أكّد عنوان بريدك الإلكتروني",
    lead: "اكتب هذا الرمز في الصفحة التي سجّلت منها لإكمال إنشاء حسابك على {site}.",
    orClick: "أو أكّد بنقرة واحدة:",
    button: "تأكيد عنواني",
    notYou: "لم تنشئ حسابًا؟ تجاهل هذه الرسالة: لا يحدث شيء من دون الرمز.",
  },
  bn: {
    subject: "{code} তোমার {site} কোড",
    preheader: "যে পাতায় সাইন আপ করেছ, সেখানে এটি লেখো।",
    title: "তোমার ই-মেইল ঠিকানা নিশ্চিত করো",
    lead: "তোমার {site} অ্যাকাউন্ট তৈরি শেষ করতে, যে পাতায় সাইন আপ করেছ সেখানে এই কোডটি লেখো।",
    orClick: "অথবা এক ক্লিকে নিশ্চিত করো:",
    button: "আমার ঠিকানা নিশ্চিত করো",
    notYou: "অ্যাকাউন্ট তৈরি করোনি? এই ই-মেইলটি উপেক্ষা করো: কোড ছাড়া কিছুই হবে না।",
  },
  hi: {
    subject: "{code} तुम्हारा {site} कोड है",
    preheader: "इसे उस पेज पर डालो जहाँ तुमने साइन अप किया था।",
    title: "अपना ई-मेल पता पक्का करो",
    lead: "अपना {site} अकाउंट बनाना पूरा करने के लिए, यह कोड उस पेज पर डालो जहाँ तुमने साइन अप किया था।",
    orClick: "या एक क्लिक में पक्का करो:",
    button: "मेरा पता पक्का करो",
    notYou: "तुमने अकाउंट नहीं बनाया? इस ई-मेल को अनदेखा करो: कोड के बिना कुछ नहीं होगा।",
  },
  pt: {
    subject: "{code} é o seu código do {site}",
    preheader: "Digite-o na página em que você se cadastrou.",
    title: "Confirme seu endereço de e-mail",
    lead: "Digite este código na página em que você se cadastrou para terminar de criar sua conta no {site}.",
    orClick: "Ou confirme com um clique:",
    button: "Confirmar meu endereço",
    notYou: "Não criou uma conta? Ignore este e-mail: nada acontece sem o código.",
  },
  ko: {
    subject: "{site} 인증 코드는 {code}예요",
    preheader: "가입한 페이지에 입력해 주세요.",
    title: "이메일 주소를 확인해 주세요",
    lead: "가입한 페이지에 이 코드를 입력하면 {site} 계정 만들기가 끝나요.",
    orClick: "또는 클릭 한 번으로 확인하세요:",
    button: "주소 확인하기",
    notYou: "계정을 만들지 않으셨나요? 이 이메일은 무시하셔도 돼요. 코드 없이는 아무 일도 일어나지 않아요.",
  },
}

/** The code that signs a member in (`signInWithEmailCode`): what changes from Confirm signup, whose template of Loops and subject it keeps. */
export const SIGN_IN_CODE_WORDS: MailWords<Exclude<SignupLine, "subject">> = {
  en: {
    preheader: "Type it on the page you came from.",
    title: "Your sign-in code",
    lead: "Type this code on the page you came from to sign in to {site}.",
    orClick: "Or sign in with a click:",
    button: "Sign in",
    notYou: "Did not ask to sign in? Ignore this e-mail: nothing happens without the code.",
  },
  fr: {
    preheader: "Tape-le sur la page d'où tu viens.",
    title: "Ton code de connexion",
    lead: "Tape ce code sur la page d'où tu viens pour te connecter à {site}.",
    orClick: "Ou connecte-toi d'un clic :",
    button: "Me connecter",
    notYou: "Tu n'as pas demandé à te connecter ? Ignore cet e-mail : rien ne se passe sans le code.",
  },
  es: {
    preheader: "Escríbelo en la página de la que vienes.",
    title: "Tu código de acceso",
    lead: "Escribe este código en la página de la que vienes para iniciar sesión en {site}.",
    orClick: "O inicia sesión con un clic:",
    button: "Iniciar sesión",
    notYou: "¿No has pedido iniciar sesión? Ignora este correo: no pasa nada sin el código.",
  },
  de: {
    preheader: "Gib ihn auf der Seite ein, von der du kommst.",
    title: "Dein Anmeldecode",
    lead: "Gib diesen Code auf der Seite ein, von der du kommst, um dich bei {site} anzumelden.",
    orClick: "Oder melde dich mit einem Klick an:",
    button: "Anmelden",
    notYou: "Du wolltest dich nicht anmelden? Ignoriere diese E-Mail: Ohne den Code passiert nichts.",
  },
  zh: {
    preheader: "请在刚才的页面输入。",
    title: "你的登录验证码",
    lead: "在刚才的页面输入此验证码，即可登录 {site}。",
    orClick: "或者点击登录：",
    button: "登录",
    notYou: "没有请求登录？请忽略这封邮件：没有验证码，什么都不会发生。",
  },
  ja: {
    preheader: "元のページで入力してください。",
    title: "ログインコード",
    lead: "元のページでこのコードを入力すると、{site} にログインできます。",
    orClick: "またはクリックでログイン：",
    button: "ログイン",
    notYou: "ログインを依頼していない場合は、このメールを無視してください。コードがなければ何も起こりません。",
  },
  ru: {
    preheader: "Введи его на странице, с которой ты пришёл(ла).",
    title: "Твой код для входа",
    lead: "Введи этот код на странице, с которой ты пришёл(ла), чтобы войти на {site}.",
    orClick: "Или войди одним нажатием:",
    button: "Войти",
    notYou: "Не запрашивал(а) вход? Просто проигнорируй это письмо: без кода ничего не произойдёт.",
  },
  ar: {
    preheader: "اكتبه في الصفحة التي أتيت منها.",
    title: "رمز تسجيل الدخول",
    lead: "اكتب هذا الرمز في الصفحة التي أتيت منها لتسجيل الدخول إلى {site}.",
    orClick: "أو سجّل الدخول بنقرة واحدة:",
    button: "تسجيل الدخول",
    notYou: "لم تطلب تسجيل الدخول؟ تجاهل هذه الرسالة: لا يحدث شيء من دون الرمز.",
  },
  bn: {
    preheader: "যে পাতা থেকে এসেছ, সেখানে এটি লেখো।",
    title: "তোমার সাইন ইন কোড",
    lead: "{site}-এ সাইন ইন করতে, যে পাতা থেকে এসেছ সেখানে এই কোডটি লেখো।",
    orClick: "অথবা এক ক্লিকে সাইন ইন করো:",
    button: "সাইন ইন করো",
    notYou: "সাইন ইন করতে চাওনি? এই ই-মেইলটি উপেক্ষা করো: কোড ছাড়া কিছুই হবে না।",
  },
  hi: {
    preheader: "इसे उस पेज पर डालो जहाँ से तुम आए हो।",
    title: "तुम्हारा साइन इन कोड",
    lead: "{site} में साइन इन करने के लिए, यह कोड उस पेज पर डालो जहाँ से तुम आए हो।",
    orClick: "या एक क्लिक में साइन इन करो:",
    button: "साइन इन करो",
    notYou: "तुमने साइन इन करने को नहीं कहा? इस ई-मेल को अनदेखा करो: कोड के बिना कुछ नहीं होगा।",
  },
  pt: {
    preheader: "Digite-o na página de onde você veio.",
    title: "Seu código de acesso",
    lead: "Digite este código na página de onde você veio para entrar no {site}.",
    orClick: "Ou entre com um clique:",
    button: "Entrar",
    notYou: "Não pediu para entrar? Ignore este e-mail: nada acontece sem o código.",
  },
  ko: {
    preheader: "보고 있던 페이지에 입력해 주세요.",
    title: "로그인 코드",
    lead: "보고 있던 페이지에 이 코드를 입력하면 {site}에 로그인돼요.",
    orClick: "또는 클릭 한 번으로 로그인하세요:",
    button: "로그인",
    notYou: "로그인을 요청하지 않으셨나요? 이 이메일은 무시하셔도 돼요. 코드 없이는 아무 일도 일어나지 않아요.",
  },
}

type ChangeLine = "subject" | "preheader" | "title" | "lead" | "button" | "notYou"

/** Change email address: the words in every language. `{email}`, `{newEmail}` and `{site}` are filled in. */
export const CHANGE_EMAIL_WORDS: MailWords<ChangeLine> = {
  en: {
    subject: "Confirm your new {site} address",
    preheader: "One click and your account uses it.",
    title: "Confirm your new address",
    lead: "You asked to change the e-mail address of your account from {email} to {newEmail}. Confirm it here, in the browser you asked from.",
    button: "Confirm my new address",
    notYou: "Not you? Ignore this e-mail and change your password: the address stays as it is.",
  },
  fr: {
    subject: "Confirme ta nouvelle adresse {site}",
    preheader: "Un clic et ton compte l'utilise.",
    title: "Confirme ta nouvelle adresse",
    lead: "Tu as demandé à changer l'adresse e-mail de ton compte de {email} pour {newEmail}. Confirme-la ici, dans le navigateur d'où tu l'as demandé.",
    button: "Confirmer ma nouvelle adresse",
    notYou: "Ce n'était pas toi ? Ignore cet e-mail et change ton mot de passe : l'adresse reste la même.",
  },
  es: {
    subject: "Confirma tu nueva dirección de {site}",
    preheader: "Un clic y tu cuenta la usará.",
    title: "Confirma tu nueva dirección",
    lead: "Pediste cambiar la dirección de correo de tu cuenta de {email} a {newEmail}. Confírmala aquí, en el navegador desde el que lo pediste.",
    button: "Confirmar mi nueva dirección",
    notYou: "¿No has sido tú? Ignora este correo y cambia tu contraseña: la dirección se queda como está.",
  },
  de: {
    subject: "Bestätige deine neue {site}-Adresse",
    preheader: "Ein Klick und dein Konto nutzt sie.",
    title: "Bestätige deine neue Adresse",
    lead: "Du möchtest die E-Mail-Adresse deines Kontos von {email} zu {newEmail} ändern. Bestätige sie hier, in dem Browser, in dem du es angefragt hast.",
    button: "Neue Adresse bestätigen",
    notYou: "Das warst nicht du? Ignoriere diese E-Mail und ändere dein Passwort: Die Adresse bleibt, wie sie ist.",
  },
  zh: {
    subject: "确认你的新 {site} 邮箱地址",
    preheader: "点击一下，账户就会使用新地址。",
    title: "确认你的新地址",
    lead: "你申请将账户的邮箱地址从 {email} 改为 {newEmail}。请在你提出申请的浏览器中点击这里确认。",
    button: "确认我的新地址",
    notYou: "不是你本人操作？请忽略这封邮件并修改密码：邮箱地址不会改变。",
  },
  ja: {
    subject: "{site} の新しいメールアドレスを確認してください",
    preheader: "クリックするとアカウントに反映されます。",
    title: "新しいメールアドレスの確認",
    lead: "アカウントのメールアドレスを {email} から {newEmail} に変更するよう依頼がありました。依頼したブラウザで、こちらから確認してください。",
    button: "新しいアドレスを確認する",
    notYou: "心当たりがない場合は、このメールを無視してパスワードを変更してください。アドレスは変わりません。",
  },
  ru: {
    subject: "Подтверди новый адрес на {site}",
    preheader: "Одно нажатие, и аккаунт будет использовать его.",
    title: "Подтверди новый адрес",
    lead: "Ты попросил(а) сменить адрес почты аккаунта с {email} на {newEmail}. Подтверди его здесь, в том браузере, из которого отправил(а) запрос.",
    button: "Подтвердить новый адрес",
    notYou: "Это был(а) не ты? Проигнорируй это письмо и смени пароль: адрес останется прежним.",
  },
  ar: {
    subject: "أكّد عنوانك الجديد على {site}",
    preheader: "نقرة واحدة ويستخدمه حسابك.",
    title: "أكّد عنوانك الجديد",
    lead: "طلبت تغيير عنوان البريد الإلكتروني لحسابك من {email} إلى {newEmail}. أكّده من هنا، في المتصفح الذي أرسلت منه الطلب.",
    button: "تأكيد عنواني الجديد",
    notYou: "لست أنت؟ تجاهل هذه الرسالة وغيّر كلمة المرور: يبقى العنوان كما هو.",
  },
  bn: {
    subject: "তোমার নতুন {site} ঠিকানা নিশ্চিত করো",
    preheader: "এক ক্লিকেই তোমার অ্যাকাউন্ট এটি ব্যবহার করবে।",
    title: "তোমার নতুন ঠিকানা নিশ্চিত করো",
    lead: "তুমি অ্যাকাউন্টের ই-মেইল ঠিকানা {email} থেকে বদলে {newEmail} করতে চেয়েছ। যে ব্রাউজার থেকে চেয়েছিলে, সেখানে এখানে নিশ্চিত করো।",
    button: "নতুন ঠিকানা নিশ্চিত করো",
    notYou: "তুমি করোনি? এই ই-মেইলটি উপেক্ষা করো আর পাসওয়ার্ড বদলে নাও: ঠিকানা যেমন আছে তেমনই থাকবে।",
  },
  hi: {
    subject: "अपना नया {site} पता पक्का करो",
    preheader: "एक क्लिक और तुम्हारा अकाउंट इसे इस्तेमाल करेगा।",
    title: "अपना नया पता पक्का करो",
    lead: "तुमने अपने अकाउंट का ई-मेल पता {email} से बदलकर {newEmail} करने को कहा है। इसे यहाँ पक्का करो, उसी ब्राउज़र में जहाँ से तुमने माँगा था।",
    button: "मेरा नया पता पक्का करो",
    notYou: "यह तुमने नहीं किया? इस ई-मेल को अनदेखा करो और पासवर्ड बदल दो: पता वैसा ही रहेगा।",
  },
  pt: {
    subject: "Confirme seu novo endereço no {site}",
    preheader: "Um clique e sua conta passa a usá-lo.",
    title: "Confirme seu novo endereço",
    lead: "Você pediu para mudar o endereço de e-mail da sua conta de {email} para {newEmail}. Confirme aqui, no navegador em que fez o pedido.",
    button: "Confirmar meu novo endereço",
    notYou: "Não foi você? Ignore este e-mail e troque sua senha: o endereço continua o mesmo.",
  },
  ko: {
    subject: "{site} 새 이메일 주소를 확인해 주세요",
    preheader: "클릭 한 번이면 계정에 적용돼요.",
    title: "새 주소를 확인해 주세요",
    lead: "계정 이메일 주소를 {email}에서 {newEmail}(으)로 바꾸도록 요청하셨어요. 요청하신 브라우저에서 여기를 눌러 확인해 주세요.",
    button: "새 주소 확인하기",
    notYou: "본인이 아니신가요? 이 이메일은 무시하고 비밀번호를 바꿔 주세요. 주소는 그대로 유지돼요.",
  },
}

/** The variables of the two templates in Loops: every line, and what Supabase fills (the code, the link). */
export const CONFIRM_SIGNUP_VARIABLES = ["subject", "preheader", "title", "lead", "code", "orClick", "button", "link", "notYou", "questions"] as const
export type ConfirmSignupVariables = Record<(typeof CONFIRM_SIGNUP_VARIABLES)[number], string>
export const CHANGE_EMAIL_VARIABLES = ["subject", "preheader", "title", "lead", "button", "link", "notYou", "questions"] as const
export type ChangeEmailVariables = Record<(typeof CHANGE_EMAIL_VARIABLES)[number], string>

/** Confirm signup: the six digits that the sign-up page asks for, and a link that carries the token hash to `/auth/confirm` (never `{{ .ConfirmationURL }}`, docs/accounts.md, "Setting it up", 6). Built of the variables alone. */
export const confirmSignupParts = (_site: AuthTemplateSite, vars: ConfirmSignupVariables): MailFrame => ({
  subject: vars.subject,
  preheader: vars.preheader,
  title: vars.title,
  questions: vars.questions,
  body: [mailParagraph(vars.lead), mailCode(vars.code), mailParagraph(vars.orClick, { after: true }), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.notYou, { small: true, last: true })],
})

/** Change email address: the link that confirms the new address, through Supabase's own verify and `/auth/callback` (docs/accounts.md, "Settings"). Built of the variables alone. */
export const changeEmailParts = (_site: AuthTemplateSite, vars: ChangeEmailVariables): MailFrame => ({
  subject: vars.subject,
  preheader: vars.preheader,
  title: vars.title,
  questions: vars.questions,
  body: [mailParagraph(vars.lead), mailButton(vars.button, vars.link), mailRule(), mailParagraph(vars.notYou, { small: true, last: true })],
})

/** What Supabase Auth's Send Email hook sends (Authentication › Hooks): the account and what the e-mail must carry. Only what we read. */
export type AuthHookPayload = {
  user: { email?: string | null; email_confirmed_at?: string | null; new_email?: string | null; user_metadata?: Record<string, unknown> | null }
  email_data: { token?: string; token_hash?: string; token_new?: string; token_hash_new?: string; redirect_to?: string; email_action_type?: string; site_url?: string }
}

/** The kinds of e-mail Supabase asks the site for: the sign-up's code, the code that signs a member in (`magiclink`, also sent to an address not confirmed yet, which reads the sign-up's words) and the change of address. Any other kind (reset, invite, reauthentication) is not used by the site. */
export type AuthMailKind = "signup" | "email_change"
export const authMailKindOf = (action: string | undefined): AuthMailKind | null =>
  action === "signup" || action === "magiclink" ? "signup" : action === "email_change" ? "email_change" : null

const trimSlash = (url: string) => url.replace(/\/+$/, "")

/**
 * The site a sign-up's link leads back to: the origin of the page the visitor came from (`redirect_to`, which Supabase has checked against the project's allowed redirect addresses: a preview deployment, local
 * development), else this site. Never the payload's `site_url`, which is the address of Supabase's Auth server and has no `/auth/confirm`.
 */
export const linkOrigin = (redirectTo: string | undefined, fallback: string): string => {
  try {
    const url = new URL(redirectTo ?? "")
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : fallback
  } catch {
    return fallback
  }
}

/** The link of the sign-up's e-mail: the token hash to the site's `/auth/confirm`, and the page the visitor came from as `next` (docs/accounts.md, "Setting it up", 6). */
export const signupLink = (siteUrl: string, tokenHash: string, redirectTo: string | undefined) =>
  `${trimSlash(siteUrl)}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=email${redirectTo ? `&next=${encodeURIComponent(redirectTo)}` : ""}`

/** The link of the change of address: Supabase's own verify, which then leads to the redirect (`/auth/callback`). */
export const emailChangeLink = (supabaseUrl: string, tokenHash: string, redirectTo: string | undefined) =>
  `${trimSlash(supabaseUrl)}/auth/v1/verify?token=${encodeURIComponent(tokenHash)}&type=email_change${redirectTo ? `&redirect_to=${encodeURIComponent(redirectTo)}` : ""}`

/** The values of Confirm signup in one language, or of the code that signs in somebody who is a member already. */
export const confirmSignupVariables = (site: Pick<MailSite, "siteName">, language: MailLanguage, code: string, link: string, member = false): ConfirmSignupVariables => ({
  ...fillAll({ ...CONFIRM_SIGNUP_WORDS[language], ...(member ? SIGN_IN_CODE_WORDS[language] : {}) }, { code, site: site.siteName }),
  code,
  link,
  questions: MAIL_COMMON[language].questions,
})

/** The values of Change email address in one language. */
export const changeEmailVariables = (site: Pick<MailSite, "siteName">, language: MailLanguage, email: string, newEmail: string, link: string): ChangeEmailVariables => ({
  ...fillAll(CHANGE_EMAIL_WORDS[language], { email, newEmail, site: site.siteName }),
  link,
  questions: MAIL_COMMON[language].questions,
})

const textOf = (site: Pick<MailSite, "contact">, lines: string[], questions: string) => [...lines.flatMap((line) => [line, ""]), `${questions} ${site.contact}`].join("\n")

/**
 * The e-mails that one call of the hook asks for, in the account's language (`pbgo_locale` of its metadata, which the sign-up writes from the page's language; English when it has none): the sign-up's one e-mail, or the change of address's
 * one or two (with secure change on, Supabase asks for both the current address and the new one, and its names are crossed: the current address takes `token_hash_new`, the new one `token_hash`). None for a kind the site does not use.
 */
export function composeAuthMails(site: MailSite & { supabaseUrl: string }, payload: AuthHookPayload): MailMessage[] {
  const { user, email_data: data } = payload
  const kind = authMailKindOf(data.email_action_type)
  const locale = user.user_metadata?.[LANGUAGE_KEY]
  const language = mailLanguageOf(typeof locale === "string" ? locale : null)
  const email = user.email ?? ""
  if (kind === "signup") {
    if (!email || !data.token_hash) return []
    const variables = confirmSignupVariables(site, language, data.token ?? "", signupLink(linkOrigin(data.redirect_to, site.origin), data.token_hash, data.redirect_to), data.email_action_type === "magiclink" && Boolean(user.email_confirmed_at))
    const parts = confirmSignupParts(site, variables)
    const text = textOf(site, [variables.lead, variables.code, `${variables.orClick} ${variables.link}`, variables.notYou], variables.questions)
    return [{ to: email, template: "confirm-signup", variables, subject: parts.subject, text, html: mailLayout(site, parts, language) }]
  }
  if (kind === "email_change") {
    const newEmail = user.new_email ?? ""
    const sends: { to: string; hash?: string }[] = data.token_hash_new
      ? [{ to: email, hash: data.token_hash_new }, { to: newEmail, hash: data.token_hash }]
      : [{ to: newEmail || email, hash: data.token_hash }]
    return sends
      .filter((send): send is { to: string; hash: string } => Boolean(send.to && send.hash))
      .map(({ to, hash }) => {
        const variables = changeEmailVariables(site, language, email, newEmail, emailChangeLink(site.supabaseUrl, hash, data.redirect_to))
        const parts = changeEmailParts(site, variables)
        const text = textOf(site, [variables.lead, `${variables.button}: ${variables.link}`, variables.notYou], variables.questions)
        return { to, template: "change-email" as const, variables, subject: parts.subject, text, html: mailLayout(site, parts, language) }
      })
  }
  return []
}
