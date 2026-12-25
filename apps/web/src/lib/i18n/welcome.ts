import type { SiteLocale } from "./locales"

// The words of the first page of a new account (`/me/welcome`, `WelcomeForm`) in each language of the hub. Its fields have the words of the Edit profile window (`EDIT_PROFILE_TEXTS`), and its button those of a game's page.

export type WelcomeTexts = { title: string; description: string }

export const WELCOME_TEXTS: Record<SiteLocale, WelcomeTexts> = {
  en: { title: "Welcome!", description: "Pick a username. The rest is optional." },
  fr: { title: "Bienvenue !", description: "Choisis ton nom d'utilisateur. Le reste est facultatif." },
  es: { title: "¡Hola!", description: "Elige tu nombre de usuario. Lo demás es opcional." },
  de: { title: "Willkommen!", description: "Wähle deinen Benutzernamen. Der Rest ist freiwillig." },
  zh: { title: "欢迎！", description: "选一个用户名，其他内容可以不填。" },
  ja: { title: "ようこそ！", description: "ユーザー名を決めよう。ほかの項目は任意です。" },
  ru: { title: "Добро пожаловать!", description: "Выбери имя пользователя. Остальное — по желанию." },
  ar: { title: "مرحبًا!", description: "اختر اسم المستخدم. الباقي اختياري." },
  bn: { title: "স্বাগতম!", description: "একটি ইউজারনেম বেছে নাও। বাকিটা ঐচ্ছিক।" },
  hi: { title: "स्वागत है!", description: "अपना यूज़रनेम चुनो। बाकी वैकल्पिक है।" },
  pt: { title: "Boas-vindas!", description: "Escolha seu nome de usuário. O resto é opcional." },
  ko: { title: "환영해요!", description: "사용자 이름을 정해 주세요. 나머지는 선택이에요." },
}
