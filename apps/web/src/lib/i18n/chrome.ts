import type { SiteLocale } from "./locales"

// The words of the hub's frame, the navbar and the footer, in each language of the hub's pages. A page under a language's prefix (`/fr/about`, `/fr/game/skyjo`) has its frame in that language, and
// every other page has it in English: the navbar reads the language from the address (`localeOfPath`), the footer is given it by its page. The links still lead to the English pages where a page has no
// other language yet (the games, the tables, the legal pages): only the words change.

export type ChromeTexts = {
  tabs: { games: string; tables: string; tournaments: string; profile: string; career: string; whatsNew: string; about: string; pricing: string }
  signIn: string
  letsPlay: string
  backToGames: string
  /** The navbar's list of tabs, for a screen reader, and the name of the logo's button that unrolls them on a phone. */
  mainNav: string
  /** The front page, the first row of the menu the logo unrolls on a phone (on a wider screen the logo itself is the way home). */
  home: string
  /** The home of a signed-in member, in their bar. */
  play: string
  builtBy: string
  /** The footer's two legal links, short (`privacy`, which holds the cookies, and `terms`), and their full names for a sentence and a page's title (`privacyPolicy`, `termsOfUse`). */
  legal: { label: string; privacy: string; terms: string; privacyPolicy: string; termsOfUse: string }
  /** What the site is not, the finest print of the footer. */
  finePrint: string
}

export const CHROME_TEXTS: Record<SiteLocale, ChromeTexts> = {
  en: {
    tabs: { games: "Games", tables: "Tables", tournaments: "Tournaments", profile: "Profile", career: "Career", whatsNew: "What's new", about: "About", pricing: "Pricing" },
    signIn: "Sign in",
    letsPlay: "Let's play!",
    backToGames: "Back to all games",
    mainNav: "Main",
    home: "Home",
    play: "Play",
    builtBy: "Built by",
    legal: { label: "Legal", privacy: "Privacy", terms: "Terms", privacyPolicy: "Privacy Policy", termsOfUse: "Terms of Use" },
    finePrint: "Unofficial, online adaptation of board games. All rights belong to their authors and publishers.",
  },
  fr: {
    tabs: { games: "Jeux", tables: "Tables", tournaments: "Tournois", profile: "Profil", career: "Carrière", whatsNew: "Nouveautés", about: "À propos", pricing: "Tarifs" },
    signIn: "Se connecter",
    letsPlay: "C'est parti !",
    backToGames: "Retour à tous les jeux",
    mainNav: "Navigation principale",
    home: "Accueil",
    play: "Jouer",
    builtBy: "Créé par",
    legal: { label: "Mentions légales", privacy: "Confidentialité", terms: "Conditions d'utilisation", privacyPolicy: "Politique de confidentialité", termsOfUse: "Conditions d'utilisation" },
    finePrint: "Adaptation en ligne non officielle de jeux de société. Tous les droits appartiennent à leurs auteurs et éditeurs.",
  },
  es: {
    tabs: { games: "Juegos", tables: "Mesas", tournaments: "Torneos", profile: "Perfil", career: "Trayectoria", whatsNew: "Novedades", about: "Acerca de", pricing: "Precios" },
    signIn: "Iniciar sesión",
    letsPlay: "¡A jugar!",
    backToGames: "Volver a todos los juegos",
    mainNav: "Principal",
    home: "Inicio",
    play: "Jugar",
    builtBy: "Creado por",
    legal: { label: "Legal", privacy: "Privacidad", terms: "Términos", privacyPolicy: "Política de privacidad", termsOfUse: "Condiciones de uso" },
    finePrint: "Adaptación en línea no oficial de juegos de mesa. Todos los derechos pertenecen a sus autores y editoriales.",
  },
  de: {
    tabs: { games: "Spiele", tables: "Tische", tournaments: "Turniere", profile: "Profil", career: "Karriere", whatsNew: "Neuigkeiten", about: "Über uns", pricing: "Preise" },
    signIn: "Anmelden",
    letsPlay: "Los geht's!",
    backToGames: "Zurück zu allen Spielen",
    mainNav: "Hauptmenü",
    home: "Startseite",
    play: "Spielen",
    builtBy: "Erstellt von",
    legal: { label: "Rechtliches", privacy: "Datenschutz", terms: "Nutzungsbedingungen", privacyPolicy: "Datenschutzerklärung", termsOfUse: "Nutzungsbedingungen" },
    finePrint: "Inoffizielle Online-Umsetzung von Brettspielen. Alle Rechte liegen bei ihren Autorinnen und Autoren und ihren Verlagen.",
  },
  zh: {
    tabs: { games: "游戏", tables: "牌桌", tournaments: "锦标赛", profile: "个人资料", career: "生涯", whatsNew: "新内容", about: "关于", pricing: "价格" },
    signIn: "登录",
    letsPlay: "开始游戏！",
    backToGames: "返回全部游戏",
    mainNav: "主导航",
    home: "首页",
    play: "开始游戏",
    builtBy: "制作者",
    legal: { label: "法律信息", privacy: "隐私", terms: "条款", privacyPolicy: "隐私政策", termsOfUse: "使用条款" },
    finePrint: "桌游的非官方在线改编。所有权利归其作者和各出版商所有。",
  },
  ja: {
    tabs: { games: "ゲーム", tables: "テーブル", tournaments: "トーナメント", profile: "プロフィール", career: "キャリア", whatsNew: "新機能", about: "このサイトについて", pricing: "料金" },
    signIn: "ログイン",
    letsPlay: "遊ぼう！",
    backToGames: "すべてのゲームに戻る",
    mainNav: "メインメニュー",
    home: "ホーム",
    play: "プレイ",
    builtBy: "制作",
    legal: { label: "法的情報", privacy: "プライバシー", terms: "利用規約", privacyPolicy: "プライバシーポリシー", termsOfUse: "利用規約" },
    finePrint: "ボードゲームの非公式オンライン版です。すべての権利は作者および出版社に帰属します。",
  },
  ru: {
    tabs: { games: "Игры", tables: "Столы", tournaments: "Турниры", profile: "Профиль", career: "Карьера", whatsNew: "Что нового", about: "О проекте", pricing: "Цены" },
    signIn: "Войти",
    letsPlay: "Играть!",
    backToGames: "Ко всем играм",
    mainNav: "Главное меню",
    home: "Главная",
    play: "Играть",
    builtBy: "Автор",
    legal: { label: "Правовая информация", privacy: "Конфиденциальность", terms: "Условия", privacyPolicy: "Политика конфиденциальности", termsOfUse: "Условия использования" },
    finePrint: "Неофициальная онлайн-адаптация настольных игр. Все права принадлежат их авторам и издателям.",
  },
  ar: {
    tabs: { games: "الألعاب", tables: "الطاولات", tournaments: "البطولات", profile: "الملف الشخصي", career: "المسيرة", whatsNew: "الجديد", about: "من نحن", pricing: "الأسعار" },
    signIn: "تسجيل الدخول",
    letsPlay: "هيا نلعب!",
    backToGames: "العودة إلى كل الألعاب",
    mainNav: "القائمة الرئيسية",
    home: "الرئيسية",
    play: "العب",
    builtBy: "من صنع",
    legal: { label: "معلومات قانونية", privacy: "الخصوصية", terms: "الشروط", privacyPolicy: "سياسة الخصوصية", termsOfUse: "شروط الاستخدام" },
    finePrint: "اقتباس غير رسمي لألعاب الطاولة على الإنترنت. جميع الحقوق محفوظة لمؤلفيها وناشريها.",
  },
  bn: {
    tabs: { games: "গেম", tables: "টেবিল", tournaments: "টুর্নামেন্ট", profile: "প্রোফাইল", career: "ক্যারিয়ার", whatsNew: "নতুন কী", about: "পরিচিতি", pricing: "মূল্য" },
    signIn: "সাইন ইন",
    letsPlay: "চলো খেলি!",
    backToGames: "সব গেমে ফিরে যাও",
    mainNav: "প্রধান মেনু",
    home: "হোম",
    play: "খেলো",
    builtBy: "তৈরি করেছে",
    legal: { label: "আইনি তথ্য", privacy: "গোপনীয়তা", terms: "শর্তাবলি", privacyPolicy: "গোপনীয়তা নীতি", termsOfUse: "ব্যবহারের শর্তাবলি" },
    finePrint: "বোর্ড গেমের অনানুষ্ঠানিক অনলাইন রূপান্তর। সব স্বত্ব তাদের লেখক ও প্রকাশকদের।",
  },
  hi: {
    tabs: { games: "गेम", tables: "टेबल", tournaments: "टूर्नामेंट", profile: "प्रोफ़ाइल", career: "करियर", whatsNew: "नया क्या है", about: "परिचय", pricing: "कीमतें" },
    signIn: "साइन इन",
    letsPlay: "चलो खेलें!",
    backToGames: "सभी गेम पर वापस जाएँ",
    mainNav: "मुख्य मेनू",
    home: "होम",
    play: "खेलो",
    builtBy: "निर्माता",
    legal: { label: "कानूनी जानकारी", privacy: "गोपनीयता", terms: "शर्तें", privacyPolicy: "गोपनीयता नीति", termsOfUse: "उपयोग की शर्तें" },
    finePrint: "बोर्ड गेम का अनौपचारिक ऑनलाइन रूपांतरण। सभी अधिकार उनके लेखकों और प्रकाशकों के पास हैं।",
  },
  pt: {
    tabs: { games: "Jogos", tables: "Mesas", tournaments: "Torneios", profile: "Perfil", career: "Carreira", whatsNew: "Novidades", about: "Sobre", pricing: "Preços" },
    signIn: "Entrar",
    letsPlay: "Bora jogar!",
    backToGames: "Voltar a todos os jogos",
    mainNav: "Principal",
    home: "Início",
    play: "Jogar",
    builtBy: "Criado por",
    legal: { label: "Informações legais", privacy: "Privacidade", terms: "Termos", privacyPolicy: "Política de privacidade", termsOfUse: "Termos de uso" },
    finePrint: "Adaptação online não oficial de jogos de tabuleiro. Todos os direitos pertencem aos seus autores e editoras.",
  },
  ko: {
    tabs: { games: "게임", tables: "테이블", tournaments: "토너먼트", profile: "프로필", career: "커리어", whatsNew: "새 소식", about: "소개", pricing: "요금" },
    signIn: "로그인",
    letsPlay: "게임 시작!",
    backToGames: "모든 게임으로 돌아가기",
    mainNav: "메인 메뉴",
    home: "홈",
    play: "플레이",
    builtBy: "제작",
    legal: { label: "법적 고지", privacy: "개인정보", terms: "약관", privacyPolicy: "개인정보 처리방침", termsOfUse: "이용약관" },
    finePrint: "보드게임의 비공식 온라인 각색판입니다. 모든 권리는 원작자와 출판사에 있습니다.",
  },
}
