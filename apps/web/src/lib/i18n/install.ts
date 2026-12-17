import type { SiteLocale } from "./locales"

// The words of the offer to install the platform's web app (`@/components/install-app`): the footer's link, the account menu's row and the window that says how where the browser has no window of its own.

export type InstallTexts = {
  /** The footer's button and the account menu's row */
  action: string
  /** The footer's button on a Mac, on Windows and on a phone or a tablet (elsewhere it says `action`) */
  mac: string
  windows: string
  mobile: string
  /** The sentence over the footer's button */
  headline: string
  title: string
  /** What the app is, the first line of the window */
  what: string
  /** The steps on an iPhone or an iPad */
  ios: string
  /** The steps in Safari on a Mac */
  macSafari: string
  /** The steps anywhere else: a Chromium browser that has not offered its window (or installed it already), Firefox */
  other: string
  close: string
}

export const INSTALL_TEXTS: Record<SiteLocale, InstallTexts> = {
  en: {
    action: "Install the app",
    mac: "Download for Mac",
    windows: "Download for Windows",
    mobile: "Add to Home Screen",
    headline: "Available on Mac, Windows and mobile.",
    title: "Install the app",
    what: "Play Board Games Online opens in its own window, like an app, with no browser bar.",
    ios: "Tap Share, then “Add to Home Screen”.",
    macSafari: "In the menu bar, choose File, then “Add to Dock”.",
    other: "In Chrome or Edge, open the browser's menu and choose “Install Play Board Games Online”. In Safari on a Mac, choose File, then “Add to Dock”.",
    close: "Got it",
  },
  fr: {
    action: "Installer l'application",
    mac: "Télécharger pour Mac",
    windows: "Télécharger pour Windows",
    mobile: "Ajouter à l'écran d'accueil",
    headline: "Disponible sur Mac, Windows et mobile.",
    title: "Installer l'application",
    what: "Play Board Games Online s'ouvre dans sa propre fenêtre, comme une application, sans barre de navigateur.",
    ios: "Touche Partager, puis « Sur l'écran d'accueil ».",
    macSafari: "Dans la barre des menus, choisis Fichier, puis « Ajouter au Dock ».",
    other: "Dans Chrome ou Edge, ouvre le menu du navigateur et choisis « Installer Play Board Games Online ». Dans Safari sur Mac, choisis Fichier, puis « Ajouter au Dock ».",
    close: "Compris",
  },
  es: {
    action: "Instalar la aplicación",
    mac: "Descargar para Mac",
    windows: "Descargar para Windows",
    mobile: "Añadir a pantalla de inicio",
    headline: "Disponible en Mac, Windows y móvil.",
    title: "Instalar la aplicación",
    what: "Play Board Games Online se abre en su propia ventana, como una aplicación, sin la barra del navegador.",
    ios: "Toca Compartir y luego «Añadir a pantalla de inicio».",
    macSafari: "En la barra de menús, elige Archivo y luego «Añadir al Dock».",
    other: "En Chrome o Edge, abre el menú del navegador y elige «Instalar Play Board Games Online». En Safari en un Mac, elige Archivo y luego «Añadir al Dock».",
    close: "Entendido",
  },
  de: {
    action: "App installieren",
    mac: "Für Mac herunterladen",
    windows: "Für Windows herunterladen",
    mobile: "Zum Home-Bildschirm",
    headline: "Verfügbar für Mac, Windows und Mobilgeräte.",
    title: "App installieren",
    what: "Play Board Games Online öffnet sich wie eine App in einem eigenen Fenster, ohne Browserleiste.",
    ios: "Tippe auf Teilen, dann auf „Zum Home-Bildschirm“.",
    macSafari: "Wähle in der Menüleiste Ablage, dann „Zum Dock hinzufügen“.",
    other: "Öffne in Chrome oder Edge das Browsermenü und wähle „Play Board Games Online installieren“. Wähle in Safari auf dem Mac Ablage, dann „Zum Dock hinzufügen“.",
    close: "Verstanden",
  },
  zh: {
    action: "安装应用",
    mac: "下载 Mac 版",
    windows: "下载 Windows 版",
    mobile: "添加到主屏幕",
    headline: "支持 Mac、Windows 和移动设备。",
    title: "安装应用",
    what: "Play Board Games Online 会像应用一样在独立窗口中打开，没有浏览器地址栏。",
    ios: "轻点“共享”，然后选择“添加到主屏幕”。",
    macSafari: "在菜单栏中选择“文件”，然后选择“添加到程序坞”。",
    other: "在 Chrome 或 Edge 中，打开浏览器菜单并选择“安装 Play Board Games Online”。在 Mac 上的 Safari 中，选择“文件”，然后选择“添加到程序坞”。",
    close: "知道了",
  },
  ja: {
    action: "アプリをインストール",
    mac: "Mac 版をダウンロード",
    windows: "Windows 版をダウンロード",
    mobile: "ホーム画面に追加",
    headline: "Mac、Windows、モバイルで利用できます。",
    title: "アプリをインストール",
    what: "Play Board Games Online がアプリのように、ブラウザのバーなしの専用ウインドウで開きます。",
    ios: "共有をタップし、「ホーム画面に追加」を選んでください。",
    macSafari: "メニューバーで「ファイル」を選び、「Dock に追加」を選んでください。",
    other: "Chrome または Edge では、ブラウザのメニューを開いて「Play Board Games Online をインストール」を選んでください。Mac の Safari では「ファイル」から「Dock に追加」を選んでください。",
    close: "OK",
  },
  ru: {
    action: "Установить приложение",
    mac: "Скачать для Mac",
    windows: "Скачать для Windows",
    mobile: "На экран «Домой»",
    headline: "Доступно на Mac, Windows и мобильных устройствах.",
    title: "Установить приложение",
    what: "Play Board Games Online открывается в отдельном окне, как приложение, без панели браузера.",
    ios: "Нажмите «Поделиться», затем «На экран „Домой“».",
    macSafari: "В строке меню выберите «Файл», затем «Добавить в Dock».",
    other: "В Chrome или Edge откройте меню браузера и выберите «Установить Play Board Games Online». В Safari на Mac выберите «Файл», затем «Добавить в Dock».",
    close: "Понятно",
  },
  ar: {
    action: "تثبيت التطبيق",
    mac: "تنزيل لنظام Mac",
    windows: "تنزيل لنظام Windows",
    mobile: "إضافة إلى الشاشة الرئيسية",
    headline: "متاح على Mac وWindows والهاتف المحمول.",
    title: "تثبيت التطبيق",
    what: "يفتح Play Board Games Online في نافذته الخاصة، مثل التطبيق، دون شريط المتصفح.",
    ios: "اضغط على مشاركة، ثم «إضافة إلى الشاشة الرئيسية».",
    macSafari: "من شريط القوائم، اختر ملف، ثم «إضافة إلى Dock».",
    other: "في Chrome أو Edge، افتح قائمة المتصفح واختر «تثبيت Play Board Games Online». في Safari على Mac، اختر ملف، ثم «إضافة إلى Dock».",
    close: "حسنًا",
  },
  bn: {
    action: "অ্যাপ ইনস্টল করুন",
    mac: "Mac-এর জন্য ডাউনলোড করুন",
    windows: "Windows-এর জন্য ডাউনলোড করুন",
    mobile: "হোম স্ক্রিনে যোগ করুন",
    headline: "Mac, Windows ও মোবাইলে পাওয়া যায়।",
    title: "অ্যাপ ইনস্টল করুন",
    what: "Play Board Games Online একটি অ্যাপের মতো নিজস্ব উইন্ডোতে খোলে, ব্রাউজারের বার ছাড়াই।",
    ios: "শেয়ার চাপুন, তারপর “হোম স্ক্রিনে যোগ করুন”।",
    macSafari: "মেনু বারে ফাইল বেছে নিন, তারপর “Dock-এ যোগ করুন”।",
    other: "Chrome বা Edge-এ ব্রাউজারের মেনু খুলে «Play Board Games Online ইনস্টল করুন» বেছে নিন। Mac-এ Safari-তে ফাইল, তারপর «Dock-এ যোগ করুন» বেছে নিন।",
    close: "বুঝেছি",
  },
  hi: {
    action: "ऐप इंस्टॉल करें",
    mac: "Mac के लिए डाउनलोड करें",
    windows: "Windows के लिए डाउनलोड करें",
    mobile: "होम स्क्रीन पर जोड़ें",
    headline: "Mac, Windows और मोबाइल पर उपलब्ध।",
    title: "ऐप इंस्टॉल करें",
    what: "Play Board Games Online एक ऐप की तरह अपनी अलग विंडो में खुलता है, ब्राउज़र बार के बिना।",
    ios: "शेयर पर टैप करें, फिर “होम स्क्रीन में जोड़ें” चुनें।",
    macSafari: "मेनू बार में फ़ाइल चुनें, फिर “Dock में जोड़ें”।",
    other: "Chrome या Edge में ब्राउज़र का मेनू खोलें और «Play Board Games Online इंस्टॉल करें» चुनें। Mac पर Safari में फ़ाइल, फिर «Dock में जोड़ें» चुनें।",
    close: "समझ गया",
  },
  pt: {
    action: "Instalar o app",
    mac: "Baixar para Mac",
    windows: "Baixar para Windows",
    mobile: "Adicionar à tela de início",
    headline: "Disponível para Mac, Windows e celular.",
    title: "Instalar o app",
    what: "O Play Board Games Online abre em uma janela própria, como um app, sem a barra do navegador.",
    ios: "Toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
    macSafari: "Na barra de menus, escolha Arquivo e depois “Adicionar ao Dock”.",
    other: "No Chrome ou no Edge, abra o menu do navegador e escolha “Instalar Play Board Games Online”. No Safari em um Mac, escolha Arquivo e depois “Adicionar ao Dock”.",
    close: "Entendi",
  },
  ko: {
    action: "앱 설치",
    mac: "Mac용 다운로드",
    windows: "Windows용 다운로드",
    mobile: "홈 화면에 추가",
    headline: "Mac, Windows, 모바일에서 사용할 수 있습니다.",
    title: "앱 설치",
    what: "Play Board Games Online이 앱처럼 브라우저 막대 없이 별도의 창에서 열립니다.",
    ios: "공유를 탭한 다음 ‘홈 화면에 추가’를 선택하세요.",
    macSafari: "메뉴 막대에서 파일을 선택한 다음 ‘Dock에 추가’를 선택하세요.",
    other: "Chrome이나 Edge에서 브라우저 메뉴를 열고 “Play Board Games Online 설치”를 선택하세요. Mac의 Safari에서는 파일을 선택한 다음 “Dock에 추가”를 선택하세요.",
    close: "확인",
  },
}
