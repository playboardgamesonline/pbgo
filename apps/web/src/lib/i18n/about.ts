import type { SiteLocale } from "./locales"

// The words of the About page (`/about`, `/fr/about`…), in each language of the hub's pages. The owner's brief (2026-12-15, evening): three short paragraphs in the first person, centred, no heading.
// 1) a site made to play with one's friends when the same table is out of reach, the feeling of a real game night; 2) a place that brings together what he loves in Board Game Arena (rules handled, free, with friends or people
// from all over the world) and in Tabletop Simulator (the 3D, a real table; never "from BGA I wanted…"), so a platform for his favourite games, with the simplicity of the browser and a shared link (no account, nothing to install);
// 3) a side project, not official, the games belong to their authors and publishers, and he would love to make it official with them (a wish, never an agreement, and no "one day"). Never "there's just
// me". No word of the beta (the changelog says it).

export type AboutTexts = {
  /** The page's title, in the navbar's words. */
  title: string
  /** The page's description for the search engines (the page shows no line under its title). */
  lead: string
  /** The page itself: three short paragraphs. */
  paragraphs: string[]
  /** The button under the latest entries that leads to the whole changelog. */
  changelog: string
  publisher: { line: string; button: string }
}

export const ABOUT_TEXTS: Record<SiteLocale, AboutTexts> = {
  en: {
    title: "About",
    lead: "Board games in 3D, in your browser, to play with your friends.",
    paragraphs: [
      "I made this site to play with my friends when we can't sit around the same table. I wanted to find the feeling of a real game night again: the cards in your hand, the table, and the “okay, one last game” at the end of the evening.",
      "I wanted a place that brings together what I love about Board Game Arena, the rules handled for you and free games with your friends or people from all over the world, and what I love about Tabletop Simulator, the 3D and the atmosphere of a real table. So I built a platform to play my favourite games, with the simplicity I was looking for: everything happens in the browser, you share a link and your friends join in, no account to create, nothing to install.",
      "It's a side project and it isn't official: the games belong to their authors and their publishers, and I'd love to make it official with them.",
    ],
    changelog: "See all updates",
    publisher: { line: "Are you a publisher? I would love to hear from you.", button: "Get in touch" },
  },
  fr: {
    title: "À propos",
    lead: "Des jeux de société en 3D, dans ton navigateur, pour jouer avec tes amis.",
    paragraphs: [
      "J'ai fait ce site pour jouer avec mes amis quand on ne peut pas s'asseoir autour de la même table. Je voulais retrouver la sensation d'une vraie soirée jeux : les cartes en main, la table, et le « allez, une dernière » de fin de soirée.",
      "Je voulais un endroit qui réunisse ce que j'aime dans Board Game Arena, les règles gérées pour toi et des parties gratuites avec tes amis ou des joueurs du monde entier, et ce que j'aime dans Tabletop Simulator, la 3D et l'ambiance d'une vraie table. Alors j'ai créé une plateforme pour jouer à mes jeux préférés, avec la simplicité que je cherchais : tout se passe dans le navigateur, tu partages un lien et tes amis te rejoignent, sans créer de compte ni rien installer.",
      "C'est un side project, et il n'est pas officiel : les jeux appartiennent à leurs auteurs et à leurs éditeurs, et j'aimerais beaucoup le rendre officiel avec eux.",
    ],
    changelog: "Voir toutes les nouveautés",
    publisher: { line: "Tu travailles chez un éditeur ? J'adorerais avoir de tes nouvelles.", button: "Me contacter" },
  },
  es: {
    title: "Acerca de",
    lead: "Juegos de mesa en 3D, en tu navegador, para jugar con tus amigos.",
    paragraphs: [
      "Hice este sitio para jugar con mis amigos cuando no podemos sentarnos alrededor de la misma mesa. Quería recuperar la sensación de una noche de juegos de verdad: las cartas en la mano, la mesa y el «venga, la última» al final de la noche.",
      "Quería un lugar que reuniera lo que me gusta de Board Game Arena, las reglas que se gestionan solas y las partidas gratis con tus amigos o con gente de todo el mundo, y lo que me gusta de Tabletop Simulator, el 3D y el ambiente de una mesa de verdad. Así que creé una plataforma para jugar a mis juegos favoritos, con la sencillez que buscaba: todo pasa en el navegador, compartes un enlace y tus amigos se unen, sin crear una cuenta ni instalar nada.",
      "Es un proyecto personal y no es oficial: los juegos pertenecen a sus autores y a sus editoriales, y me encantaría hacerlo oficial con ellos.",
    ],
    changelog: "Ver todas las novedades",
    publisher: { line: "¿Trabajas en una editorial? Me encantaría saber de ti.", button: "Escríbeme" },
  },
  de: {
    title: "Über uns",
    lead: "Brettspiele in 3D, im Browser, um mit deinen Freunden zu spielen.",
    paragraphs: [
      "Ich habe diese Seite gemacht, um mit meinen Freunden zu spielen, wenn wir nicht am selben Tisch sitzen können. Ich wollte das Gefühl eines echten Spieleabends wiederfinden: die Karten in der Hand, den Tisch und das „komm, noch eine Runde“ am Ende des Abends.",
      "Ich wollte einen Ort, der vereint, was ich an Board Game Arena mag, die Regeln, um die du dich nicht kümmern musst, und kostenlose Partien mit deinen Freunden oder Leuten aus aller Welt, und was ich an Tabletop Simulator mag, das 3D und die Stimmung eines echten Tisches. Also habe ich eine Plattform gebaut, um meine Lieblingsspiele zu spielen, mit der Einfachheit, die ich gesucht habe: Alles läuft im Browser, du teilst einen Link und deine Freunde sind dabei, ohne Konto und ohne etwas zu installieren.",
      "Es ist ein Nebenprojekt und nicht offiziell: Die Spiele gehören ihren Autorinnen, Autoren und Verlagen, und ich würde es sehr gern gemeinsam mit ihnen offiziell machen.",
    ],
    changelog: "Alle Neuigkeiten ansehen",
    publisher: { line: "Arbeitest du bei einem Verlag? Ich freue mich, von dir zu hören.", button: "Schreib mir" },
  },
  zh: {
    title: "关于",
    lead: "在浏览器里玩 3D 桌游，和朋友一起。",
    paragraphs: [
      "我做这个网站，是为了在没法围坐同一张桌子时也能和朋友们一起玩。我想找回真正桌游之夜的感觉：手里的牌、眼前的桌子，还有散场前那句“再来最后一局”。",
      "我想要一个地方，把我喜欢的 Board Game Arena 的优点（规则由系统替你处理，可以免费和朋友或世界各地的玩家对局）和我喜欢的 Tabletop Simulator 的优点（3D 和真实桌面的氛围）结合在一起。于是我做了一个平台，用来玩我最喜欢的游戏，并带上我一直想要的简单：一切都在浏览器里进行，分享一个链接，朋友就能加入，无需注册账号，也无需安装任何东西。",
      "这是一个业余项目，并非官方：游戏归其作者和出版商所有，我非常希望能与他们一起让它成为官方项目。",
    ],
    changelog: "查看全部更新",
    publisher: { line: "你在出版商工作吗？很期待收到你的消息。", button: "联系我" },
  },
  ja: {
    title: "このサイトについて",
    lead: "ブラウザで遊べる 3D のボードゲーム。友だちと一緒に。",
    paragraphs: [
      "このサイトは、同じテーブルを囲めないときにも友だちと遊ぶために作りました。手にしたカード、テーブル、そして夜の終わりの「じゃあ、あと一回だけ」。本物のゲーム会の感覚を取り戻したかったんです。",
      "Board Game Arena の好きなところ（ルールを任せられること、友だちや世界中の人と無料で遊べること）と、Tabletop Simulator の好きなところ（3D と本物のテーブルの雰囲気）を、ひとつにまとめた場所が欲しかったんです。そこで、好きなゲームを遊ぶためのプラットフォームを作りました。求めていたシンプルさもそのままに、すべてブラウザの中で完結し、リンクを共有すれば友だちが参加できます。アカウント作成もインストールもいりません。",
      "これは個人のサイドプロジェクトで、公式のものではありません。ゲームはそれぞれの作者と出版社のものです。彼らと一緒に公式にできたら、とても嬉しいです。",
    ],
    changelog: "すべての更新を見る",
    publisher: { line: "出版社の方ですか？ご連絡をお待ちしています。", button: "連絡する" },
  },
  ru: {
    title: "О проекте",
    lead: "Настольные игры в 3D, прямо в браузере, чтобы играть с друзьями.",
    paragraphs: [
      "Я сделал этот сайт, чтобы играть с друзьями, когда мы не можем собраться за одним столом. Мне хотелось вернуть ощущение настоящего игрового вечера: карты в руке, стол и «ну, последнюю партию» в конце вечера.",
      "Мне хотелось места, где соединится то, что я люблю в Board Game Arena — правила, которые соблюдаются за тебя, и бесплатные партии с друзьями или людьми со всего мира, — и то, что я люблю в Tabletop Simulator — 3D и атмосферу настоящего стола. Поэтому я создал платформу, чтобы играть в свои любимые игры, с той простотой, которую искал: всё происходит в браузере, ты делишься ссылкой, и друзья присоединяются, без регистрации и без установки.",
      "Это личный проект, и он неофициальный: игры принадлежат их авторам и издателям, и мне бы очень хотелось сделать его официальным вместе с ними.",
    ],
    changelog: "Все новости",
    publisher: { line: "Ты работаешь в издательстве? Буду рад весточке.", button: "Написать мне" },
  },
  ar: {
    title: "من نحن",
    lead: "ألعاب طاولة ثلاثية الأبعاد، في متصفحك، لتلعبها مع أصدقائك.",
    paragraphs: [
      "صنعت هذا الموقع لألعب مع أصدقائي حين لا نستطيع الجلوس حول الطاولة نفسها. أردت أن أستعيد إحساس سهرة ألعاب حقيقية: الأوراق في اليد، والطاولة، و«هيا، جولة أخيرة» في آخر السهرة.",
      "أردت مكانًا يجمع ما أحبه في Board Game Arena، القواعد التي تتولاها اللعبة عنك والمباريات المجانية مع أصدقائك أو مع أشخاص من كل أنحاء العالم، وما أحبه في Tabletop Simulator، الأبعاد الثلاثية وأجواء طاولة حقيقية. لذلك أنشأت منصة لألعب ألعابي المفضلة، بالبساطة التي كنت أبحث عنها: كل شيء يجري في المتصفح، تشارك رابطًا فينضم أصدقاؤك، بلا إنشاء حساب ولا تثبيت أي شيء.",
      "إنه مشروع جانبي وليس رسميًا: الألعاب ملك لمؤلفيها وناشريها، وأتمنى كثيرًا أن أجعله رسميًا معهم.",
    ],
    changelog: "عرض كل الجديد",
    publisher: { line: "هل تعمل لدى ناشر؟ يسعدني أن أسمع منك.", button: "راسلني" },
  },
  bn: {
    title: "পরিচিতি",
    lead: "ব্রাউজারেই থ্রিডি বোর্ড গেম, বন্ধুদের সঙ্গে খেলার জন্য।",
    paragraphs: [
      "এই সাইটটা বানিয়েছি বন্ধুদের সঙ্গে খেলার জন্য, যখন আমরা একই টেবিলে বসতে পারি না। সত্যিকারের গেম-সন্ধ্যার অনুভূতিটা ফিরে পেতে চেয়েছিলাম: হাতে কার্ড, সামনে টেবিল, আর রাতের শেষে “চলো, শেষ একটা”।",
      "আমি এমন একটা জায়গা চেয়েছিলাম যেখানে Board Game Arena-র যা ভালোবাসি, অর্থাৎ নিয়ম খেলাই সামলে নেয় আর বন্ধুদের বা সারা পৃথিবীর মানুষের সঙ্গে বিনামূল্যে খেলা, আর Tabletop Simulator-এর যা ভালোবাসি, অর্থাৎ 3D আর সত্যিকারের টেবিলের আবহ, সব একসঙ্গে থাকবে। তাই প্রিয় গেমগুলো খেলার জন্য একটা প্ল্যাটফর্ম বানালাম, যে সরলতা খুঁজছিলাম তা নিয়ে: সবকিছু ব্রাউজারেই, একটা লিংক শেয়ার করো আর বন্ধুরা যোগ দেবে, কোনো অ্যাকাউন্ট খুলতে হবে না, কিছু ইনস্টলও করতে হবে না।",
      "এটা একটা সাইড প্রজেক্ট, আর এটা অফিসিয়াল নয়: গেমগুলো তাদের লেখক ও প্রকাশকদের, আর তাদের সঙ্গে মিলে এটাকে অফিসিয়াল করতে পারলে খুব ভালো লাগবে।",
    ],
    changelog: "সব নতুন কী দেখো",
    publisher: { line: "তুমি কি কোনো প্রকাশকের সঙ্গে কাজ করো? তোমার কাছ থেকে শুনতে পেলে খুশি হব।", button: "যোগাযোগ করো" },
  },
  hi: {
    title: "परिचय",
    lead: "आपके ब्राउज़र में 3D बोर्ड गेम, दोस्तों के साथ खेलने के लिए।",
    paragraphs: [
      "मैंने यह साइट अपने दोस्तों के साथ खेलने के लिए बनाई, जब हम एक ही टेबल के चारों ओर नहीं बैठ पाते। मैं असली गेम-नाइट का एहसास फिर से पाना चाहता था: हाथ में कार्ड, सामने टेबल, और रात के आख़िर में “चलो, बस एक आख़िरी”।",
      "मैं एक ऐसी जगह चाहता था जहाँ Board Game Arena की मेरी पसंदीदा बातें, यानी नियम खेल ख़ुद संभाले और दोस्तों या दुनिया भर के लोगों के साथ मुफ़्त गेम, और Tabletop Simulator की मेरी पसंदीदा बातें, यानी 3D और असली टेबल का माहौल, एक साथ मिलें। इसलिए मैंने अपने पसंदीदा गेम खेलने के लिए एक प्लेटफ़ॉर्म बनाया, उसी सादगी के साथ जिसकी मुझे तलाश थी: सब कुछ ब्राउज़र में होता है, आप एक लिंक शेयर करते हैं और दोस्त जुड़ जाते हैं, न अकाउंट बनाना, न कुछ इंस्टॉल करना।",
      "यह एक साइड प्रोजेक्ट है और आधिकारिक नहीं है: गेम उनके लेखकों और प्रकाशकों के हैं, और मुझे उनके साथ मिलकर इसे आधिकारिक बनाना बहुत अच्छा लगेगा।",
    ],
    changelog: "सभी अपडेट देखें",
    publisher: { line: "क्या आप किसी प्रकाशक के साथ काम करते हैं? आपसे सुनकर बहुत ख़ुशी होगी।", button: "संपर्क करें" },
  },
  pt: {
    title: "Sobre",
    lead: "Jogos de tabuleiro em 3D, no seu navegador, para jogar com seus amigos.",
    paragraphs: [
      "Fiz este site para jogar com meus amigos quando não dá para sentar em volta da mesma mesa. Eu queria reencontrar a sensação de uma noite de jogos de verdade: as cartas na mão, a mesa e o “vai, só mais uma” no fim da noite.",
      "Eu queria um lugar que juntasse o que eu adoro no Board Game Arena, as regras cuidadas por você e partidas grátis com seus amigos ou com gente do mundo todo, e o que eu adoro no Tabletop Simulator, o 3D e o clima de uma mesa de verdade. Então criei uma plataforma para jogar meus jogos favoritos, com a simplicidade que eu procurava: tudo acontece no navegador, você compartilha um link e seus amigos entram, sem criar conta nem instalar nada.",
      "É um projeto pessoal e não é oficial: os jogos pertencem aos seus autores e editoras, e eu adoraria torná-lo oficial com eles.",
    ],
    changelog: "Ver todas as novidades",
    publisher: { line: "Você trabalha em uma editora? Vou adorar ter notícias suas.", button: "Fale comigo" },
  },
  ko: {
    title: "소개",
    lead: "브라우저에서 즐기는 3D 보드게임, 친구들과 함께.",
    paragraphs: [
      "같은 테이블에 둘러앉을 수 없을 때도 친구들과 함께 놀려고 이 사이트를 만들었어요. 손에 든 카드, 테이블, 그리고 밤이 끝나갈 때의 \"딱 한 판만 더\". 진짜 게임의 밤 그 느낌을 되찾고 싶었어요.",
      "Board Game Arena에서 좋아하는 점(규칙을 알아서 처리해 주고, 친구들이나 전 세계 사람들과 무료로 즐길 수 있는 것)과 Tabletop Simulator에서 좋아하는 점(3D와 진짜 테이블의 분위기)을 한곳에 모은 공간을 원했어요. 그래서 제가 좋아하는 게임을 즐기는 플랫폼을 만들었어요. 원하던 간단함도 그대로예요. 모든 게 브라우저 안에서 이뤄지고, 링크 하나만 공유하면 친구들이 들어와요. 계정을 만들 필요도, 아무것도 설치할 필요도 없어요.",
      "개인 사이드 프로젝트이고 공식 사이트는 아니에요. 게임은 각 작가와 출판사의 것이고, 그들과 함께 공식으로 만들 수 있다면 정말 기쁠 거예요.",
    ],
    changelog: "모든 소식 보기",
    publisher: { line: "출판사에서 일하고 계신가요? 연락 주시면 정말 기쁠 거예요.", button: "연락하기" },
  },
}
