import type { SiteLocale } from "./locales"

// The words of the login (`/login`, `/fr/login`…), in each language of the hub: the one card for a member and a newcomer, the step of the code that the address receives, the second step (an authenticator app's code) and the row of the
// providers. There is one way in and it has one name, "Login", "Connexion" (the owner, 2026-12-26): no word here tells a sign-in from a sign-up. The frame of the page (the legal links and the fine print of its foot) is the footer's, `CHROME_TEXTS`. What the server answers
// when a login is refused (a wrong password, an address that is not valid) comes from `@pbgo/accounts`, in English for now, and so does the sentence of the newsletter's box, which is kept
// with the consent as it was agreed to (`NEWSLETTER_CONSENTS`).

export type AuthTexts = {
  /** "By continuing I accept the Terms of Use and the Privacy Policy": before the first link and between the two (the links are the footer's names of the pages); `login.age` ends the sentence. */
  accept: readonly [before: string, between: string]
  login: {
    /** What the way in is called, everywhere: the `<title>` of the page and every button that leads to it. */
    name: string
    /** What an account opens, wider than the account itself (the owner, 2026-12-25). */
    title: string
    email: string
    username: string
    password: string
    /** How the sentence of the Terms (`accept`) ends: the visitor confirms their age, since the same step makes an account. */
    age: string
    unavailable: string
    closed: string
    failed: string
    /** A link of the e-mail that did not work. */
    linkFailed: string
  }
  code: {
    title: string
    /** "We sent a 6-digit code to", the address, then the rest of the sentence. */
    sent: (length: number) => readonly [before: string, after: string]
    label: string
    confirm: string
    resend: string
    resendIn: (seconds: number) => string
    resent: string
    other: string
    spam: string
  }
  /** The one way in for a member and a newcomer: an address, then the code it receives. `password` opens the password instead, for a member who set one. */
  byEmail: { submit: string; password: string }
  mfa: {
    title: string
    help: (length: number, site: string) => string
    label: string
    confirm: string
    lost: string
    signOut: string
    /** "Write to", the address, then what happens. */
    lostHelp: readonly [before: string, after: string]
    mailSubject: string
  }
  providers: { or: string; group: string }
}

export const AUTH_TEXTS: Record<SiteLocale, AuthTexts> = {
  en: {
    accept: ["By continuing I accept the ", " and the "],
    login: {
      name: "Login",
      title: "Your friends, your favorite games, one table",
      email: "E-mail",
      username: "Username or e-mail",
      password: "Password",
      age: ", and I confirm that I am 13 or older.",
      unavailable: "Login is not available on this site yet.",
      closed: "This account is closed. Use the link we e-mailed you to reopen it.",
      failed: "Login did not work. Try again.",
      linkFailed: "That link has expired or was already used. Enter your e-mail to get a new code.",
    },
    code: {
      title: "Check your e-mail",
      sent: (n) => [`We sent a ${n}-digit code to `, ". Enter it below, or follow the link in the e-mail."],
      label: "Confirmation code",
      confirm: "Confirm",
      resend: "Send a new code",
      resendIn: (s) => `Send a new code in ${s} s`,
      resent: "A new code is on its way.",
      other: "Use another e-mail address",
      spam: "Nothing yet? Look in your spam folder.",
    },
    byEmail: { submit: "Continue with my e-mail", password: "Use my password" },
    mfa: {
      title: "Enter your code",
      help: (n, site) => `Open your authenticator app and enter the ${n}-digit code it shows for ${site}.`,
      label: "Code from your authenticator app",
      confirm: "Confirm",
      lost: "I lost my device",
      signOut: "Sign out",
      lostHelp: ["Write to ", " from the e-mail address of your account. We check that it is you and turn the second step off, and you can log in again."],
      mailSubject: "I lost my authenticator app",
    },
    providers: { or: "or continue with", group: "Continue with" },
  },
  fr: {
    accept: ["En continuant, j'accepte les ", " et la "],
    login: {
      name: "Connexion",
      title: "Tes amis, tes jeux préférés, une seule table",
      email: "E-mail",
      username: "Nom d'utilisateur ou e-mail",
      password: "Mot de passe",
      age: ", et je certifie avoir 13 ans ou plus.",
      unavailable: "La connexion n'est pas encore disponible sur ce site.",
      closed: "Ce compte est fermé. Utilise le lien qu'on t'a envoyé par e-mail pour le rouvrir.",
      failed: "La connexion n'a pas marché. Réessaie.",
      linkFailed: "Ce lien a expiré ou a déjà servi. Saisis ton e-mail pour recevoir un nouveau code.",
    },
    code: {
      title: "Regarde tes e-mails",
      sent: (n) => [`On a envoyé un code à ${n} chiffres à `, ". Saisis-le ci‑dessous ou suis le lien de l'e-mail."],
      label: "Code de confirmation",
      confirm: "Confirmer",
      resend: "Envoyer un nouveau code",
      resendIn: (s) => `Nouveau code dans ${s} s`,
      resent: "Un nouveau code arrive.",
      other: "Utiliser une autre adresse",
      spam: "Toujours rien ? Regarde dans tes spams.",
    },
    byEmail: { submit: "Continuer avec mon e-mail", password: "Utiliser mon mot de passe" },
    mfa: {
      title: "Saisis ton code",
      help: (n, site) => `Ouvre ton application d'authentification et saisis le code à ${n} chiffres qu'elle affiche pour ${site}.`,
      label: "Code de ton application d'authentification",
      confirm: "Confirmer",
      lost: "J'ai perdu mon appareil",
      signOut: "Se déconnecter",
      lostHelp: ["Écris à ", " depuis l'adresse e-mail de ton compte. On vérifie que c'est bien toi, on désactive la deuxième étape et tu peux te reconnecter."],
      mailSubject: "J'ai perdu mon application d'authentification",
    },
    providers: { or: "ou continuer avec", group: "Continuer avec" },
  },
  es: {
    accept: ["Al continuar, acepto las ", " y la "],
    login: {
      name: "Iniciar sesión",
      title: "Tus amigos, tus juegos favoritos, una sola mesa",
      email: "Correo",
      username: "Usuario o correo",
      password: "Contraseña",
      age: " y confirmo que tengo 13 años o más.",
      unavailable: "El inicio de sesión aún no está disponible en este sitio.",
      closed: "Esta cuenta está cerrada. Usa el enlace que te enviamos por correo para reabrirla.",
      failed: "No se pudo iniciar sesión. Inténtalo de nuevo.",
      linkFailed: "Ese enlace ha caducado o ya se usó. Escribe tu correo para recibir un código nuevo.",
    },
    code: {
      title: "Revisa tu correo",
      sent: (n) => [`Enviamos un código de ${n} dígitos a `, ". Escríbelo abajo o sigue el enlace del correo."],
      label: "Código de confirmación",
      confirm: "Confirmar",
      resend: "Enviar un código nuevo",
      resendIn: (s) => `Nuevo código en ${s} s`,
      resent: "Un código nuevo va en camino.",
      other: "Usar otra dirección de correo",
      spam: "¿Nada todavía? Mira en la carpeta de spam.",
    },
    byEmail: { submit: "Continuar con mi correo", password: "Usar mi contraseña" },
    mfa: {
      title: "Introduce tu código",
      help: (n, site) => `Abre tu app de autenticación e introduce el código de ${n} dígitos que muestra para ${site}.`,
      label: "Código de tu app de autenticación",
      confirm: "Confirmar",
      lost: "Perdí mi dispositivo",
      signOut: "Cerrar sesión",
      lostHelp: ["Escribe a ", " desde la dirección de correo de tu cuenta. Comprobamos que eres tú, desactivamos el segundo paso y podrás volver a entrar."],
      mailSubject: "Perdí mi app de autenticación",
    },
    providers: { or: "o continúa con", group: "Continuar con" },
  },
  de: {
    accept: ["Mit dem Fortfahren akzeptiere ich die ", " und die "],
    login: {
      name: "Anmelden",
      title: "Deine Freunde, deine Lieblingsspiele, ein Tisch",
      email: "E-Mail",
      username: "Benutzername oder E-Mail",
      password: "Passwort",
      age: " und bestätige, dass ich mindestens 13 Jahre alt bin.",
      unavailable: "Die Anmeldung ist auf dieser Seite noch nicht verfügbar.",
      closed: "Dieses Konto ist geschlossen. Öffne es über den Link, den wir dir per E-Mail geschickt haben.",
      failed: "Die Anmeldung hat nicht geklappt. Versuch es noch einmal.",
      linkFailed: "Dieser Link ist abgelaufen oder wurde schon benutzt. Gib deine E-Mail ein, um einen neuen Code zu bekommen.",
    },
    code: {
      title: "Schau in deine E-Mails",
      sent: (n) => [`Wir haben einen ${n}-stelligen Code an `, " geschickt. Gib ihn unten ein oder folge dem Link in der E-Mail."],
      label: "Bestätigungscode",
      confirm: "Bestätigen",
      resend: "Neuen Code senden",
      resendIn: (s) => `Neuer Code in ${s} s`,
      resent: "Ein neuer Code ist unterwegs.",
      other: "Andere E-Mail-Adresse verwenden",
      spam: "Noch nichts da? Schau im Spam-Ordner nach.",
    },
    byEmail: { submit: "Mit meiner E-Mail fortfahren", password: "Mein Passwort verwenden" },
    mfa: {
      title: "Gib deinen Code ein",
      help: (n, site) => `Öffne deine Authenticator-App und gib den ${n}-stelligen Code ein, den sie für ${site} anzeigt.`,
      label: "Code aus deiner Authenticator-App",
      confirm: "Bestätigen",
      lost: "Ich habe mein Gerät verloren",
      signOut: "Abmelden",
      lostHelp: ["Schreib an ", " von der E-Mail-Adresse deines Kontos. Wir prüfen, dass du es bist, schalten den zweiten Schritt ab, und du kannst dich wieder anmelden."],
      mailSubject: "Ich habe meine Authenticator-App verloren",
    },
    providers: { or: "oder weiter mit", group: "Weiter mit" },
  },
  zh: {
    accept: ["继续即表示我接受", "和"],
    login: {
      name: "登录",
      title: "好友、爱玩的桌游，都在同一张桌上",
      email: "邮箱",
      username: "用户名或邮箱",
      password: "密码",
      age: "，并确认我已年满 13 岁。",
      unavailable: "本站暂不支持登录。",
      closed: "此账户已关闭。请使用我们发到你邮箱的链接重新开启。",
      failed: "登录失败，请重试。",
      linkFailed: "该链接已过期或已被使用。请输入你的邮箱以获取新的验证码。",
    },
    code: {
      title: "查看你的邮箱",
      sent: (n) => [`我们已将 ${n} 位验证码发送至 `, "。请在下方输入，或点击邮件中的链接。"],
      label: "验证码",
      confirm: "确认",
      resend: "重新发送验证码",
      resendIn: (s) => `${s} 秒后可重新发送`,
      resent: "新的验证码已发出。",
      other: "使用其他邮箱地址",
      spam: "还没收到？请查看垃圾邮件。",
    },
    byEmail: { submit: "使用我的邮箱继续", password: "使用我的密码" },
    mfa: {
      title: "输入验证码",
      help: (n, site) => `打开你的身份验证器应用，输入它为 ${site} 显示的 ${n} 位验证码。`,
      label: "身份验证器应用中的验证码",
      confirm: "确认",
      lost: "我的设备丢了",
      signOut: "退出登录",
      lostHelp: ["请用你账户的邮箱写信至 ", "。我们确认是你本人后会关闭第二步验证，你就可以重新登录了。"],
      mailSubject: "我的身份验证器应用丢了",
    },
    providers: { or: "或使用以下方式继续", group: "继续使用" },
  },
  ja: {
    accept: ["続行すると、", "と"],
    login: {
      name: "ログイン",
      title: "友だちも、好きなゲームも、ひとつのテーブルに",
      email: "メールアドレス",
      username: "ユーザー名またはメールアドレス",
      password: "パスワード",
      age: "に同意し、13 歳以上であることを確認したものとみなされます。",
      unavailable: "このサイトではまだログインできません。",
      closed: "このアカウントは閉鎖されています。メールでお送りしたリンクから再開できます。",
      failed: "ログインできませんでした。もう一度お試しください。",
      linkFailed: "このリンクは期限切れか、すでに使用されています。メールアドレスを入力して新しいコードを受け取ってください。",
    },
    code: {
      title: "メールを確認してください",
      sent: (n) => [`${n} 桁のコードを `, " に送りました。下に入力するか、メール内のリンクを開いてください。"],
      label: "確認コード",
      confirm: "確認",
      resend: "コードを再送信",
      resendIn: (s) => `${s} 秒後に再送信できます`,
      resent: "新しいコードを送りました。",
      other: "別のメールアドレスを使う",
      spam: "届いていませんか？迷惑メールフォルダを確認してください。",
    },
    byEmail: { submit: "メールアドレスで続ける", password: "パスワードを使う" },
    mfa: {
      title: "コードを入力",
      help: (n, site) => `認証アプリを開き、${site} 用に表示される ${n} 桁のコードを入力してください。`,
      label: "認証アプリのコード",
      confirm: "確認",
      lost: "デバイスをなくしました",
      signOut: "ログアウト",
      lostHelp: ["アカウントのメールアドレスから ", " までご連絡ください。ご本人と確認できたら第二段階を無効にしますので、再びログインできます。"],
      mailSubject: "認証アプリをなくしました",
    },
    providers: { or: "または次で続行", group: "次で続行" },
  },
  ru: {
    accept: ["Продолжая, я принимаю ", " и "],
    login: {
      name: "Войти",
      title: "Твои друзья, любимые игры, один стол",
      email: "E-mail",
      username: "Имя пользователя или e-mail",
      password: "Пароль",
      age: " и подтверждаю, что мне не меньше 13 лет.",
      unavailable: "Вход на этом сайте пока недоступен.",
      closed: "Этот аккаунт закрыт. Открой его снова по ссылке из нашего письма.",
      failed: "Не удалось войти. Попробуй ещё раз.",
      linkFailed: "Срок действия ссылки истёк, или она уже использована. Введи свой e-mail, чтобы получить новый код.",
    },
    code: {
      title: "Проверь почту",
      sent: (n) => [`Мы отправили ${n}-значный код на `, ". Введи его ниже или перейди по ссылке из письма."],
      label: "Код подтверждения",
      confirm: "Подтвердить",
      resend: "Отправить новый код",
      resendIn: (s) => `Новый код через ${s} с`,
      resent: "Новый код уже в пути.",
      other: "Указать другой адрес",
      spam: "Ничего не пришло? Проверь папку «Спам».",
    },
    byEmail: { submit: "Продолжить с моей почтой", password: "Войти с паролем" },
    mfa: {
      title: "Введи код",
      help: (n, site) => `Открой приложение-аутентификатор и введи ${n}-значный код, который оно показывает для ${site}.`,
      label: "Код из приложения-аутентификатора",
      confirm: "Подтвердить",
      lost: "Я потерял устройство",
      signOut: "Выйти",
      lostHelp: ["Напиши на ", " с адреса своего аккаунта. Мы убедимся, что это ты, отключим второй шаг, и ты сможешь войти снова."],
      mailSubject: "Я потерял приложение-аутентификатор",
    },
    providers: { or: "или продолжить через", group: "Продолжить через" },
  },
  ar: {
    accept: ["بالمتابعة أوافق على ", " و"],
    login: {
      name: "تسجيل الدخول",
      title: "أصدقاؤك وألعابك المفضلة حول طاولة واحدة",
      email: "البريد الإلكتروني",
      username: "اسم المستخدم أو البريد الإلكتروني",
      password: "كلمة المرور",
      age: " وأؤكد أن عمري 13 عامًا أو أكثر.",
      unavailable: "تسجيل الدخول غير متاح على هذا الموقع بعد.",
      closed: "هذا الحساب مغلق. استخدم الرابط الذي أرسلناه إلى بريدك لإعادة فتحه.",
      failed: "تعذّر تسجيل الدخول. حاول مرة أخرى.",
      linkFailed: "انتهت صلاحية هذا الرابط أو استُخدم من قبل. أدخل بريدك الإلكتروني لتحصل على رمز جديد.",
    },
    code: {
      title: "تحقق من بريدك",
      sent: (n) => [`أرسلنا رمزًا من ${n} أرقام إلى `, ". أدخله أدناه أو افتح الرابط الموجود في الرسالة."],
      label: "رمز التأكيد",
      confirm: "تأكيد",
      resend: "إرسال رمز جديد",
      resendIn: (s) => `رمز جديد بعد ${s} ث`,
      resent: "رمز جديد في الطريق.",
      other: "استخدام بريد إلكتروني آخر",
      spam: "لم يصلك شيء؟ تحقق من مجلد الرسائل غير المرغوب فيها.",
    },
    byEmail: { submit: "المتابعة ببريدي الإلكتروني", password: "استخدام كلمة المرور" },
    mfa: {
      title: "أدخل رمزك",
      help: (n, site) => `افتح تطبيق المصادقة وأدخل الرمز المكوّن من ${n} أرقام الذي يعرضه لـ ${site}.`,
      label: "الرمز من تطبيق المصادقة",
      confirm: "تأكيد",
      lost: "فقدت جهازي",
      signOut: "تسجيل الخروج",
      lostHelp: ["راسلنا على ", " من البريد الإلكتروني لحسابك. نتحقق من أنك صاحبه ونوقف الخطوة الثانية، فتتمكن من تسجيل الدخول مجددًا."],
      mailSubject: "فقدت تطبيق المصادقة",
    },
    providers: { or: "أو تابع باستخدام", group: "تابع باستخدام" },
  },
  bn: {
    accept: ["চালিয়ে গেলে আমি ", " ও "],
    login: {
      name: "লগ ইন",
      title: "তোমার বন্ধুরা, তোমার প্রিয় গেম, একটাই টেবিল",
      email: "ই-মেইল",
      username: "ইউজারনেম বা ই-মেইল",
      password: "পাসওয়ার্ড",
      age: " মেনে নিচ্ছি এবং নিশ্চিত করছি যে আমার বয়স অন্তত ১৩ বছর।",
      unavailable: "এই সাইটে এখনো লগ ইন করা যায় না।",
      closed: "এই অ্যাকাউন্টটি বন্ধ। আবার খুলতে আমাদের ই-মেইলের লিংকটি ব্যবহার করো।",
      failed: "লগ ইন হয়নি। আবার চেষ্টা করো।",
      linkFailed: "লিংকটির মেয়াদ শেষ বা আগেই ব্যবহার হয়েছে। নতুন কোড পেতে তোমার ই-মেইল লেখো।",
    },
    code: {
      title: "তোমার ই-মেইল দেখো",
      sent: (n) => [`আমরা ${n} সংখ্যার একটি কোড পাঠিয়েছি `, " ঠিকানায়। নিচে লেখো, বা ই-মেইলের লিংকে যাও।"],
      label: "নিশ্চিতকরণ কোড",
      confirm: "নিশ্চিত করো",
      resend: "নতুন কোড পাঠাও",
      resendIn: (s) => `${s} সেকেন্ড পরে নতুন কোড`,
      resent: "নতুন কোড পাঠানো হয়েছে।",
      other: "অন্য ই-মেইল ঠিকানা ব্যবহার করো",
      spam: "এখনো কিছু আসেনি? স্প্যাম ফোল্ডার দেখো।",
    },
    byEmail: { submit: "আমার ই-মেইল দিয়ে চালিয়ে যাও", password: "আমার পাসওয়ার্ড ব্যবহার করো" },
    mfa: {
      title: "তোমার কোড লেখো",
      help: (n, site) => `তোমার অথেনটিকেটর অ্যাপ খোলো এবং ${site}-এর জন্য দেখানো ${n} সংখ্যার কোডটি লেখো।`,
      label: "অথেনটিকেটর অ্যাপের কোড",
      confirm: "নিশ্চিত করো",
      lost: "আমার ডিভাইস হারিয়ে গেছে",
      signOut: "সাইন আউট",
      lostHelp: ["তোমার অ্যাকাউন্টের ই-মেইল থেকে লেখো ", " ঠিকানায়। তুমিই কি না যাচাই করে আমরা দ্বিতীয় ধাপ বন্ধ করব, তারপর তুমি আবার লগ ইন করতে পারবে।"],
      mailSubject: "আমার অথেনটিকেটর অ্যাপ হারিয়ে গেছে",
    },
    providers: { or: "অথবা এর মাধ্যমে চালিয়ে যাও", group: "এর মাধ্যমে চালিয়ে যাও" },
  },
  hi: {
    accept: ["आगे बढ़ने पर मुझे ", " और "],
    login: {
      name: "लॉग इन",
      title: "तुम्हारे दोस्त, तुम्हारे पसंदीदा गेम, एक ही टेबल",
      email: "ई-मेल",
      username: "यूज़रनेम या ई-मेल",
      password: "पासवर्ड",
      age: " स्वीकार हैं और मेरी उम्र कम से कम 13 साल है।",
      unavailable: "इस साइट पर अभी लॉग इन उपलब्ध नहीं है।",
      closed: "यह खाता बंद है। इसे दोबारा खोलने के लिए हमारे ई-मेल वाले लिंक का इस्तेमाल करो।",
      failed: "लॉग इन नहीं हो सका। फिर से कोशिश करो।",
      linkFailed: "यह लिंक पुराना हो गया है या पहले ही इस्तेमाल हो चुका है। नया कोड पाने के लिए अपना ई-मेल डालो।",
    },
    code: {
      title: "अपना ई-मेल देखो",
      sent: (n) => [`हमने ${n} अंकों का कोड भेजा है `, " पर। उसे नीचे लिखो या ई-मेल में दिए लिंक पर जाओ।"],
      label: "पुष्टि कोड",
      confirm: "पुष्टि करो",
      resend: "नया कोड भेजो",
      resendIn: (s) => `${s} सेकंड में नया कोड`,
      resent: "नया कोड आ रहा है।",
      other: "दूसरा ई-मेल पता इस्तेमाल करो",
      spam: "अभी तक कुछ नहीं आया? स्पैम फ़ोल्डर देखो।",
    },
    byEmail: { submit: "अपने ई-मेल से जारी रखो", password: "अपना पासवर्ड इस्तेमाल करो" },
    mfa: {
      title: "अपना कोड डालो",
      help: (n, site) => `अपना ऑथेंटिकेटर ऐप खोलो और ${site} के लिए दिख रहा ${n} अंकों का कोड डालो।`,
      label: "ऑथेंटिकेटर ऐप का कोड",
      confirm: "पुष्टि करो",
      lost: "मेरा डिवाइस खो गया",
      signOut: "साइन आउट",
      lostHelp: ["अपने खाते के ई-मेल पते से ", " पर लिखो। हम जाँचेंगे कि यह तुम ही हो, दूसरा चरण बंद करेंगे, और तुम फिर से लॉग इन कर सकोगे।"],
      mailSubject: "मेरा ऑथेंटिकेटर ऐप खो गया",
    },
    providers: { or: "या इससे जारी रखो", group: "इससे जारी रखो" },
  },
  pt: {
    accept: ["Ao continuar, aceito os ", " e a "],
    login: {
      name: "Entrar",
      title: "Seus amigos, seus jogos favoritos, uma só mesa",
      email: "E-mail",
      username: "Nome de usuário ou e-mail",
      password: "Senha",
      age: " e confirmo que tenho 13 anos ou mais.",
      unavailable: "O login ainda não está disponível neste site.",
      closed: "Esta conta está encerrada. Use o link que enviamos por e-mail para reabri-la.",
      failed: "Não foi possível entrar. Tente de novo.",
      linkFailed: "Esse link expirou ou já foi usado. Digite seu e-mail para receber um novo código.",
    },
    code: {
      title: "Confira seu e-mail",
      sent: (n) => [`Enviamos um código de ${n} dígitos para `, ". Digite-o abaixo ou siga o link do e-mail."],
      label: "Código de confirmação",
      confirm: "Confirmar",
      resend: "Enviar um novo código",
      resendIn: (s) => `Novo código em ${s} s`,
      resent: "Um novo código está a caminho.",
      other: "Usar outro e-mail",
      spam: "Nada ainda? Olhe na pasta de spam.",
    },
    byEmail: { submit: "Continuar com meu e-mail", password: "Usar minha senha" },
    mfa: {
      title: "Digite seu código",
      help: (n, site) => `Abra seu app autenticador e digite o código de ${n} dígitos que ele mostra para ${site}.`,
      label: "Código do seu app autenticador",
      confirm: "Confirmar",
      lost: "Perdi meu dispositivo",
      signOut: "Sair",
      lostHelp: ["Escreva para ", " a partir do e-mail da sua conta. Verificamos que é você, desativamos a segunda etapa e você pode entrar de novo."],
      mailSubject: "Perdi meu app autenticador",
    },
    providers: { or: "ou continue com", group: "Continuar com" },
  },
  ko: {
    accept: ["계속하면 ", " 및 "],
    login: {
      name: "로그인",
      title: "친구들과 좋아하는 게임을 한 테이블에서",
      email: "이메일",
      username: "사용자 이름 또는 이메일",
      password: "비밀번호",
      age: "에 동의하고 만 13세 이상임을 확인하는 것으로 간주됩니다.",
      unavailable: "이 사이트에서는 아직 로그인할 수 없습니다.",
      closed: "이 계정은 닫혀 있습니다. 이메일로 보내 드린 링크로 다시 열 수 있습니다.",
      failed: "로그인하지 못했습니다. 다시 시도해 주세요.",
      linkFailed: "링크가 만료되었거나 이미 사용되었습니다. 이메일을 입력해 새 코드를 받으세요.",
    },
    code: {
      title: "이메일을 확인하세요",
      sent: (n) => [`${n}자리 코드를 `, "(으)로 보냈습니다. 아래에 입력하거나 이메일의 링크를 여세요."],
      label: "확인 코드",
      confirm: "확인",
      resend: "새 코드 보내기",
      resendIn: (s) => `${s}초 후 새 코드`,
      resent: "새 코드를 보냈습니다.",
      other: "다른 이메일 주소 사용",
      spam: "아직 안 왔나요? 스팸함을 확인하세요.",
    },
    byEmail: { submit: "내 이메일로 계속하기", password: "내 비밀번호 사용" },
    mfa: {
      title: "코드를 입력하세요",
      help: (n, site) => `인증 앱을 열고 ${site}에 표시된 ${n}자리 코드를 입력하세요.`,
      label: "인증 앱의 코드",
      confirm: "확인",
      lost: "기기를 잃어버렸어요",
      signOut: "로그아웃",
      lostHelp: ["계정의 이메일 주소로 ", "에 연락해 주세요. 본인임을 확인한 뒤 2단계를 끄면 다시 로그인할 수 있습니다."],
      mailSubject: "인증 앱을 잃어버렸어요",
    },
    providers: { or: "또는 다음으로 계속", group: "다음으로 계속" },
  },
}

/** The words of the Tables and Tournaments tabs that the hub's words (`HUB_TEXTS`: their empty states) and the navbar's (`CHROME_TEXTS`: their titles) do not have. */
export type ListTexts = {
  tables: { pickGame: string }
}

export const LIST_TEXTS: Record<SiteLocale, ListTexts> = {
  en: {
    tables: { pickGame: "Pick a game" },
  },
  fr: {
    tables: { pickGame: "Choisir un jeu" },
  },
  es: {
    tables: { pickGame: "Elegir un juego" },
  },
  de: {
    tables: { pickGame: "Spiel auswählen" },
  },
  zh: {
    tables: { pickGame: "选择游戏" },
  },
  ja: {
    tables: { pickGame: "ゲームを選ぶ" },
  },
  ru: {
    tables: { pickGame: "Выбрать игру" },
  },
  ar: {
    tables: { pickGame: "اختر لعبة" },
  },
  bn: {
    tables: { pickGame: "একটি খেলা বেছে নাও" },
  },
  hi: {
    tables: { pickGame: "गेम चुनो" },
  },
  pt: {
    tables: { pickGame: "Escolher um jogo" },
  },
  ko: {
    tables: { pickGame: "게임 고르기" },
  },
}
