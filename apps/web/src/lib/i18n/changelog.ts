import type { SiteLocale } from "./locales"

// The changelog of the site (`/changelog`, `/fr/changelog`…): what changed for the players, one dated entry per update, the newest first, written in every language of the hub's pages. An entry is
// added at the top of `CHANGELOG`, with its words in all twelve languages (`changelog.test.ts` refuses one that lacks a language or whose lists differ in length). Only what a player sees: the
// gamemaster, the docs and the code's own changes stay out.

export type ChangelogEntryTexts = { title: string; intro: string; items: string[] }

export type ChangelogEntry = {
  /** The entry's anchor on the page, `#<id>`: stable once published, since links point at it. */
  id: string
  /** The day it went out, `YYYY-MM-DD`. */
  date: string
  texts: Record<SiteLocale, ChangelogEntryTexts>
}

/** The day of an entry, in the page's language ("15 December 2026", "15 décembre 2026", "2026年12月15日"). */
export const entryDay = (date: string, locale: SiteLocale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))

/** The words of the page itself. */
export const CHANGELOG_PAGE: Record<SiteLocale, { title: string; lead: string }> = {
  en: { title: "Changelog", lead: "What's new on Play Board Games Online: the new games, the features and the fixes, update after update." },
  fr: { title: "Nouveautés", lead: "Ce qui change sur Play Board Games Online : les nouveaux jeux, les nouvelles fonctions et les corrections, mise à jour après mise à jour." },
  es: { title: "Novedades", lead: "Lo nuevo en Play Board Games Online: los juegos nuevos, las funciones y las correcciones, actualización tras actualización." },
  de: { title: "Neuigkeiten", lead: "Was es Neues auf Play Board Games Online gibt: neue Spiele, Funktionen und Korrekturen, Update für Update." },
  zh: { title: "更新日志", lead: "Play Board Games Online 的最新动态：新游戏、新功能和修复，一次次更新都记录在这里。" },
  ja: { title: "更新履歴", lead: "Play Board Games Online の最新情報です。新しいゲーム、機能、修正をアップデートごとにお知らせします。" },
  ru: { title: "Что нового", lead: "Что нового на Play Board Games Online: новые игры, функции и исправления, обновление за обновлением." },
  ar: { title: "ما الجديد", lead: "الجديد في Play Board Games Online: الألعاب الجديدة والميزات والإصلاحات، تحديثًا بعد تحديث." },
  bn: { title: "নতুন কী", lead: "Play Board Games Online-এ নতুন কী: নতুন গেম, ফিচার আর সংশোধন, প্রতিটি আপডেটে।" },
  hi: { title: "नया क्या है", lead: "Play Board Games Online पर नया क्या है: नए गेम, नई सुविधाएँ और सुधार, हर अपडेट के साथ।" },
  pt: { title: "Novidades", lead: "O que há de novo no Play Board Games Online: jogos novos, recursos e correções, atualização após atualização." },
  ko: { title: "업데이트 소식", lead: "Play Board Games Online의 새로운 소식이에요. 새 게임, 기능, 수정 사항을 업데이트마다 알려 드려요." },
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: "2026-12-15-beta",
    date: "2026-12-15",
    texts: {
      en: {
        title: "The beta, three days in",
        intro: "Play Board Games Online is in beta: the 11 games are open and playable, and they get polished every day. Here is what changed from 13 to 15 December.",
        items: [
          "Every game now starts with a short opening ritual, and the end of a round and the end of a game are animated.",
          "A new end-of-game window, with the podium, the scores and the rematch in one place.",
          "Each table takes on the colours and the material of its game's box.",
          "Smoother, livelier movements for the cards, in every game.",
          "In Courtisans and Odin, you can drag your cards onto the table, or still just click them.",
          "Courtisans tells you what is left to place during your turn, and lights up the zones where the card you picked can go.",
          "Game aids you can switch off, in Settings › Helpers or in the game's menu: a card's power on hover, a peek at the discard pile, unplayable cards greyed out.",
          "Love Letter: pick a card, then play it in the middle and target a player directly; private looks show up in the middle of your screen.",
          "Games to come have a “Notify me when it's live” button, and the e-mails are set in Settings › Notifications.",
          "The cookie banner now floats over the page and no longer pushes anything around.",
        ],
      },
      fr: {
        title: "La bêta, trois jours plus tard",
        intro: "Play Board Games Online est en bêta : les 11 jeux sont ouverts et jouables, et ils sont peaufinés chaque jour. Voici ce qui a changé du 13 au 15 décembre.",
        items: [
          "Chaque partie commence par un petit rituel d'ouverture, et la fin d'une manche comme la fin d'une partie sont animées.",
          "Une nouvelle fenêtre de fin de partie, avec le podium, les scores et la revanche au même endroit.",
          "Chaque table prend les couleurs et la matière de la boîte de son jeu.",
          "Des mouvements de cartes plus fluides et plus vivants, dans tous les jeux.",
          "Dans Courtisans et Odin, tu peux glisser tes cartes sur la table, ou toujours simplement cliquer.",
          "Courtisans te dit ce qu'il te reste à poser pendant ton tour, et éclaire les zones où la carte choisie peut aller.",
          "Des aides de jeu que tu peux désactiver, dans Paramètres › Helpers ou dans le menu du jeu : le pouvoir d'une carte au survol, un coup d'œil à la défausse, les cartes injouables grisées.",
          "Love Letter : choisis une carte, puis joue-la au centre en visant directement un joueur ; ce que tu regardes en secret s'affiche au milieu de ton écran.",
          "Les jeux à venir ont un bouton « Préviens-moi quand il sort », et les e-mails se règlent dans Paramètres › Notifications.",
          "Le bandeau des cookies flotte désormais au-dessus de la page et ne décale plus rien.",
        ],
      },
      es: {
        title: "La beta, tres días después",
        intro: "Play Board Games Online está en beta: los 11 juegos están abiertos y se pueden jugar, y los pulimos cada día. Esto es lo que cambió del 13 al 15 de diciembre.",
        items: [
          "Cada partida empieza con un breve ritual de apertura, y el final de una ronda y el de una partida están animados.",
          "Una nueva ventana de fin de partida, con el podio, las puntuaciones y la revancha en un mismo lugar.",
          "Cada mesa adopta los colores y el material de la caja de su juego.",
          "Movimientos de cartas más fluidos y con más vida, en todos los juegos.",
          "En Courtisans y Odin puedes arrastrar tus cartas a la mesa, o seguir haciendo clic.",
          "Courtisans te dice lo que te queda por colocar en tu turno e ilumina las zonas donde puede ir la carta elegida.",
          "Ayudas de juego que puedes desactivar, en Ajustes › Helpers o en el menú del juego: el poder de una carta al pasar el cursor, un vistazo al descarte, las cartas que no se pueden jugar en gris.",
          "Love Letter: elige una carta y juégala en el centro apuntando directamente a un jugador; lo que miras en secreto aparece en el centro de tu pantalla.",
          "Los juegos que están por llegar tienen un botón «Avísame cuando salga», y los correos se ajustan en Ajustes › Notificaciones.",
          "El aviso de cookies ahora flota sobre la página y ya no desplaza nada.",
        ],
      },
      de: {
        title: "Die Beta, drei Tage später",
        intro: "Play Board Games Online ist in der Beta: Die 11 Spiele sind offen und spielbar, und sie werden jeden Tag verfeinert. Das hat sich vom 13. bis 15. Dezember geändert.",
        items: [
          "Jede Partie beginnt mit einem kurzen Eröffnungsritual, und das Ende einer Runde und einer Partie sind animiert.",
          "Ein neues Fenster am Spielende, mit Siegertreppchen, Punkten und Revanche an einem Ort.",
          "Jeder Tisch trägt die Farben und das Material der Schachtel seines Spiels.",
          "Flüssigere, lebendigere Kartenbewegungen in allen Spielen.",
          "In Courtisans und Odin kannst du deine Karten auf den Tisch ziehen oder weiterhin einfach klicken.",
          "Courtisans sagt dir, was du in deinem Zug noch legen musst, und hebt die Bereiche hervor, in die die gewählte Karte passt.",
          "Spielhilfen, die du abschalten kannst, unter Einstellungen › Helpers oder im Menü des Spiels: die Kraft einer Karte beim Darüberfahren, ein Blick auf den Ablagestapel, ausgegraute unspielbare Karten.",
          "Love Letter: Wähle eine Karte, spiel sie in der Mitte und ziele direkt auf einen Mitspieler; was du heimlich ansiehst, erscheint in der Mitte deines Bildschirms.",
          "Kommende Spiele haben einen Knopf „Benachrichtige mich zum Start“, und die E-Mails stellst du unter Einstellungen › Benachrichtigungen ein.",
          "Das Cookie-Banner schwebt jetzt über der Seite und verschiebt nichts mehr.",
        ],
      },
      zh: {
        title: "公测三天的变化",
        intro: "Play Board Games Online 正在公测中：11 款游戏均已开放可玩，并且每天都在打磨。以下是 12 月 13 日至 15 日的更新内容。",
        items: [
          "每局游戏都会以一段简短的开场仪式开始，一轮结束和整局结束时也有了动画。",
          "全新的终局窗口：领奖台、得分和再来一局都集中在一处。",
          "每张桌子都换上了所属游戏盒子的颜色和材质。",
          "所有游戏中的卡牌动作都更流畅、更生动。",
          "在 Courtisans 和 Odin 中，你可以把卡牌拖到桌上，也仍然可以直接点击。",
          "Courtisans 会提示你本回合还需放置什么，并点亮所选卡牌可以放入的区域。",
          "可以关闭的游戏辅助，位于「设置 › Helpers」或游戏菜单中：悬停查看卡牌能力、查看弃牌堆、将无法打出的卡牌置灰。",
          "Love Letter：先选一张牌，再在桌子中央打出并直接指定一名玩家；你私下查看的内容会显示在屏幕中央。",
          "即将推出的游戏有了「上线时通知我」按钮，邮件可在「设置 › 通知」中调整。",
          "Cookie 提示条现在浮在页面之上，不会再挤动任何内容。",
        ],
      },
      ja: {
        title: "ベータ開始から3日間",
        intro: "Play Board Games Online はベータ版です。11 のゲームが公開中で遊ぶことができ、毎日磨きをかけています。12 月 13 日から 15 日までの変更点をまとめました。",
        items: [
          "すべてのゲームが短いオープニングの演出で始まり、ラウンドの終わりとゲームの終わりにもアニメーションが付きました。",
          "新しいゲーム終了ウィンドウ。表彰台、スコア、再戦がひとつにまとまりました。",
          "各テーブルが、そのゲームの箱の色と質感になりました。",
          "すべてのゲームで、カードの動きがよりなめらかで生き生きとしました。",
          "Courtisans と Odin では、カードをテーブルへドラッグできます。これまでどおりクリックでも遊べます。",
          "Courtisans では、手番中に残りの配置を教えてくれ、選んだカードを置ける場所が光ります。",
          "オフにできるゲームの補助機能を、設定 › Helpers またはゲームのメニューに追加しました。カードにカーソルを合わせると能力を表示、捨て札の確認、出せないカードのグレー表示。",
          "Love Letter：カードを選んでから中央に出し、相手を直接指定できます。こっそり見た内容は画面の中央に表示されます。",
          "近日公開のゲームに「公開されたら通知」ボタンが付きました。メールは設定 › 通知で調整できます。",
          "Cookie のバナーはページの上に浮かぶようになり、何もずらさなくなりました。",
        ],
      },
      ru: {
        title: "Бета: первые три дня",
        intro: "Play Board Games Online в бете: все 11 игр открыты и доступны, и мы шлифуем их каждый день. Вот что изменилось с 13 по 15 декабря.",
        items: [
          "Каждая партия начинается с короткого вступительного ритуала, а конец раунда и конец партии теперь анимированы.",
          "Новое окно конца партии: пьедестал, очки и реванш в одном месте.",
          "Каждый стол теперь в цветах и фактуре коробки своей игры.",
          "Более плавные и живые движения карт во всех играх.",
          "В Courtisans и Odin карты можно перетаскивать на стол или, как и раньше, просто нажимать на них.",
          "Courtisans подсказывает, что ещё нужно выложить за ход, и подсвечивает зоны, куда можно положить выбранную карту.",
          "Игровые подсказки, которые можно отключить в «Настройки › Helpers» или в меню игры: свойство карты при наведении, просмотр сброса, серые карты, которые нельзя сыграть.",
          "Love Letter: выбери карту, сыграй её в центре и укажи игрока напрямую; то, что ты смотришь тайно, появляется в центре экрана.",
          "У будущих игр появилась кнопка «Сообщить о выходе», а письма настраиваются в «Настройки › Уведомления».",
          "Баннер cookie теперь парит над страницей и больше ничего не сдвигает.",
        ],
      },
      ar: {
        title: "النسخة التجريبية بعد ثلاثة أيام",
        intro: "Play Board Games Online في مرحلة تجريبية: الألعاب الـ11 مفتوحة وقابلة للعب، ونحسّنها كل يوم. إليك ما تغيّر من 13 إلى 15 ديسمبر.",
        items: [
          "تبدأ كل مباراة الآن بطقس افتتاحي قصير، ونهاية الجولة ونهاية المباراة صارتا متحركتين.",
          "نافذة جديدة لنهاية المباراة، فيها منصة الفائزين والنقاط وإعادة المباراة في مكان واحد.",
          "كل طاولة تأخذ ألوان علبة لعبتها وخامتها.",
          "حركات أوراق أكثر سلاسة وحيوية في كل الألعاب.",
          "في Courtisans وOdin يمكنك سحب أوراقك إلى الطاولة، أو مواصلة النقر عليها ببساطة.",
          "تخبرك Courtisans بما تبقى عليك وضعه في دورك، وتضيء المناطق التي يمكن أن تذهب إليها الورقة التي اخترتها.",
          "مساعدات لعب يمكنك إيقافها، من الإعدادات › Helpers أو من قائمة اللعبة: قدرة الورقة عند تمرير المؤشر، ونظرة على كومة المهملات، وتظليل الأوراق التي لا يمكن لعبها.",
          "Love Letter: اختر ورقة ثم العبها في الوسط واستهدف لاعبًا مباشرة؛ وما تنظر إليه سرًا يظهر في وسط شاشتك.",
          "للألعاب القادمة زر «أعلمني عند الإطلاق»، وتُضبط الرسائل من الإعدادات › الإشعارات.",
          "شريط ملفات تعريف الارتباط يطفو الآن فوق الصفحة ولم يعد يزيح أي شيء.",
        ],
      },
      bn: {
        title: "বেটার প্রথম তিন দিন",
        intro: "Play Board Games Online এখন বেটায় আছে: ১১টি গেমই খোলা আর খেলা যায়, আর প্রতিদিন সেগুলোকে আরও মসৃণ করা হচ্ছে। ১৩ থেকে ১৫ ডিসেম্বরের মধ্যে যা বদলেছে:",
        items: [
          "প্রতিটি খেলা এখন একটি ছোট্ট সূচনা-আচার দিয়ে শুরু হয়, আর রাউন্ড ও খেলার শেষ এখন অ্যানিমেটেড।",
          "খেলা শেষের নতুন উইন্ডো: পোডিয়াম, স্কোর আর রিম্যাচ এক জায়গায়।",
          "প্রতিটি টেবিল এখন তার গেমের বাক্সের রং আর উপকরণে সাজানো।",
          "সব গেমে কার্ডের নড়াচড়া আরও মসৃণ আর প্রাণবন্ত।",
          "Courtisans আর Odin-এ তুমি কার্ড টেনে টেবিলে রাখতে পারো, অথবা আগের মতো শুধু ক্লিকও করতে পারো।",
          "Courtisans তোমার চালে আর কী রাখা বাকি তা বলে দেয়, আর বেছে নেওয়া কার্ড যেখানে যেতে পারে সেই জায়গাগুলো আলোকিত করে।",
          "বন্ধ করা যায় এমন খেলার সহায়তা, সেটিংস › Helpers-এ বা গেমের মেনুতে: কার্ডের ওপর পয়েন্টার রাখলে তার ক্ষমতা, বাতিল স্তূপে এক নজর, খেলা যায় না এমন কার্ড ধূসর।",
          "Love Letter: একটি কার্ড বেছে নিয়ে মাঝখানে খেলো আর সরাসরি একজন খেলোয়াড়কে লক্ষ্য করো; গোপনে যা দেখো তা তোমার স্ক্রিনের মাঝখানে দেখা যায়।",
          "আসন্ন গেমগুলোতে এখন “চালু হলে জানিও” বোতাম আছে, আর ইমেইল ঠিক করা যায় সেটিংস › নোটিফিকেশনে।",
          "কুকি ব্যানার এখন পাতার ওপরে ভাসে, আর কিছুই সরিয়ে দেয় না।",
        ],
      },
      hi: {
        title: "बीटा के पहले तीन दिन",
        intro: "Play Board Games Online बीटा में है: सभी 11 गेम खुले हैं और खेले जा सकते हैं, और उन्हें हर दिन निखारा जा रहा है। 13 से 15 दिसंबर के बीच यह बदला:",
        items: [
          "हर गेम अब एक छोटी-सी शुरुआती रस्म से शुरू होता है, और राउंड का अंत और गेम का अंत अब एनिमेटेड हैं।",
          "गेम खत्म होने की नई विंडो, जिसमें पोडियम, स्कोर और दोबारा खेलने का विकल्प एक ही जगह हैं।",
          "हर टेबल अब अपने गेम के डिब्बे के रंगों और बनावट में है।",
          "सभी गेम में कार्ड की हलचल अब ज़्यादा सहज और जीवंत है।",
          "Courtisans और Odin में आप अपने कार्ड खींचकर टेबल पर रख सकते हैं, या पहले की तरह बस क्लिक कर सकते हैं।",
          "Courtisans आपकी बारी में बताता है कि अभी क्या रखना बाकी है, और चुने गए कार्ड के लिए सही जगहों को रोशन करता है।",
          "खेल की मदद जिसे आप बंद कर सकते हैं, सेटिंग्स › Helpers में या गेम के मेनू में: कार्ड पर पॉइंटर ले जाने पर उसकी शक्ति, डिस्कार्ड पाइल पर एक नज़र, न खेले जा सकने वाले कार्ड धूसर।",
          "Love Letter: एक कार्ड चुनें, फिर उसे बीच में खेलें और सीधे किसी खिलाड़ी को निशाना बनाएँ; जो आप छिपकर देखते हैं वह आपकी स्क्रीन के बीच में दिखता है।",
          "आने वाले गेम में अब “लाइव होने पर बताएँ” बटन है, और ईमेल सेटिंग्स › सूचनाएँ में तय होते हैं।",
          "कुकी बैनर अब पेज के ऊपर तैरता है और कुछ भी नहीं खिसकाता।",
        ],
      },
      pt: {
        title: "A beta, três dias depois",
        intro: "Play Board Games Online está em beta: os 11 jogos estão abertos e jogáveis, e são lapidados todos os dias. Veja o que mudou de 13 a 15 de dezembro.",
        items: [
          "Cada partida agora começa com um breve ritual de abertura, e o fim de uma rodada e o fim de uma partida são animados.",
          "Uma nova janela de fim de partida, com o pódio, as pontuações e a revanche no mesmo lugar.",
          "Cada mesa ganha as cores e o material da caixa do seu jogo.",
          "Movimentos das cartas mais suaves e cheios de vida, em todos os jogos.",
          "Em Courtisans e Odin, você pode arrastar suas cartas para a mesa, ou continuar só clicando.",
          "Courtisans mostra o que ainda falta colocar no seu turno e ilumina as zonas onde a carta escolhida pode ir.",
          "Ajudas de jogo que você pode desligar, em Configurações › Helpers ou no menu do jogo: o poder de uma carta ao passar o cursor, uma espiada no descarte, cartas que não podem ser jogadas em cinza.",
          "Love Letter: escolha uma carta e jogue-a no centro mirando diretamente em um jogador; o que você olha em segredo aparece no meio da sua tela.",
          "Os jogos que estão por vir têm um botão “Avise-me quando lançar”, e os e-mails são ajustados em Configurações › Notificações.",
          "O aviso de cookies agora flutua sobre a página e não empurra mais nada.",
        ],
      },
      ko: {
        title: "베타 3일째 소식",
        intro: "Play Board Games Online은 베타 중이에요. 11개 게임 모두 열려 있고 플레이할 수 있으며, 매일 다듬고 있어요. 12월 13일부터 15일까지 바뀐 점이에요.",
        items: [
          "모든 게임이 짧은 오프닝 연출로 시작하고, 라운드와 게임이 끝날 때도 애니메이션이 나와요.",
          "새로운 게임 종료 창: 시상대, 점수, 재대결이 한곳에 모였어요.",
          "테이블마다 그 게임 박스의 색과 질감을 입었어요.",
          "모든 게임에서 카드 움직임이 더 부드럽고 생동감 있어졌어요.",
          "Courtisans와 Odin에서는 카드를 테이블로 끌어다 놓을 수 있어요. 예전처럼 클릭해도 돼요.",
          "Courtisans가 내 차례에 남은 배치를 알려 주고, 고른 카드를 놓을 수 있는 구역을 밝혀 줘요.",
          "끌 수 있는 게임 도우미가 설정 › Helpers와 게임 메뉴에 생겼어요. 카드에 마우스를 올리면 능력 표시, 버린 카드 더미 엿보기, 낼 수 없는 카드 회색 처리.",
          "Love Letter: 카드를 고른 뒤 가운데에 내고 플레이어를 바로 지목해요. 몰래 본 내용은 화면 가운데에 나타나요.",
          "출시 예정 게임에 '출시되면 알려 주기' 버튼이 생겼고, 이메일은 설정 › 알림에서 조정할 수 있어요.",
          "쿠키 배너가 이제 페이지 위에 떠 있어서 아무것도 밀어내지 않아요.",
        ],
      },
    },
  },
]
