import { languageFromCookies, type PlatformLanguage } from "@pbgo/accounts"
import { plainVariable } from "./mail-layout"

// The language of the site's e-mails. Every e-mail is written in the recipient's language, one of the thirteen of the platform (English (UK) reads English): its template in Loops holds no words of its own, each line is a variable
// that core fills in that language (`mail-templates.ts`), so that one template serves every language. What is shared by every e-mail is here: the greeting, the foot, the filling of the words and the way a day is written.

/** The languages an e-mail is written in: the platform's, English (UK) reading English. */
export type MailLanguage = Exclude<PlatformLanguage, "en-GB">

export const MAIL_LANGUAGES = ["en", "fr", "es", "de", "zh", "ja", "ru", "ar", "bn", "hi", "pt", "ko"] as const satisfies readonly MailLanguage[]

/** The language an e-mail is written in for a language of the platform (English (UK) reads English), English for anything else. */
export const mailLanguageOf = (language: string | null | undefined): MailLanguage => (MAIL_LANGUAGES as readonly string[]).includes(language ?? "") ? (language as MailLanguage) : "en"

/** The words of one e-mail in every language. */
export type MailWords<K extends string> = Record<MailLanguage, Record<K, string>>

/** The greeting (`hi` with the username, `plain` with none) and the foot before the contact address, in every language. The French, like the site, says "tu". */
export const MAIL_COMMON: MailWords<"hi" | "plain" | "questions"> = {
  en: { hi: "Hi @{name},", plain: "Hi,", questions: "Questions? Write to" },
  fr: { hi: "Salut @{name},", plain: "Salut,", questions: "Une question ? Écris à" },
  es: { hi: "Hola, @{name}:", plain: "Hola:", questions: "¿Alguna pregunta? Escribe a" },
  de: { hi: "Hallo @{name},", plain: "Hallo,", questions: "Fragen? Schreib an" },
  zh: { hi: "@{name}，你好：", plain: "你好：", questions: "有问题？请写信至" },
  ja: { hi: "@{name} さん、こんにちは。", plain: "こんにちは。", questions: "ご質問はこちらまで：" },
  ru: { hi: "Привет, @{name}!", plain: "Привет!", questions: "Есть вопросы? Пиши на" },
  ar: { hi: "مرحبًا @{name}،", plain: "مرحبًا،", questions: "لديك سؤال؟ راسلنا على" },
  bn: { hi: "হাই @{name},", plain: "হাই,", questions: "কোনো প্রশ্ন? লেখো" },
  hi: { hi: "नमस्ते @{name},", plain: "नमस्ते,", questions: "कोई सवाल? लिखो" },
  pt: { hi: "Oi, @{name}!", plain: "Oi!", questions: "Dúvidas? Escreva para" },
  ko: { hi: "@{name}님, 안녕하세요.", plain: "안녕하세요.", questions: "문의는 다음 주소로 보내 주세요:" },
}

/** The words with their values in place: `{name}` is the value of `name`; a key with no value stays as it is. */
export const fillWords = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all)

/** Every line of an e-mail's words with the values in place. */
export const fillAll = <K extends string>(words: Record<K, string>, values: Record<string, string>): Record<K, string> =>
  Object.fromEntries(Object.entries<string>(words).map(([key, text]) => [key, fillWords(text, values)])) as Record<K, string>

/** The username as a greeting reads it: 20 characters at most, a leading @ not doubled, no markup (it comes from a provider or from the member). */
const username = (name: string) => plainVariable(Array.from(name.trim().replace(/^@+/, "")).slice(0, 20).join(""))

/** How the member is greeted in their language: with their username (`Hi @Alex,`), else plainly. */
export function mailGreeting(language: MailLanguage, name: string): string {
  const user = username(name)
  return user ? fillWords(MAIL_COMMON[language].hi, { name: user }) : MAIL_COMMON[language].plain
}

/** A day as the language writes it (`16 November 2026`, `16 novembre 2026`, `2026年11月16日`), in UTC like every day the platform keeps. */
export const mailDate = (iso: string, language: MailLanguage): string =>
  new Date(iso).toLocaleDateString(language === "en" ? "en-GB" : language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/** The language of an e-mail to the member who is on the site: the one their account keeps, else their device's (the cookie of the request), else English. */
export const requestMailLanguage = (account: { language: PlatformLanguage | null } | null, request: Request): MailLanguage =>
  mailLanguageOf(account?.language ?? languageFromCookies(request.headers.get("cookie") ?? ""))
