import type { SiteLocale } from "./locales"

// The words of the window that asks a signed-in member to accept the new terms (`TermsUpdate`), in each language of the hub. What changes is written once for the window and the e-mail (`TERMS_CHANGES` of core), the names of the two pages
// are the footer's (`CHROME_TEXTS`) and the words of the newsletter's box are the consent's (`NEWSLETTER_CONSENTS`).

export type TermsUpdateTexts = {
  title: string
  /** While the answer can wait: the day they apply. */
  from: (date: string) => string
  /** Once it cannot. */
  required: string
  /** In front of the newsletter's box, which is no part of the terms. */
  optional: string
  accept: string
  later: string
  signOut: string
  /** The other way out, once the answer cannot wait: to the settings, where an account is deleted. */
  deleteAccount: string
  /** The terms are accepted and the newsletter was not kept. */
  newsletterFailed: string
}

export const TERMS_UPDATE_TEXTS: Record<SiteLocale, TermsUpdateTexts> = {
  en: {
    title: "Our terms are changing",
    from: (date) => `The new terms apply from ${date}.`,
    required: "Accept the new terms to keep using your account.",
    optional: "Optional",
    accept: "Accept",
    later: "Later",
    signOut: "Sign out",
    deleteAccount: "Delete my account",
    newsletterFailed: "The terms are accepted, but we couldn't sign you up for the newsletter. Try again in your notification settings.",
  },
  fr: {
    title: "Nos conditions changent",
    from: (date) => `Les nouvelles conditions s'appliquent à partir du ${date}.`,
    required: "Accepte les nouvelles conditions pour continuer à utiliser ton compte.",
    optional: "Facultatif",
    accept: "Accepter",
    later: "Plus tard",
    signOut: "Se déconnecter",
    deleteAccount: "Supprimer mon compte",
    newsletterFailed: "Les conditions sont acceptées, mais ton inscription à la newsletter n'a pas marché. Réessaie dans tes paramètres de notification.",
  },
  es: {
    title: "Nuestras condiciones cambian",
    from: (date) => `Las nuevas condiciones se aplican a partir del ${date}.`,
    required: "Acepta las nuevas condiciones para seguir usando tu cuenta.",
    optional: "Opcional",
    accept: "Aceptar",
    later: "Más tarde",
    signOut: "Cerrar sesión",
    deleteAccount: "Eliminar mi cuenta",
    newsletterFailed: "Las condiciones están aceptadas, pero no pudimos suscribirte al boletín. Inténtalo de nuevo en tus ajustes de notificaciones.",
  },
  de: {
    title: "Unsere Bedingungen ändern sich",
    from: (date) => `Die neuen Bedingungen gelten ab dem ${date}.`,
    required: "Akzeptiere die neuen Bedingungen, um dein Konto weiter zu nutzen.",
    optional: "Freiwillig",
    accept: "Akzeptieren",
    later: "Später",
    signOut: "Abmelden",
    deleteAccount: "Mein Konto löschen",
    newsletterFailed: "Die Bedingungen sind akzeptiert, aber die Anmeldung zum Newsletter hat nicht geklappt. Versuch es in deinen Benachrichtigungseinstellungen noch einmal.",
  },
  zh: {
    title: "我们的条款有变更",
    from: (date) => `新条款自${date}起生效。`,
    required: "请接受新条款，以继续使用你的账户。",
    optional: "选填",
    accept: "接受",
    later: "稍后",
    signOut: "退出登录",
    deleteAccount: "删除我的账户",
    newsletterFailed: "条款已接受，但新闻邮件订阅未成功。请在通知设置中重试。",
  },
  ja: {
    title: "利用規約が変わります",
    from: (date) => `新しい規約は${date}から適用されます。`,
    required: "アカウントを引き続き利用するには、新しい規約に同意してください。",
    optional: "任意",
    accept: "同意する",
    later: "あとで",
    signOut: "ログアウト",
    deleteAccount: "アカウントを削除",
    newsletterFailed: "規約への同意は完了しましたが、ニュースレターを登録できませんでした。通知設定からもう一度お試しください。",
  },
  ru: {
    title: "Наши условия меняются",
    from: (date) => `Новые условия вступают в силу ${date}.`,
    required: "Прими новые условия, чтобы и дальше пользоваться аккаунтом.",
    optional: "Необязательно",
    accept: "Принять",
    later: "Позже",
    signOut: "Выйти",
    deleteAccount: "Удалить аккаунт",
    newsletterFailed: "Условия приняты, но подписаться на рассылку не удалось. Попробуй ещё раз в настройках уведомлений.",
  },
  ar: {
    title: "شروطنا تتغيّر",
    from: (date) => `تسري الشروط الجديدة ابتداءً من ${date}.`,
    required: "اقبل الشروط الجديدة لمواصلة استخدام حسابك.",
    optional: "اختياري",
    accept: "قبول",
    later: "لاحقًا",
    signOut: "تسجيل الخروج",
    deleteAccount: "حذف حسابي",
    newsletterFailed: "تم قبول الشروط، لكن تعذّر اشتراكك في النشرة الإخبارية. حاول مجددًا من إعدادات الإشعارات.",
  },
  bn: {
    title: "আমাদের শর্তাবলি বদলাচ্ছে",
    from: (date) => `নতুন শর্তাবলি ${date} থেকে কার্যকর হবে।`,
    required: "তোমার অ্যাকাউন্ট ব্যবহার চালিয়ে যেতে নতুন শর্তাবলি মেনে নাও।",
    optional: "ঐচ্ছিক",
    accept: "মেনে নিচ্ছি",
    later: "পরে",
    signOut: "সাইন আউট",
    deleteAccount: "আমার অ্যাকাউন্ট মুছে ফেলো",
    newsletterFailed: "শর্তাবলি মেনে নেওয়া হয়েছে, কিন্তু নিউজলেটারে সাবস্ক্রাইব করা যায়নি। নোটিফিকেশন সেটিংসে আবার চেষ্টা করো।",
  },
  hi: {
    title: "हमारी शर्तें बदल रही हैं",
    from: (date) => `नई शर्तें ${date} से लागू होंगी।`,
    required: "अपना खाता इस्तेमाल करते रहने के लिए नई शर्तें स्वीकार करो।",
    optional: "वैकल्पिक",
    accept: "स्वीकार करो",
    later: "बाद में",
    signOut: "साइन आउट",
    deleteAccount: "मेरा खाता मिटाओ",
    newsletterFailed: "शर्तें स्वीकार हो गई हैं, लेकिन न्यूज़लेटर की सदस्यता नहीं हो पाई। सूचना सेटिंग्स में फिर से कोशिश करो।",
  },
  pt: {
    title: "Nossos termos vão mudar",
    from: (date) => `Os novos termos valem a partir de ${date}.`,
    required: "Aceite os novos termos para continuar usando sua conta.",
    optional: "Opcional",
    accept: "Aceitar",
    later: "Mais tarde",
    signOut: "Sair",
    deleteAccount: "Excluir minha conta",
    newsletterFailed: "Os termos foram aceitos, mas não conseguimos inscrever você na newsletter. Tente de novo nas configurações de notificação.",
  },
  ko: {
    title: "이용약관이 바뀌어요",
    from: (date) => `새 약관은 ${date}부터 적용돼요.`,
    required: "계정을 계속 사용하려면 새 약관에 동의해 주세요.",
    optional: "선택",
    accept: "동의",
    later: "나중에",
    signOut: "로그아웃",
    deleteAccount: "내 계정 삭제",
    newsletterFailed: "약관 동의는 완료됐지만 뉴스레터를 신청하지 못했어요. 알림 설정에서 다시 시도해 주세요.",
  },
}
