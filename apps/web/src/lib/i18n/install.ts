import type { SiteLocale } from "./locales"

// The words of the offer to install the platform's web app (`@/components/install-app`): the footer's link, the account menu's row and the window that says how where the browser has no window of its own.

export type InstallTexts = {
  /** The footer's link and the account menu's row */
  action: string
  title: string
  /** What the app is, the first line of the window */
  what: string
  /** The steps on an iPhone or an iPad */
  ios: string
  /** The steps in Safari on a Mac */
  macSafari: string
  close: string
}

export const INSTALL_TEXTS: Record<SiteLocale, InstallTexts> = {
  en: {
    action: "Install the app",
    title: "Install the app",
    what: "Play Board Games Online opens in its own window, like an app, with no browser bar.",
    ios: "Tap Share, then “Add to Home Screen”.",
    macSafari: "In the menu bar, choose File, then “Add to Dock”.",
    close: "Got it",
  },
  fr: {
    action: "Installer l'application",
    title: "Installer l'application",
    what: "Play Board Games Online s'ouvre dans sa propre fenêtre, comme une application, sans barre de navigateur.",
    ios: "Touche Partager, puis « Sur l'écran d'accueil ».",
    macSafari: "Dans la barre des menus, choisis Fichier, puis « Ajouter au Dock ».",
    close: "Compris",
  },
  es: {
    action: "Instalar la aplicación",
    title: "Instalar la aplicación",
    what: "Play Board Games Online se abre en su propia ventana, como una aplicación, sin la barra del navegador.",
    ios: "Toca Compartir y luego «Añadir a pantalla de inicio».",
    macSafari: "En la barra de menús, elige Archivo y luego «Añadir al Dock».",
    close: "Entendido",
  },
  de: {
    action: "App installieren",
    title: "App installieren",
    what: "Play Board Games Online öffnet sich wie eine App in einem eigenen Fenster, ohne Browserleiste.",
    ios: "Tippe auf Teilen, dann auf „Zum Home-Bildschirm“.",
    macSafari: "Wähle in der Menüleiste Ablage, dann „Zum Dock hinzufügen“.",
    close: "Verstanden",
  },
  zh: {
    action: "安装应用",
    title: "安装应用",
    what: "Play Board Games Online 会像应用一样在独立窗口中打开，没有浏览器地址栏。",
    ios: "轻点“共享”，然后选择“添加到主屏幕”。",
    macSafari: "在菜单栏中选择“文件”，然后选择“添加到程序坞”。",
    close: "知道了",
  },
  ja: {
    action: "アプリをインストール",
    title: "アプリをインストール",
    what: "Play Board Games Online がアプリのように、ブラウザのバーなしの専用ウインドウで開きます。",
    ios: "共有をタップし、「ホーム画面に追加」を選んでください。",
    macSafari: "メニューバーで「ファイル」を選び、「Dock に追加」を選んでください。",
    close: "OK",
  },
  ru: {
    action: "Установить приложение",
    title: "Установить приложение",
    what: "Play Board Games Online открывается в отдельном окне, как приложение, без панели браузера.",
    ios: "Нажмите «Поделиться», затем «На экран „Домой“».",
    macSafari: "В строке меню выберите «Файл», затем «Добавить в Dock».",
    close: "Понятно",
  },
  ar: {
    action: "تثبيت التطبيق",
    title: "تثبيت التطبيق",
    what: "يفتح Play Board Games Online في نافذته الخاصة، مثل التطبيق، دون شريط المتصفح.",
    ios: "اضغط على مشاركة، ثم «إضافة إلى الشاشة الرئيسية».",
    macSafari: "من شريط القوائم، اختر ملف، ثم «إضافة إلى Dock».",
    close: "حسنًا",
  },
  bn: {
    action: "অ্যাপ ইনস্টল করুন",
    title: "অ্যাপ ইনস্টল করুন",
    what: "Play Board Games Online একটি অ্যাপের মতো নিজস্ব উইন্ডোতে খোলে, ব্রাউজারের বার ছাড়াই।",
    ios: "শেয়ার চাপুন, তারপর “হোম স্ক্রিনে যোগ করুন”।",
    macSafari: "মেনু বারে ফাইল বেছে নিন, তারপর “Dock-এ যোগ করুন”।",
    close: "বুঝেছি",
  },
  hi: {
    action: "ऐप इंस्टॉल करें",
    title: "ऐप इंस्टॉल करें",
    what: "Play Board Games Online एक ऐप की तरह अपनी अलग विंडो में खुलता है, ब्राउज़र बार के बिना।",
    ios: "शेयर पर टैप करें, फिर “होम स्क्रीन में जोड़ें” चुनें।",
    macSafari: "मेनू बार में फ़ाइल चुनें, फिर “Dock में जोड़ें”।",
    close: "समझ गया",
  },
  pt: {
    action: "Instalar o app",
    title: "Instalar o app",
    what: "O Play Board Games Online abre em uma janela própria, como um app, sem a barra do navegador.",
    ios: "Toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
    macSafari: "Na barra de menus, escolha Arquivo e depois “Adicionar ao Dock”.",
    close: "Entendi",
  },
  ko: {
    action: "앱 설치",
    title: "앱 설치",
    what: "Play Board Games Online이 앱처럼 브라우저 막대 없이 별도의 창에서 열립니다.",
    ios: "공유를 탭한 다음 ‘홈 화면에 추가’를 선택하세요.",
    macSafari: "메뉴 막대에서 파일을 선택한 다음 ‘Dock에 추가’를 선택하세요.",
    close: "확인",
  },
}
