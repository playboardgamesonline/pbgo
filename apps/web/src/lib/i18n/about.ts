import type { SiteLocale } from "./locales"

// The words of the About page (`/about`, `/fr/about`…), in each language of the hub's pages. The owner's brief (2026-12-15, evening): four short paragraphs in the first person, centred, no heading.
// 1) a site made to play with one's friends when the same table is out of reach, the feeling of a real game night; 2) what he loves in Board Game Arena (rules handled, free, with friends or players from all over
// the world: keep that) and in Tabletop Simulator (the 3D, a real table), both names linked; 3) so a platform for his favourite games, kept simple (the browser, a link to share, no account, nothing to install);
// 4) a side project, not official, the games belong to their authors and publishers, and his goal is to work with them to make it official (a goal, never an agreement, and no "one day"). Never "there's just
// me". No word of the beta (the changelog says it).

export type AboutTexts = {
  /** The page's title, in the navbar's words. */
  title: string
  /** The page's description for the search engines (the page shows no line under its title). */
  lead: string
  /** The page itself: four short paragraphs. A name in brackets, `[Board Game Arena]`, is a link (`ABOUT_LINKS`). */
  paragraphs: string[]
  /** The button under the latest entries that leads to the whole changelog. */
  changelog: string
  publisher: { line: string; button: string }
}

/** Where a name in brackets of the paragraphs leads. */
export const ABOUT_LINKS: Record<string, string> = {
  "Board Game Arena": "https://boardgamearena.com",
  "Tabletop Simulator": "https://www.tabletopsimulator.com",
}

export const ABOUT_TEXTS: Record<SiteLocale, AboutTexts> = {
  en: {
    title: "About",
    lead: "Board games in 3D, in your browser, to play with your friends.",
    paragraphs: [
      "I made this site to play with my friends when we can't sit around the same table. I wanted to find the feeling of a real game night again: the cards in your hand, the table, and the “okay, one last game” at the end of the evening.",
      "What I love about [Board Game Arena] is that the rules are handled for you and that you can play for free with your friends, or with players from all over the world. What I love about [Tabletop Simulator] is the 3D and the feeling of sitting around a real table. I wanted both at once.",
      "So I built a platform to play my favourite games, and kept it simple. Everything happens in the browser: you share a link, your friends click it and you're all at the table. No account to create, nothing to install.",
      "It's a side project and it isn't official: the games belong to their authors and their publishers. My goal is to work with them to make it official.",
    ],
    changelog: "See all updates",
    publisher: { line: "Are you a publisher? I would love to hear from you.", button: "Get in touch" },
  },
  fr: {
    title: "À propos",
    lead: "Des jeux de société en 3D, dans ton navigateur, pour jouer avec tes amis.",
    paragraphs: [
      "J'ai fait ce site pour jouer avec mes amis quand on ne peut pas s'asseoir autour de la même table. Je voulais retrouver la sensation d'une vraie soirée jeux : les cartes en main, la table, et le « allez, une dernière » de fin de soirée.",
      "Ce que j'aime dans [Board Game Arena], c'est que les règles sont gérées pour toi et qu'on peut jouer gratuitement avec ses amis, ou avec des joueurs du monde entier. Ce que j'aime dans [Tabletop Simulator], c'est la 3D et l'impression d'être autour d'une vraie table. Je voulais les deux à la fois.",
      "Alors j'ai créé une plateforme pour jouer à mes jeux préférés, en gardant les choses simples. Tout se passe dans le navigateur : tu partages un lien, tes amis cliquent dessus et vous voilà à table. Pas de compte à créer, rien à installer.",
      "C'est un side project, et il n'est pas officiel : les jeux appartiennent à leurs auteurs et à leurs éditeurs. Mon but, c'est de travailler avec eux pour le rendre officiel.",
    ],
    changelog: "Voir toutes les nouveautés",
    publisher: { line: "Tu travailles chez un éditeur ? J'adorerais avoir de tes nouvelles.", button: "Me contacter" },
  },
  es: {
    title: "Acerca de",
    lead: "Juegos de mesa en 3D, en tu navegador, para jugar con tus amigos.",
    paragraphs: [
      "Hice este sitio para jugar con mis amigos cuando no podemos sentarnos alrededor de la misma mesa. Quería recuperar la sensación de una noche de juegos de verdad: las cartas en la mano, la mesa y el «venga, la última» al final de la noche.",
      "Lo que me gusta de [Board Game Arena] es que las reglas se gestionan solas y que puedes jugar gratis con tus amigos, o con jugadores de todo el mundo. Lo que me gusta de [Tabletop Simulator] es el 3D y la sensación de estar alrededor de una mesa de verdad. Quería las dos cosas a la vez.",
      "Así que creé una plataforma para jugar a mis juegos favoritos, y la mantuve sencilla. Todo pasa en el navegador: compartes un enlace, tus amigos hacen clic y ya estáis en la mesa. Sin cuenta que crear, nada que instalar.",
      "Es un proyecto personal y no es oficial: los juegos pertenecen a sus autores y a sus editoriales. Mi objetivo es trabajar con ellos para hacerlo oficial.",
    ],
    changelog: "Ver todas las novedades",
    publisher: { line: "¿Trabajas en una editorial? Me encantaría saber de ti.", button: "Escríbeme" },
  },
  de: {
    title: "Über uns",
    lead: "Brettspiele in 3D, im Browser, um mit deinen Freunden zu spielen.",
    paragraphs: [
      "Ich habe diese Seite gemacht, um mit meinen Freunden zu spielen, wenn wir nicht am selben Tisch sitzen können. Ich wollte das Gefühl eines echten Spieleabends wiederfinden: die Karten in der Hand, den Tisch und das „komm, noch eine Runde“ am Ende des Abends.",
      "Was ich an [Board Game Arena] mag: Die Regeln laufen von selbst, und du kannst kostenlos mit deinen Freunden spielen oder mit Leuten aus aller Welt. Was ich an [Tabletop Simulator] mag: das 3D und das Gefühl, an einem echten Tisch zu sitzen. Ich wollte beides zugleich.",
      "Also habe ich eine Plattform für meine Lieblingsspiele gebaut und sie einfach gehalten. Alles läuft im Browser: Du teilst einen Link, deine Freunde klicken darauf und ihr sitzt am Tisch. Kein Konto, nichts zu installieren.",
      "Es ist ein Nebenprojekt und nicht offiziell: Die Spiele gehören ihren Autorinnen, Autoren und Verlagen. Mein Ziel ist es, mit ihnen zusammenzuarbeiten, um es offiziell zu machen.",
    ],
    changelog: "Alle Neuigkeiten ansehen",
    publisher: { line: "Arbeitest du bei einem Verlag? Ich freue mich, von dir zu hören.", button: "Schreib mir" },
  },
  zh: {
    title: "关于",
    lead: "在浏览器里玩 3D 桌游，和朋友一起。",
    paragraphs: [
      "我做这个网站，是为了在没法围坐同一张桌子时也能和朋友们一起玩。我想找回真正桌游之夜的感觉：手里的牌、眼前的桌子，还有散场前那句“再来最后一局”。",
      "我喜欢 [Board Game Arena]，因为规则由系统替你处理，还可以免费和朋友、或和世界各地的玩家一起玩。我喜欢 [Tabletop Simulator]，因为它的 3D 和围坐在真实桌边的感觉。我想要两者兼得。",
      "于是我做了一个平台来玩我最喜欢的游戏，并让它保持简单。一切都在浏览器里：分享一个链接，朋友点开，大家就围坐到了桌边。无需注册账号，也无需安装任何东西。",
      "这是一个业余项目，并非官方：游戏归其作者和出版商所有。我的目标是与他们合作，让它成为官方项目。",
    ],
    changelog: "查看全部更新",
    publisher: { line: "你在出版商工作吗？很期待收到你的消息。", button: "联系我" },
  },
  ja: {
    title: "このサイトについて",
    lead: "ブラウザで遊べる 3D のボードゲーム。友だちと一緒に。",
    paragraphs: [
      "このサイトは、同じテーブルを囲めないときにも友だちと遊ぶために作りました。手にしたカード、テーブル、そして夜の終わりの「じゃあ、あと一回だけ」。本物のゲーム会の感覚を取り戻したかったんです。",
      "[Board Game Arena] の好きなところは、ルールを任せられて、友だちや世界中のプレイヤーと無料で遊べること。[Tabletop Simulator] の好きなところは、3D と本物のテーブルを囲んでいる感覚。その両方が欲しかったんです。",
      "そこで、好きなゲームを遊ぶためのプラットフォームを、シンプルさを大切にして作りました。すべてブラウザの中で完結します。リンクを共有して、友だちがクリックすれば、みんなでテーブルを囲めます。アカウント作成もインストールもいりません。",
      "これは個人のサイドプロジェクトで、公式のものではありません。ゲームはそれぞれの作者と出版社のものです。彼らと協力して公式にすることが、私の目標です。",
    ],
    changelog: "すべての更新を見る",
    publisher: { line: "出版社の方ですか？ご連絡をお待ちしています。", button: "連絡する" },
  },
  ru: {
    title: "О проекте",
    lead: "Настольные игры в 3D, прямо в браузере, чтобы играть с друзьями.",
    paragraphs: [
      "Я сделал этот сайт, чтобы играть с друзьями, когда мы не можем собраться за одним столом. Мне хотелось вернуть ощущение настоящего игрового вечера: карты в руке, стол и «ну, последнюю партию» в конце вечера.",
      "В [Board Game Arena] я люблю то, что правила соблюдаются за тебя и можно бесплатно играть с друзьями или с игроками со всего мира. В [Tabletop Simulator] я люблю 3D и ощущение, что сидишь за настоящим столом. Мне хотелось и того, и другого сразу.",
      "Поэтому я создал платформу для своих любимых игр и оставил её простой. Всё происходит в браузере: ты делишься ссылкой, друзья по ней переходят — и вы уже за столом. Без регистрации и без установки.",
      "Это личный проект, и он неофициальный: игры принадлежат их авторам и издателям. Моя цель — работать с ними, чтобы сделать его официальным.",
    ],
    changelog: "Все новости",
    publisher: { line: "Ты работаешь в издательстве? Буду рад весточке.", button: "Написать мне" },
  },
  ar: {
    title: "من نحن",
    lead: "ألعاب طاولة ثلاثية الأبعاد، في متصفحك، لتلعبها مع أصدقائك.",
    paragraphs: [
      "صنعت هذا الموقع لألعب مع أصدقائي حين لا نستطيع الجلوس حول الطاولة نفسها. أردت أن أستعيد إحساس سهرة ألعاب حقيقية: الأوراق في اليد، والطاولة، و«هيا، جولة أخيرة» في آخر السهرة.",
      "ما أحبه في [Board Game Arena] أن القواعد تُدار عنك وأنك تستطيع اللعب مجانًا مع أصدقائك، أو مع لاعبين من كل أنحاء العالم. وما أحبه في [Tabletop Simulator] هو الأبعاد الثلاثية والإحساس بالجلوس حول طاولة حقيقية. أردت الاثنين معًا.",
      "لذلك أنشأت منصة لألعب ألعابي المفضلة، وأبقيتها بسيطة. كل شيء يجري في المتصفح: تشارك رابطًا، ينقر عليه أصدقاؤك، وها أنتم حول الطاولة. بلا حساب تنشئه، ولا شيء تثبّته.",
      "إنه مشروع جانبي وليس رسميًا: الألعاب ملك لمؤلفيها وناشريها. هدفي أن أعمل معهم لأجعله رسميًا.",
    ],
    changelog: "عرض كل الجديد",
    publisher: { line: "هل تعمل لدى ناشر؟ يسعدني أن أسمع منك.", button: "راسلني" },
  },
  bn: {
    title: "পরিচিতি",
    lead: "ব্রাউজারেই থ্রিডি বোর্ড গেম, বন্ধুদের সঙ্গে খেলার জন্য।",
    paragraphs: [
      "এই সাইটটা বানিয়েছি বন্ধুদের সঙ্গে খেলার জন্য, যখন আমরা একই টেবিলে বসতে পারি না। সত্যিকারের গেম-সন্ধ্যার অনুভূতিটা ফিরে পেতে চেয়েছিলাম: হাতে কার্ড, সামনে টেবিল, আর রাতের শেষে “চলো, শেষ একটা”।",
      "[Board Game Arena]-এ আমার ভালো লাগে যে নিয়ম খেলাই সামলে নেয়, আর বন্ধুদের সঙ্গে বা সারা পৃথিবীর খেলোয়াড়দের সঙ্গে বিনামূল্যে খেলা যায়। [Tabletop Simulator]-এ ভালো লাগে এর 3D আর সত্যিকারের টেবিল ঘিরে বসার অনুভূতি। আমি দুটোই একসঙ্গে চেয়েছিলাম।",
      "তাই প্রিয় গেমগুলো খেলার জন্য একটা প্ল্যাটফর্ম বানালাম, সবকিছু সহজ রেখে। সবকিছু ব্রাউজারেই: একটা লিংক শেয়ার করো, বন্ধুরা ক্লিক করলেই সবাই টেবিলে। কোনো অ্যাকাউন্ট খুলতে হবে না, কিছু ইনস্টলও করতে হবে না।",
      "এটা একটা সাইড প্রজেক্ট, আর এটা অফিসিয়াল নয়: গেমগুলো তাদের লেখক ও প্রকাশকদের। আমার লক্ষ্য তাদের সঙ্গে কাজ করে এটাকে অফিসিয়াল করা।",
    ],
    changelog: "সব নতুন কী দেখো",
    publisher: { line: "তুমি কি কোনো প্রকাশকের সঙ্গে কাজ করো? তোমার কাছ থেকে শুনতে পেলে খুশি হব।", button: "যোগাযোগ করো" },
  },
  hi: {
    title: "परिचय",
    lead: "आपके ब्राउज़र में 3D बोर्ड गेम, दोस्तों के साथ खेलने के लिए।",
    paragraphs: [
      "मैंने यह साइट अपने दोस्तों के साथ खेलने के लिए बनाई, जब हम एक ही टेबल के चारों ओर नहीं बैठ पाते। मैं असली गेम-नाइट का एहसास फिर से पाना चाहता था: हाथ में कार्ड, सामने टेबल, और रात के आख़िर में “चलो, बस एक आख़िरी”।",
      "[Board Game Arena] में मुझे यह पसंद है कि नियम खेल ख़ुद संभालता है और आप दोस्तों के साथ, या दुनिया भर के खिलाड़ियों के साथ मुफ़्त खेल सकते हैं। [Tabletop Simulator] में मुझे उसका 3D और असली टेबल के चारों ओर बैठने का एहसास पसंद है। मैं दोनों एक साथ चाहता था।",
      "इसलिए मैंने अपने पसंदीदा गेम खेलने के लिए एक प्लेटफ़ॉर्म बनाया, और उसे सरल रखा। सब कुछ ब्राउज़र में होता है: आप एक लिंक शेयर करते हैं, दोस्त उस पर क्लिक करते हैं और सब टेबल पर। न अकाउंट बनाना, न कुछ इंस्टॉल करना।",
      "यह एक साइड प्रोजेक्ट है और आधिकारिक नहीं है: गेम उनके लेखकों और प्रकाशकों के हैं। मेरा लक्ष्य उनके साथ मिलकर इसे आधिकारिक बनाना है।",
    ],
    changelog: "सभी अपडेट देखें",
    publisher: { line: "क्या आप किसी प्रकाशक के साथ काम करते हैं? आपसे सुनकर बहुत ख़ुशी होगी।", button: "संपर्क करें" },
  },
  pt: {
    title: "Sobre",
    lead: "Jogos de tabuleiro em 3D, no seu navegador, para jogar com seus amigos.",
    paragraphs: [
      "Fiz este site para jogar com meus amigos quando não dá para sentar em volta da mesma mesa. Eu queria reencontrar a sensação de uma noite de jogos de verdade: as cartas na mão, a mesa e o “vai, só mais uma” no fim da noite.",
      "O que eu adoro no [Board Game Arena] é que as regras são cuidadas por você e dá para jogar de graça com seus amigos, ou com jogadores do mundo todo. O que eu adoro no [Tabletop Simulator] é o 3D e a sensação de estar em volta de uma mesa de verdade. Eu queria os dois ao mesmo tempo.",
      "Então criei uma plataforma para jogar meus jogos favoritos, e mantive tudo simples. Tudo acontece no navegador: você compartilha um link, seus amigos clicam e pronto, todos à mesa. Sem conta para criar, nada para instalar.",
      "É um projeto pessoal e não é oficial: os jogos pertencem aos seus autores e editoras. Meu objetivo é trabalhar com eles para torná-lo oficial.",
    ],
    changelog: "Ver todas as novidades",
    publisher: { line: "Você trabalha em uma editora? Vou adorar ter notícias suas.", button: "Fale comigo" },
  },
  ko: {
    title: "소개",
    lead: "브라우저에서 즐기는 3D 보드게임, 친구들과 함께.",
    paragraphs: [
      "같은 테이블에 둘러앉을 수 없을 때도 친구들과 함께 놀려고 이 사이트를 만들었어요. 손에 든 카드, 테이블, 그리고 밤이 끝나갈 때의 \"딱 한 판만 더\". 진짜 게임의 밤 그 느낌을 되찾고 싶었어요.",
      "[Board Game Arena]에서 좋아하는 점은 규칙을 알아서 처리해 주고, 친구들이나 전 세계 플레이어들과 무료로 즐길 수 있다는 거예요. [Tabletop Simulator]에서 좋아하는 점은 3D와 진짜 테이블에 둘러앉은 느낌이에요. 저는 두 가지를 다 원했어요.",
      "그래서 좋아하는 게임을 즐기는 플랫폼을 만들었고, 간단하게 유지했어요. 모든 게 브라우저 안에서 이뤄져요. 링크를 공유하고 친구들이 누르면 다 함께 테이블에 앉게 돼요. 계정도, 설치도 필요 없어요.",
      "개인 사이드 프로젝트이고 공식 사이트는 아니에요. 게임은 각 작가와 출판사의 것이에요. 그들과 함께 일하며 공식으로 만드는 것이 제 목표예요.",
    ],
    changelog: "모든 소식 보기",
    publisher: { line: "출판사에서 일하고 계신가요? 연락 주시면 정말 기쁠 거예요.", button: "연락하기" },
  },
}
