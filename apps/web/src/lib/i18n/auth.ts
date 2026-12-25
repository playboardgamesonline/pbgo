import type { SiteLocale } from "./locales"

// The words of the sign-in and the sign-up (`/login`, `/signup`, and `/fr/login`…), in each language of the hub: the two cards, the step of the code that confirms the address, the second step of the
// sign-in (an authenticator app's code) and the row of the providers. The frame of the page (the legal links and the fine print of its foot) is the footer's, `CHROME_TEXTS`. What the server answers
// when a sign-in or a sign-up is refused (a wrong password, an address that is not valid) comes from `@pbgo/accounts`, in English for now, and so does the sentence of the newsletter's box, which is kept
// with the consent as it was agreed to (`NEWSLETTER_CONSENTS`). A sentence that holds a link is three parts: what comes before the link, the link's words and what comes after.

/** A sentence around a link: the words before it, the link's own and the words after it. */
export type AroundLink = readonly [before: string, link: string, after: string]

export type AuthTexts = {
  /** What an account is for, under the title of both cards. */
  tagline: string
  /** "By continuing you accept the Terms of Use and the Privacy Policy.": before the first link, between the two and after the second (the links are the footer's names of the pages). */
  accept: readonly [before: string, between: string, after: string]
  signIn: {
    title: string
    /** The `<title>` of the page. */
    metaTitle: string
    username: string
    password: string
    submit: string
    unavailable: string
    newHere: string
    create: string
    closed: string
    failed: string
  }
  signUp: {
    /** What an account opens, wider than the account itself (the owner, 2026-12-25). */
    title: string
    promise: string
    metaTitle: string
    /** The way to the sign-in from the panel of a guest at a table (`GuestSocial`); the page itself has no such line */
    already: string
    signIn: string
    email: string
    /** How the sentence of the Terms (`accept`) ends where an account is made, in place of its last part: the visitor confirms their age. */
    age: string
    unavailable: string
    /** A link of the confirmation e-mail that did not work. */
    linkFailed: AroundLink
    linkFailedRest: string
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
  /** The one way in for a member and a newcomer: an address, then the code it receives. `password` goes back to the password, on the sign-in. */
  byEmail: { submit: string; password: string }
  mfa: {
    title: string
    help: (length: number, site: string) => string
    label: string
    confirm: string
    lost: string
    signOut: string
    signIn: string
    /** "Write to", the address, then what happens. */
    lostHelp: readonly [before: string, after: string]
    mailSubject: string
  }
  providers: { or: string; group: string }
}

export const AUTH_TEXTS: Record<SiteLocale, AuthTexts> = {
  en: {
    tagline: "Keep your games, your friends and your stats on every device.",
    accept: ["By continuing I accept the ", " and the ", "."],
    signIn: {
      title: "Sign in",
      metaTitle: "Sign in",
      username: "Username or e-mail",
      password: "Password",
      submit: "Sign in",
      unavailable: "Sign-in is not available on this site yet.",
      newHere: "New here?",
      create: "Create an account",
      closed: "This account is closed. Use the link we e-mailed you to reopen it.",
      failed: "Sign-in did not work. Try again.",
    },
    signUp: {
      title: "Your friends, your favorite games, one table",
      promise: "Play online for free, with them or with players all over the world.",
      metaTitle: "Create an account",
      already: "Already have an account?",
      signIn: "Sign in",
      email: "E-mail",
      age: ", and I confirm that I am 13 or older.",
      unavailable: "Creating an account is not available on this site yet.",
      linkFailed: ["That link has expired or was already used. If your address is confirmed, ", "sign in", "."],
      linkFailedRest: "If not, create the account again to get a new code.",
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
      signIn: "Sign in",
      lostHelp: ["Write to ", " from the e-mail address of your account. We check that it is you and turn the second step off, and you can sign in again."],
      mailSubject: "I lost my authenticator app",
    },
    providers: { or: "or continue with", group: "Continue with" },
  },
  fr: {
    tagline: "Garde tes parties, tes amis et tes stats sur tous tes appareils.",
    accept: ["En continuant, j'accepte les ", " et la ", "."],
    signIn: {
      title: "Connexion",
      metaTitle: "Connexion",
      username: "Nom d'utilisateur ou e-mail",
      password: "Mot de passe",
      submit: "Se connecter",
      unavailable: "La connexion n'est pas encore disponible sur ce site.",
      newHere: "Nouveau ici ?",
      create: "Crée un compte",
      closed: "Ce compte est fermé. Utilise le lien qu'on t'a envoyé par e-mail pour le rouvrir.",
      failed: "La connexion n'a pas marché. Réessaie.",
    },
    signUp: {
      title: "Tes amis, tes jeux préférés, une seule table",
      promise: "Joue gratuitement en ligne, avec eux ou avec des joueurs du monde entier.",
      metaTitle: "Créer un compte",
      already: "Tu as déjà un compte ?",
      signIn: "Connecte-toi",
      email: "E-mail",
      age: ", et je certifie avoir 13 ans ou plus.",
      unavailable: "La création de compte n'est pas encore disponible sur ce site.",
      linkFailed: ["Ce lien a expiré ou a déjà servi. Si ton adresse est confirmée, ", "connecte-toi", "."],
      linkFailedRest: "Sinon, crée le compte à nouveau pour recevoir un nouveau code.",
    },
    code: {
      title: "Regarde tes e-mails",
      sent: (n) => [`On a envoyé un code à ${n} chiffres à `, ". Saisis-le ci-dessous ou suis le lien de l'e-mail."],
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
      signIn: "Se connecter",
      lostHelp: ["Écris à ", " depuis l'adresse e-mail de ton compte. On vérifie que c'est bien toi, on désactive la deuxième étape et tu peux te reconnecter."],
      mailSubject: "J'ai perdu mon application d'authentification",
    },
    providers: { or: "ou continuer avec", group: "Continuer avec" },
  },
  es: {
    tagline: "Guarda tus partidas, tus amigos y tus estadísticas en todos tus dispositivos.",
    accept: ["Al continuar, acepto las ", " y la ", "."],
    signIn: {
      title: "Iniciar sesión",
      metaTitle: "Iniciar sesión",
      username: "Usuario o correo",
      password: "Contraseña",
      submit: "Iniciar sesión",
      unavailable: "El inicio de sesión aún no está disponible en este sitio.",
      newHere: "¿Eres nuevo?",
      create: "Crea una cuenta",
      closed: "Esta cuenta está cerrada. Usa el enlace que te enviamos por correo para reabrirla.",
      failed: "No se pudo iniciar sesión. Inténtalo de nuevo.",
    },
    signUp: {
      title: "Tus amigos, tus juegos favoritos, una sola mesa",
      promise: "Juega gratis en línea, con ellos o con gente de todo el mundo.",
      metaTitle: "Crear una cuenta",
      already: "¿Ya tienes una cuenta?",
      signIn: "Inicia sesión",
      email: "Correo",
      age: " y confirmo que tengo 13 años o más.",
      unavailable: "Aún no se pueden crear cuentas en este sitio.",
      linkFailed: ["Ese enlace ha caducado o ya se usó. Si tu dirección está confirmada, ", "inicia sesión", "."],
      linkFailedRest: "Si no, crea la cuenta de nuevo para recibir un código nuevo.",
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
      signIn: "Iniciar sesión",
      lostHelp: ["Escribe a ", " desde la dirección de correo de tu cuenta. Comprobamos que eres tú, desactivamos el segundo paso y podrás volver a entrar."],
      mailSubject: "Perdí mi app de autenticación",
    },
    providers: { or: "o continúa con", group: "Continuar con" },
  },
  de: {
    tagline: "Behalte deine Partien, Freunde und Statistiken auf jedem Gerät.",
    accept: ["Mit dem Fortfahren akzeptiere ich die ", " und die ", "."],
    signIn: {
      title: "Anmelden",
      metaTitle: "Anmelden",
      username: "Benutzername oder E-Mail",
      password: "Passwort",
      submit: "Anmelden",
      unavailable: "Die Anmeldung ist auf dieser Seite noch nicht verfügbar.",
      newHere: "Neu hier?",
      create: "Konto erstellen",
      closed: "Dieses Konto ist geschlossen. Öffne es über den Link, den wir dir per E-Mail geschickt haben.",
      failed: "Die Anmeldung hat nicht geklappt. Versuch es noch einmal.",
    },
    signUp: {
      title: "Deine Freunde, deine Lieblingsspiele, ein Tisch",
      promise: "Spiel kostenlos online, mit ihnen oder mit Leuten aus aller Welt.",
      metaTitle: "Konto erstellen",
      already: "Du hast schon ein Konto?",
      signIn: "Anmelden",
      email: "E-Mail",
      age: " und bestätige, dass ich mindestens 13 Jahre alt bin.",
      unavailable: "Konten können auf dieser Seite noch nicht erstellt werden.",
      linkFailed: ["Dieser Link ist abgelaufen oder wurde schon benutzt. Wenn deine Adresse bestätigt ist, ", "melde dich an", "."],
      linkFailedRest: "Wenn nicht, erstelle das Konto erneut, um einen neuen Code zu bekommen.",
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
      signIn: "Anmelden",
      lostHelp: ["Schreib an ", " von der E-Mail-Adresse deines Kontos. Wir prüfen, dass du es bist, schalten den zweiten Schritt ab, und du kannst dich wieder anmelden."],
      mailSubject: "Ich habe meine Authenticator-App verloren",
    },
    providers: { or: "oder weiter mit", group: "Weiter mit" },
  },
  zh: {
    tagline: "在所有设备上保留你的对局、好友和数据。",
    accept: ["继续即表示我接受", "和", "。"],
    signIn: {
      title: "登录",
      metaTitle: "登录",
      username: "用户名或邮箱",
      password: "密码",
      submit: "登录",
      unavailable: "本站暂不支持登录。",
      newHere: "第一次来？",
      create: "创建账户",
      closed: "此账户已关闭。请使用我们发到你邮箱的链接重新开启。",
      failed: "登录失败，请重试。",
    },
    signUp: {
      title: "好友、爱玩的桌游，都在同一张桌上",
      promise: "免费在线玩，和好友一起，或和世界各地的玩家一起。",
      metaTitle: "创建账户",
      already: "已有账户？",
      signIn: "登录",
      email: "邮箱",
      age: "，并确认我已年满 13 岁。",
      unavailable: "本站暂不支持创建账户。",
      linkFailed: ["该链接已过期或已被使用。如果你的地址已确认，请", "登录", "。"],
      linkFailedRest: "否则，请重新创建账户以获取新的验证码。",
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
      signIn: "登录",
      lostHelp: ["请用你账户的邮箱写信至 ", "。我们确认是你本人后会关闭第二步验证，你就可以重新登录了。"],
      mailSubject: "我的身份验证器应用丢了",
    },
    providers: { or: "或使用以下方式继续", group: "继续使用" },
  },
  ja: {
    tagline: "対戦、フレンド、成績をすべてのデバイスで。",
    accept: ["続行すると、", "と", "に同意したものとみなされます。"],
    signIn: {
      title: "ログイン",
      metaTitle: "ログイン",
      username: "ユーザー名またはメールアドレス",
      password: "パスワード",
      submit: "ログイン",
      unavailable: "このサイトではまだログインできません。",
      newHere: "はじめてですか？",
      create: "アカウントを作成",
      closed: "このアカウントは閉鎖されています。メールでお送りしたリンクから再開できます。",
      failed: "ログインできませんでした。もう一度お試しください。",
    },
    signUp: {
      title: "友だちも、好きなゲームも、ひとつのテーブルに",
      promise: "オンラインで無料。友だちとも、世界中のプレイヤーとも遊べる。",
      metaTitle: "アカウントを作成",
      already: "アカウントをお持ちですか？",
      signIn: "ログイン",
      email: "メールアドレス",
      age: "に同意し、13 歳以上であることを確認したものとみなされます。",
      unavailable: "このサイトではまだアカウントを作成できません。",
      linkFailed: ["このリンクは期限切れか、すでに使用されています。アドレスが確認済みなら", "ログイン", "してください。"],
      linkFailedRest: "未確認の場合は、もう一度アカウントを作成して新しいコードを受け取ってください。",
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
      signIn: "ログイン",
      lostHelp: ["アカウントのメールアドレスから ", " までご連絡ください。ご本人と確認できたら第二段階を無効にしますので、再びログインできます。"],
      mailSubject: "認証アプリをなくしました",
    },
    providers: { or: "または次で続行", group: "次で続行" },
  },
  ru: {
    tagline: "Сохраняй партии, друзей и статистику на всех устройствах.",
    accept: ["Продолжая, я принимаю ", " и ", "."],
    signIn: {
      title: "Вход",
      metaTitle: "Вход",
      username: "Имя пользователя или e-mail",
      password: "Пароль",
      submit: "Войти",
      unavailable: "Вход на этом сайте пока недоступен.",
      newHere: "Впервые здесь?",
      create: "Создай аккаунт",
      closed: "Этот аккаунт закрыт. Открой его снова по ссылке из нашего письма.",
      failed: "Не удалось войти. Попробуй ещё раз.",
    },
    signUp: {
      title: "Твои друзья, любимые игры, один стол",
      promise: "Играй онлайн бесплатно, с ними или с игроками со всего мира.",
      metaTitle: "Создать аккаунт",
      already: "Уже есть аккаунт?",
      signIn: "Войти",
      email: "E-mail",
      age: " и подтверждаю, что мне не меньше 13 лет.",
      unavailable: "Создание аккаунтов на этом сайте пока недоступно.",
      linkFailed: ["Срок действия ссылки истёк, или она уже использована. Если твой адрес подтверждён, ", "войди", "."],
      linkFailedRest: "Если нет, создай аккаунт ещё раз, чтобы получить новый код.",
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
      signIn: "Войти",
      lostHelp: ["Напиши на ", " с адреса своего аккаунта. Мы убедимся, что это ты, отключим второй шаг, и ты сможешь войти снова."],
      mailSubject: "Я потерял приложение-аутентификатор",
    },
    providers: { or: "или продолжить через", group: "Продолжить через" },
  },
  ar: {
    tagline: "احتفظ بألعابك وأصدقائك وإحصاءاتك على كل أجهزتك.",
    accept: ["بالمتابعة أوافق على ", " و", "."],
    signIn: {
      title: "تسجيل الدخول",
      metaTitle: "تسجيل الدخول",
      username: "اسم المستخدم أو البريد الإلكتروني",
      password: "كلمة المرور",
      submit: "تسجيل الدخول",
      unavailable: "تسجيل الدخول غير متاح على هذا الموقع بعد.",
      newHere: "جديد هنا؟",
      create: "أنشئ حسابًا",
      closed: "هذا الحساب مغلق. استخدم الرابط الذي أرسلناه إلى بريدك لإعادة فتحه.",
      failed: "تعذّر تسجيل الدخول. حاول مرة أخرى.",
    },
    signUp: {
      title: "أصدقاؤك وألعابك المفضلة حول طاولة واحدة",
      promise: "العب مجانًا عبر الإنترنت، معهم أو مع لاعبين من كل أنحاء العالم.",
      metaTitle: "إنشاء حساب",
      already: "لديك حساب بالفعل؟",
      signIn: "سجّل الدخول",
      email: "البريد الإلكتروني",
      age: " وأؤكد أن عمري 13 عامًا أو أكثر.",
      unavailable: "إنشاء الحسابات غير متاح على هذا الموقع بعد.",
      linkFailed: ["انتهت صلاحية هذا الرابط أو استُخدم من قبل. إن كان عنوانك مؤكدًا، ", "سجّل الدخول", "."],
      linkFailedRest: "وإلا فأنشئ الحساب من جديد لتحصل على رمز جديد.",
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
      signIn: "تسجيل الدخول",
      lostHelp: ["راسلنا على ", " من البريد الإلكتروني لحسابك. نتحقق من أنك صاحبه ونوقف الخطوة الثانية، فتتمكن من تسجيل الدخول مجددًا."],
      mailSubject: "فقدت تطبيق المصادقة",
    },
    providers: { or: "أو تابع باستخدام", group: "تابع باستخدام" },
  },
  bn: {
    tagline: "তোমার খেলা, বন্ধু আর পরিসংখ্যান রাখো সব ডিভাইসে।",
    accept: ["চালিয়ে গেলে আমি ", " ও ", " মেনে নিচ্ছি।"],
    signIn: {
      title: "সাইন ইন",
      metaTitle: "সাইন ইন",
      username: "ইউজারনেম বা ই-মেইল",
      password: "পাসওয়ার্ড",
      submit: "সাইন ইন",
      unavailable: "এই সাইটে এখনো সাইন ইন করা যায় না।",
      newHere: "এখানে নতুন?",
      create: "অ্যাকাউন্ট তৈরি করো",
      closed: "এই অ্যাকাউন্টটি বন্ধ। আবার খুলতে আমাদের ই-মেইলের লিংকটি ব্যবহার করো।",
      failed: "সাইন ইন হয়নি। আবার চেষ্টা করো।",
    },
    signUp: {
      title: "তোমার বন্ধুরা, তোমার প্রিয় গেম, একটাই টেবিল",
      promise: "অনলাইনে বিনামূল্যে খেলো, তাদের সঙ্গে বা সারা বিশ্বের খেলোয়াড়দের সঙ্গে।",
      metaTitle: "অ্যাকাউন্ট তৈরি করো",
      already: "আগে থেকেই অ্যাকাউন্ট আছে?",
      signIn: "সাইন ইন করো",
      email: "ই-মেইল",
      age: " মেনে নিচ্ছি এবং নিশ্চিত করছি যে আমার বয়স অন্তত ১৩ বছর।",
      unavailable: "এই সাইটে এখনো অ্যাকাউন্ট তৈরি করা যায় না।",
      linkFailed: ["লিংকটির মেয়াদ শেষ বা আগেই ব্যবহার হয়েছে। তোমার ঠিকানা নিশ্চিত হয়ে থাকলে ", "সাইন ইন করো", "।"],
      linkFailedRest: "না হলে নতুন কোড পেতে আবার অ্যাকাউন্ট তৈরি করো।",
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
      signIn: "সাইন ইন",
      lostHelp: ["তোমার অ্যাকাউন্টের ই-মেইল থেকে লেখো ", " ঠিকানায়। তুমিই কি না যাচাই করে আমরা দ্বিতীয় ধাপ বন্ধ করব, তারপর তুমি আবার সাইন ইন করতে পারবে।"],
      mailSubject: "আমার অথেনটিকেটর অ্যাপ হারিয়ে গেছে",
    },
    providers: { or: "অথবা এর মাধ্যমে চালিয়ে যাও", group: "এর মাধ্যমে চালিয়ে যাও" },
  },
  hi: {
    tagline: "अपने गेम, दोस्त और आँकड़े हर डिवाइस पर साथ रखो।",
    accept: ["आगे बढ़ने पर मुझे ", " और ", " स्वीकार हैं।"],
    signIn: {
      title: "साइन इन",
      metaTitle: "साइन इन",
      username: "यूज़रनेम या ई-मेल",
      password: "पासवर्ड",
      submit: "साइन इन",
      unavailable: "इस साइट पर अभी साइन इन उपलब्ध नहीं है।",
      newHere: "यहाँ नए हो?",
      create: "खाता बनाओ",
      closed: "यह खाता बंद है। इसे दोबारा खोलने के लिए हमारे ई-मेल वाले लिंक का इस्तेमाल करो।",
      failed: "साइन इन नहीं हो सका। फिर से कोशिश करो।",
    },
    signUp: {
      title: "तुम्हारे दोस्त, तुम्हारे पसंदीदा गेम, एक ही टेबल",
      promise: "ऑनलाइन मुफ़्त खेलो, उनके साथ या दुनिया भर के खिलाड़ियों के साथ।",
      metaTitle: "खाता बनाओ",
      already: "पहले से खाता है?",
      signIn: "साइन इन करो",
      email: "ई-मेल",
      age: " स्वीकार हैं और मेरी उम्र कम से कम 13 साल है।",
      unavailable: "इस साइट पर अभी खाता बनाना उपलब्ध नहीं है।",
      linkFailed: ["यह लिंक पुराना हो गया है या पहले ही इस्तेमाल हो चुका है। अगर तुम्हारा पता पक्का हो गया है, तो ", "साइन इन करो", "।"],
      linkFailedRest: "वरना नया कोड पाने के लिए खाता फिर से बनाओ।",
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
      signIn: "साइन इन",
      lostHelp: ["अपने खाते के ई-मेल पते से ", " पर लिखो। हम जाँचेंगे कि यह तुम ही हो, दूसरा चरण बंद करेंगे, और तुम फिर से साइन इन कर सकोगे।"],
      mailSubject: "मेरा ऑथेंटिकेटर ऐप खो गया",
    },
    providers: { or: "या इससे जारी रखो", group: "इससे जारी रखो" },
  },
  pt: {
    tagline: "Guarde suas partidas, seus amigos e suas estatísticas em todos os dispositivos.",
    accept: ["Ao continuar, aceito os ", " e a ", "."],
    signIn: {
      title: "Entrar",
      metaTitle: "Entrar",
      username: "Nome de usuário ou e-mail",
      password: "Senha",
      submit: "Entrar",
      unavailable: "O login ainda não está disponível neste site.",
      newHere: "Novo por aqui?",
      create: "Crie uma conta",
      closed: "Esta conta está encerrada. Use o link que enviamos por e-mail para reabri-la.",
      failed: "Não foi possível entrar. Tente de novo.",
    },
    signUp: {
      title: "Seus amigos, seus jogos favoritos, uma só mesa",
      promise: "Jogue online de graça, com eles ou com gente do mundo todo.",
      metaTitle: "Criar uma conta",
      already: "Já tem uma conta?",
      signIn: "Entre",
      email: "E-mail",
      age: " e confirmo que tenho 13 anos ou mais.",
      unavailable: "Ainda não é possível criar contas neste site.",
      linkFailed: ["Esse link expirou ou já foi usado. Se o seu endereço já está confirmado, ", "entre", "."],
      linkFailedRest: "Se não, crie a conta de novo para receber um novo código.",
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
      signIn: "Entrar",
      lostHelp: ["Escreva para ", " a partir do e-mail da sua conta. Verificamos que é você, desativamos a segunda etapa e você pode entrar de novo."],
      mailSubject: "Perdi meu app autenticador",
    },
    providers: { or: "ou continue com", group: "Continuar com" },
  },
  ko: {
    tagline: "게임, 친구, 기록을 모든 기기에서 그대로.",
    accept: ["계속하면 ", " 및 ", "에 동의하는 것으로 간주됩니다."],
    signIn: {
      title: "로그인",
      metaTitle: "로그인",
      username: "사용자 이름 또는 이메일",
      password: "비밀번호",
      submit: "로그인",
      unavailable: "이 사이트에서는 아직 로그인할 수 없습니다.",
      newHere: "처음이신가요?",
      create: "계정 만들기",
      closed: "이 계정은 닫혀 있습니다. 이메일로 보내 드린 링크로 다시 열 수 있습니다.",
      failed: "로그인하지 못했습니다. 다시 시도해 주세요.",
    },
    signUp: {
      title: "친구들과 좋아하는 게임을 한 테이블에서",
      promise: "온라인에서 무료로, 친구들은 물론 전 세계 플레이어와 함께 즐겨요.",
      metaTitle: "계정 만들기",
      already: "이미 계정이 있나요?",
      signIn: "로그인",
      email: "이메일",
      age: "에 동의하고 만 13세 이상임을 확인하는 것으로 간주됩니다.",
      unavailable: "이 사이트에서는 아직 계정을 만들 수 없습니다.",
      linkFailed: ["링크가 만료되었거나 이미 사용되었습니다. 주소가 확인되었다면 ", "로그인", "하세요."],
      linkFailedRest: "아니라면 계정을 다시 만들어 새 코드를 받으세요.",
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
      signIn: "로그인",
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
