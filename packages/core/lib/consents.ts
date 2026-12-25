import { baseLanguageOf, isPlatformLanguage, type PlatformLanguage } from "@pbgo/accounts/language"

// The words a visitor agrees to before the site e-mails them, in each language of the hub. Pure: the box, the switch or the button shows them in the page's language, and the server keeps the same words with the consent, read here from
// the language the request names, never from a text the browser sends. A language with none reads English. A change of the words changes what is agreed to: `docs/legal.md`.

/** A language of the hub's pages: the platform's, English once. */
export type ConsentLanguage = Exclude<PlatformLanguage, "en-GB">

type ConsentTexts = Readonly<Record<ConsentLanguage, string>>

/** The newsletter, next to the box of the sign-up and the switch of the settings: what they get, how often at most, and that it stops in one click. */
export const NEWSLETTER_CONSENTS: ConsentTexts = {
  en: "Send me the news of Play Board Games Online: new games and features, at most twice a month. Unsubscribe in one click.",
  fr: "Je veux recevoir les actualités de Play Board Games Online : nouveaux jeux et nouveautés, deux fois par mois au plus. Désinscription en un clic.",
  es: "Quiero recibir las novedades de Play Board Games Online: nuevos juegos y funciones, dos veces al mes como máximo. Baja en un clic.",
  de: "Ich möchte die Neuigkeiten von Play Board Games Online erhalten: neue Spiele und Funktionen, höchstens zweimal im Monat. Abmeldung mit einem Klick.",
  zh: "向我发送 Play Board Games Online 的最新消息：新游戏和新功能，每月最多两次。一键即可退订。",
  ja: "Play Board Games Online のニュース（新しいゲームや機能）を受け取ります。月に2回まで。ワンクリックで配信停止できます。",
  ru: "Присылай мне новости Play Board Games Online: новые игры и функции, не чаще двух раз в месяц. Отписка в один клик.",
  ar: "أرسلوا إليّ أخبار Play Board Games Online: ألعاب وميزات جديدة، مرتين في الشهر على الأكثر. إلغاء الاشتراك بنقرة واحدة.",
  bn: "আমাকে Play Board Games Online-এর খবর পাঠাও: নতুন গেম ও ফিচার, মাসে সর্বোচ্চ দুইবার। এক ক্লিকেই আনসাবস্ক্রাইব।",
  hi: "मुझे Play Board Games Online की ख़बरें भेजो: नए गेम और फ़ीचर, महीने में ज़्यादा से ज़्यादा दो बार। एक क्लिक में सदस्यता ख़त्म।",
  pt: "Quero receber as novidades do Play Board Games Online: novos jogos e recursos, no máximo duas vezes por mês. Cancele com um clique.",
  ko: "Play Board Games Online 소식을 받을게요: 새 게임과 기능, 한 달에 최대 두 번. 클릭 한 번으로 수신 거부할 수 있어요.",
}

/** The e-mail of a game to come, under the button a member presses: one e-mail, for this game, and nothing else. */
export const GAME_ALERT_CONSENTS: ConsentTexts = {
  en: "We'll send you one e-mail when this game is live. Nothing else.",
  fr: "On t'envoie un seul e-mail quand ce jeu sort. Rien d'autre.",
  es: "Te enviaremos un solo correo cuando salga este juego. Nada más.",
  de: "Wir schicken dir eine einzige E-Mail, wenn dieses Spiel da ist. Sonst nichts.",
  zh: "这款游戏上线时，我们只会给你发送一封邮件，仅此而已。",
  ja: "このゲームが公開されたら、メールを1通だけお送りします。それ以外は送りません。",
  ru: "Мы пришлём одно письмо, когда эта игра выйдет. И больше ничего.",
  ar: "سنرسل إليك رسالة واحدة عند صدور هذه اللعبة. لا شيء غير ذلك.",
  bn: "এই গেমটি চালু হলে আমরা তোমাকে একটি মাত্র ই-মেইল পাঠাব। আর কিছু নয়।",
  hi: "यह गेम आने पर हम तुम्हें सिर्फ़ एक ई-मेल भेजेंगे। और कुछ नहीं।",
  pt: "Vamos enviar um único e-mail quando este jogo for lançado. Nada mais.",
  ko: "이 게임이 출시되면 이메일을 딱 한 통 보내드려요. 그 외에는 없어요.",
}

/** The same for a guest, under the field of their address: Loops, which keeps the request, first e-mails them a link to confirm it (double opt-in), and nothing more until they press it. */
export const GUEST_GAME_ALERT_CONSENTS: ConsentTexts = {
  en: "We'll e-mail you a link to confirm your address, then one e-mail when this game is live. Nothing else.",
  fr: "On t'envoie un lien pour confirmer ton adresse, puis un seul e-mail quand ce jeu sort. Rien d'autre.",
  es: "Te enviaremos un enlace para confirmar tu dirección y, después, un solo correo cuando salga este juego. Nada más.",
  de: "Wir schicken dir einen Link, um deine Adresse zu bestätigen, dann eine einzige E-Mail, wenn dieses Spiel da ist. Sonst nichts.",
  zh: "我们会先发送一个链接来确认你的邮箱，然后在游戏上线时再发送一封邮件，仅此而已。",
  ja: "まずメールアドレス確認用のリンクをお送りし、このゲームが公開されたらメールを1通だけお送りします。それ以外は送りません。",
  ru: "Мы пришлём ссылку для подтверждения адреса, а затем одно письмо, когда эта игра выйдет. И больше ничего.",
  ar: "سنرسل إليك رابطًا لتأكيد عنوانك، ثم رسالة واحدة عند صدور هذه اللعبة. لا شيء غير ذلك.",
  bn: "তোমার ঠিকানা নিশ্চিত করতে আমরা একটি লিংক পাঠাব, তারপর এই গেমটি চালু হলে একটি মাত্র ই-মেইল। আর কিছু নয়।",
  hi: "हम तुम्हारा पता पक्का करने के लिए एक लिंक भेजेंगे, फिर यह गेम आने पर सिर्फ़ एक ई-मेल। और कुछ नहीं।",
  pt: "Vamos enviar um link para confirmar seu endereço e, depois, um único e-mail quando este jogo for lançado. Nada mais.",
  ko: "주소를 확인하는 링크를 먼저 보내고, 이 게임이 출시되면 이메일을 딱 한 통 보내드려요. 그 외에는 없어요.",
}

/** The words of a consent in a language, whatever names it (a page's language, or what a request says): the language's own, else English. */
export function consentIn(texts: ConsentTexts, language: unknown): string {
  if (!isPlatformLanguage(language)) return texts.en
  return texts[baseLanguageOf(language) as ConsentLanguage] ?? texts.en
}
