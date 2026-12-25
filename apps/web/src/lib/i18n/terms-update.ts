import type { SiteLocale } from "./locales"

// The words of the window that asks a signed-in member to accept the new terms (`TermsUpdate`), in each language of the hub. What changes is written once for the window and the e-mail (`TERMS_CHANGES` of core) and the names of the two pages
// are the footer's (`CHROME_TEXTS`).

export type TermsUpdateTexts = {
  title: string
  /** While the answer can wait: the day they apply. */
  from: (date: string) => string
  /** Once it cannot. */
  required: string
  /** Unfolds what changes. */
  changes: string
  accept: string
  later: string
  signOut: string
  /** The other way out, once the answer cannot wait: to the settings, where an account is deleted. */
  deleteAccount: string
}

export const TERMS_UPDATE_TEXTS: Record<SiteLocale, TermsUpdateTexts> = {
  en: {
    title: "An update to the Terms of Use",
    from: (date) => `The new terms apply from ${date}.`,
    required: "Accept the new terms to keep using your account.",
    changes: "What changes",
    accept: "Accept",
    later: "Later",
    signOut: "Sign out",
    deleteAccount: "Delete my account",
  },
  fr: {
    title: "Mise à jour des conditions d'utilisation",
    from: (date) => `Les nouvelles conditions s'appliquent à partir du ${date}.`,
    required: "Accepte les nouvelles conditions pour continuer à utiliser ton compte.",
    changes: "Ce qui change",
    accept: "Accepter",
    later: "Plus tard",
    signOut: "Se déconnecter",
    deleteAccount: "Supprimer mon compte",
  },
  es: {
    title: "Actualización de las condiciones de uso",
    from: (date) => `Las nuevas condiciones se aplican a partir del ${date}.`,
    required: "Acepta las nuevas condiciones para seguir usando tu cuenta.",
    changes: "Lo que cambia",
    accept: "Aceptar",
    later: "Más tarde",
    signOut: "Cerrar sesión",
    deleteAccount: "Eliminar mi cuenta",
  },
  de: {
    title: "Aktualisierung der Nutzungsbedingungen",
    from: (date) => `Die neuen Bedingungen gelten ab dem ${date}.`,
    required: "Akzeptiere die neuen Bedingungen, um dein Konto weiter zu nutzen.",
    changes: "Was sich ändert",
    accept: "Akzeptieren",
    later: "Später",
    signOut: "Abmelden",
    deleteAccount: "Mein Konto löschen",
  },
  zh: {
    title: "使用条款更新",
    from: (date) => `新条款自${date}起生效。`,
    required: "请接受新条款，以继续使用你的账户。",
    changes: "变更内容",
    accept: "接受",
    later: "稍后",
    signOut: "退出登录",
    deleteAccount: "删除我的账户",
  },
  ja: {
    title: "利用規約の改定について",
    from: (date) => `新しい規約は${date}から適用されます。`,
    required: "アカウントを引き続き利用するには、新しい規約に同意してください。",
    changes: "変更点",
    accept: "同意する",
    later: "あとで",
    signOut: "ログアウト",
    deleteAccount: "アカウントを削除",
  },
  ru: {
    title: "Обновление условий использования",
    from: (date) => `Новые условия вступают в силу ${date}.`,
    required: "Прими новые условия, чтобы и дальше пользоваться аккаунтом.",
    changes: "Что меняется",
    accept: "Принять",
    later: "Позже",
    signOut: "Выйти",
    deleteAccount: "Удалить аккаунт",
  },
  ar: {
    title: "تحديث شروط الاستخدام",
    from: (date) => `تسري الشروط الجديدة ابتداءً من ${date}.`,
    required: "اقبل الشروط الجديدة لمواصلة استخدام حسابك.",
    changes: "ما الذي يتغيّر",
    accept: "قبول",
    later: "لاحقًا",
    signOut: "تسجيل الخروج",
    deleteAccount: "حذف حسابي",
  },
  bn: {
    title: "ব্যবহারের শর্তাবলির হালনাগাদ",
    from: (date) => `নতুন শর্তাবলি ${date} থেকে কার্যকর হবে।`,
    required: "তোমার অ্যাকাউন্ট ব্যবহার চালিয়ে যেতে নতুন শর্তাবলি মেনে নাও।",
    changes: "কী বদলাচ্ছে",
    accept: "মেনে নিচ্ছি",
    later: "পরে",
    signOut: "সাইন আউট",
    deleteAccount: "আমার অ্যাকাউন্ট মুছে ফেলো",
  },
  hi: {
    title: "उपयोग की शर्तों में अपडेट",
    from: (date) => `नई शर्तें ${date} से लागू होंगी।`,
    required: "अपना खाता इस्तेमाल करते रहने के लिए नई शर्तें स्वीकार करो।",
    changes: "क्या बदल रहा है",
    accept: "स्वीकार करो",
    later: "बाद में",
    signOut: "साइन आउट",
    deleteAccount: "मेरा खाता मिटाओ",
  },
  pt: {
    title: "Atualização dos termos de uso",
    from: (date) => `Os novos termos valem a partir de ${date}.`,
    required: "Aceite os novos termos para continuar usando sua conta.",
    changes: "O que muda",
    accept: "Aceitar",
    later: "Mais tarde",
    signOut: "Sair",
    deleteAccount: "Excluir minha conta",
  },
  ko: {
    title: "이용약관 업데이트",
    from: (date) => `새 약관은 ${date}부터 적용돼요.`,
    required: "계정을 계속 사용하려면 새 약관에 동의해 주세요.",
    changes: "바뀌는 점",
    accept: "동의",
    later: "나중에",
    signOut: "로그아웃",
    deleteAccount: "내 계정 삭제",
  },
}
