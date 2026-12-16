import type { SatisfactionTexts } from "@pbgo/ui/platform/satisfaction-survey"
import type { SiteLocale } from "./locales"

// The words of the platform's satisfaction survey (`PlatformSurvey`), in each language of the hub. It is asked of a signed-in member, so in the language they picked (the device's cookie, `useCookieLocale`). The answers reach PostHog
// under the English questions of `PLATFORM_SURVEY` (`@pbgo/analytics`), with the language beside them (`locale`): the question means the same in every language. The site's name stays as it is.

export const SURVEY_TEXTS: Record<SiteLocale, SatisfactionTexts> = {
  en: {
    question: "How do you like Play Board Games Online so far?",
    faces: ["Not at all", "Not really", "It's okay", "I like it", "I love it"],
    comment: "What would make it better? (optional)",
    send: "Send",
    close: "Close",
    thanks: "Thanks for your answer!",
  },
  fr: {
    question: "Comment trouves-tu Play Board Games Online jusqu'ici ?",
    faces: ["Pas du tout", "Bof", "Ça va", "J'aime bien", "J'adore"],
    comment: "Qu'est-ce qui le rendrait meilleur ? (facultatif)",
    send: "Envoyer",
    close: "Fermer",
    thanks: "Merci pour ta réponse !",
  },
  es: {
    question: "¿Qué te parece Play Board Games Online hasta ahora?",
    faces: ["Nada", "No mucho", "Está bien", "Me gusta", "Me encanta"],
    comment: "¿Qué lo haría mejor? (opcional)",
    send: "Enviar",
    close: "Cerrar",
    thanks: "¡Gracias por tu respuesta!",
  },
  de: {
    question: "Wie gefällt dir Play Board Games Online bisher?",
    faces: ["Gar nicht", "Eher nicht", "Geht so", "Gefällt mir", "Ich liebe es"],
    comment: "Was würde es besser machen? (optional)",
    send: "Senden",
    close: "Schließen",
    thanks: "Danke für deine Antwort!",
  },
  zh: {
    question: "到目前为止，你觉得 Play Board Games Online 怎么样？",
    faces: ["完全不喜欢", "不太喜欢", "还行", "喜欢", "非常喜欢"],
    comment: "怎样能让它更好？（选填）",
    send: "发送",
    close: "关闭",
    thanks: "感谢你的回答！",
  },
  ja: {
    question: "Play Board Games Online はここまでいかがですか？",
    faces: ["まったく好きではない", "あまり好きではない", "ふつう", "好き", "大好き"],
    comment: "もっと良くするには？（任意）",
    send: "送信",
    close: "閉じる",
    thanks: "ご回答ありがとうございます！",
  },
  ru: {
    question: "Как тебе Play Board Games Online на данный момент?",
    faces: ["Совсем не нравится", "Не очень", "Нормально", "Нравится", "Очень нравится"],
    comment: "Что можно сделать лучше? (необязательно)",
    send: "Отправить",
    close: "Закрыть",
    thanks: "Спасибо за ответ!",
  },
  ar: {
    question: "ما رأيك في Play Board Games Online حتى الآن؟",
    faces: ["لم يعجبني إطلاقًا", "لم يعجبني كثيرًا", "لا بأس", "أعجبني", "أحببته كثيرًا"],
    comment: "ما الذي قد يجعله أفضل؟ (اختياري)",
    send: "إرسال",
    close: "إغلاق",
    thanks: "شكرًا على إجابتك!",
  },
  bn: {
    question: "এখন পর্যন্ত Play Board Games Online তোমার কেমন লাগছে?",
    faces: ["একদমই না", "তেমন না", "মোটামুটি", "ভালো লাগছে", "খুব ভালো লাগছে"],
    comment: "কী করলে এটা আরও ভালো হবে? (ঐচ্ছিক)",
    send: "পাঠাও",
    close: "বন্ধ করো",
    thanks: "তোমার উত্তরের জন্য ধন্যবাদ!",
  },
  hi: {
    question: "अब तक तुम्हें Play Board Games Online कैसा लग रहा है?",
    faces: ["बिल्कुल नहीं", "ज़्यादा नहीं", "ठीक है", "अच्छा लगा", "बहुत पसंद है"],
    comment: "इसे और बेहतर क्या बनाएगा? (वैकल्पिक)",
    send: "भेजो",
    close: "बंद करो",
    thanks: "तुम्हारे जवाब के लिए धन्यवाद!",
  },
  pt: {
    question: "O que você está achando do Play Board Games Online até agora?",
    faces: ["Nada", "Não muito", "Mais ou menos", "Gosto", "Adoro"],
    comment: "O que o deixaria melhor? (opcional)",
    send: "Enviar",
    close: "Fechar",
    thanks: "Obrigado pela sua resposta!",
  },
  ko: {
    question: "지금까지 Play Board Games Online은 어떠세요?",
    faces: ["전혀 마음에 들지 않아요", "별로예요", "보통이에요", "마음에 들어요", "정말 좋아요"],
    comment: "어떻게 하면 더 좋아질까요? (선택)",
    send: "보내기",
    close: "닫기",
    thanks: "답변해 주셔서 감사합니다!",
  },
}
