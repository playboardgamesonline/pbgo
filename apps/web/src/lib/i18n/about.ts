import type { SiteLocale } from "./locales"

// The words of the About page (`/about`, `/fr/about`…), in each language of the hub's pages. The owner's brief (2026-12-15): short, warm and simple, in the first person. A site made to play with one's
// friends, with the feeling of a real table; the two it takes after, named kindly: Board Game Arena (rules handled, free, in the browser, with friends or people from all over the world) and Tabletop
// Simulator (the 3D, the atmosphere of a real table); then, without a heading of its own, that it is an unofficial side project of one person, oré, who would love to make it official with the
// publishers (a wish, never an agreement). No sections, no principles, no word of the beta (the changelog says it). `{author}` is the link to the author's site, with the name the footer writes.

export type AboutTexts = {
  /** The page's title, in the navbar's words. */
  title: string
  /** The line under the title, and the page's description for the search engines. */
  lead: string
  /** The page itself: a few short paragraphs, the last one naming the author (`{author}`). */
  paragraphs: string[]
  /** The way to the changelog. */
  changelog: string
  publisher: { line: string; button: string }
}

export const ABOUT_TEXTS: Record<SiteLocale, AboutTexts> = {
  en: {
    title: "About",
    lead: "Board games in 3D, in your browser, to play with your friends.",
    paragraphs: [
      "I made this site to play with my friends when we can't sit around the same table. I wanted to find the feeling of a real game night again: the cards in your hand, the table, the little moments when everyone holds their breath.",
      "Board Game Arena showed the way: the rules handled for you, free, right in the browser, with your friends or with people from all over the world. Tabletop Simulator gave me the 3D, a real table you want to lean over. Play Board Games Online is my way of having both.",
      "Open a table, send the link, play. No account, nothing to install.",
      "Behind it, there's just me, {author}. It's a side project and it isn't official: the games belong to their authors and publishers, and I'd love to make it official with them one day.",
    ],
    changelog: "What's new",
    publisher: { line: "Are you a publisher? I would love to hear from you.", button: "Get in touch" },
  },
  fr: {
    title: "À propos",
    lead: "Des jeux de société en 3D, dans ton navigateur, pour jouer avec tes amis.",
    paragraphs: [
      "J'ai fait ce site pour jouer avec mes amis quand on ne peut pas s'asseoir autour de la même table. Je voulais retrouver la sensation d'une vraie soirée jeux : les cartes en main, la table, ces petits moments où tout le monde retient son souffle.",
      "Board Game Arena a montré la voie : les règles gérées pour toi, gratuit, directement dans le navigateur, avec tes amis ou avec des joueurs du monde entier. Tabletop Simulator m'a donné la 3D, une vraie table au-dessus de laquelle on a envie de se pencher. Play Board Games Online, c'est ma façon d'avoir les deux.",
      "Tu ouvres une table, tu envoies le lien, vous jouez. Sans compte, sans rien installer.",
      "Derrière, il n'y a que moi, {author}. C'est un side project, et il n'est pas officiel : les jeux appartiennent à leurs auteurs et à leurs éditeurs, et j'aimerais beaucoup le rendre officiel avec eux un jour.",
    ],
    changelog: "Nouveautés",
    publisher: { line: "Tu travailles chez un éditeur ? J'adorerais avoir de tes nouvelles.", button: "Me contacter" },
  },
  es: {
    title: "Acerca de",
    lead: "Juegos de mesa en 3D, en tu navegador, para jugar con tus amigos.",
    paragraphs: [
      "Hice este sitio para jugar con mis amigos cuando no podemos sentarnos alrededor de la misma mesa. Quería recuperar la sensación de una noche de juegos de verdad: las cartas en la mano, la mesa, esos momentos en los que todos contienen la respiración.",
      "Board Game Arena marcó el camino: las reglas se gestionan solas, gratis, directamente en el navegador, con tus amigos o con gente de todo el mundo. Tabletop Simulator me dio el 3D, una mesa de verdad sobre la que dan ganas de inclinarse. Play Board Games Online es mi manera de tener las dos cosas.",
      "Abre una mesa, envía el enlace y a jugar. Sin cuenta, sin instalar nada.",
      "Detrás solo estoy yo, {author}. Es un proyecto personal y no es oficial: los juegos pertenecen a sus autores y editoriales, y me encantaría hacerlo oficial con ellos algún día.",
    ],
    changelog: "Novedades",
    publisher: { line: "¿Trabajas en una editorial? Me encantaría saber de ti.", button: "Escríbeme" },
  },
  de: {
    title: "Über uns",
    lead: "Brettspiele in 3D, im Browser, um mit deinen Freunden zu spielen.",
    paragraphs: [
      "Ich habe diese Seite gebaut, um mit meinen Freunden zu spielen, wenn wir nicht am selben Tisch sitzen können. Ich wollte das Gefühl eines echten Spieleabends wiederfinden: die Karten in der Hand, den Tisch, die kleinen Momente, in denen alle den Atem anhalten.",
      "Board Game Arena hat den Weg gezeigt: Die Regeln laufen von selbst, kostenlos, direkt im Browser, mit Freunden oder mit Menschen aus aller Welt. Tabletop Simulator hat mir das 3D gegeben, einen echten Tisch, über den man sich beugen möchte. Play Board Games Online ist mein Weg, beides zu haben.",
      "Tisch öffnen, Link schicken, losspielen. Kein Konto, keine Installation.",
      "Dahinter stecke nur ich, {author}. Es ist ein Nebenprojekt und nicht offiziell: Die Spiele gehören ihren Autorinnen, Autoren und Verlagen, und ich würde es eines Tages gern mit ihnen offiziell machen.",
    ],
    changelog: "Neuigkeiten",
    publisher: { line: "Arbeitest du bei einem Verlag? Ich freue mich, von dir zu hören.", button: "Schreib mir" },
  },
  zh: {
    title: "关于",
    lead: "在浏览器里玩 3D 桌游，和朋友一起。",
    paragraphs: [
      "我做这个网站，是为了在没法和朋友围坐同一张桌子时，也能一起玩。我想找回真正游戏之夜的感觉：手里的牌，桌面，还有大家一起屏住呼吸的那些小瞬间。",
      "Board Game Arena 指明了方向：规则自动处理，免费，直接在浏览器里，和朋友或世界各地的玩家一起玩。Tabletop Simulator 带给我 3D，一张让人想凑近看的真实桌子。Play Board Games Online 就是我想把两者结合起来的方式。",
      "开一张桌子，发个链接，就能开玩。无需账号，无需安装。",
      "这里只有我一个人：{author}。这是一个业余项目，也不是官方的：游戏属于它们的作者和出版商，我很希望有一天能和他们一起让它成为官方的。",
    ],
    changelog: "更新日志",
    publisher: { line: "你在出版商工作吗？很期待收到你的消息。", button: "联系我" },
  },
  ja: {
    title: "このサイトについて",
    lead: "ブラウザで遊べる 3D のボードゲーム。友だちと一緒に。",
    paragraphs: [
      "このサイトは、同じテーブルを囲めないときでも友だちと遊ぶために作りました。手にしたカード、テーブル、みんなが息をのむ小さな瞬間。本物のゲームナイトの感覚を取り戻したかったんです。",
      "道を示してくれたのは Board Game Arena です。ルールはおまかせ、無料、ブラウザですぐに、友だちとも世界中の人とも遊べます。3D をくれたのは Tabletop Simulator。思わず身を乗り出したくなる本物のテーブルです。Play Board Games Online は、その両方を手に入れるための私なりの答えです。",
      "テーブルを開いて、リンクを送って、遊ぶだけ。アカウントもインストールも不要です。",
      "作っているのは私ひとり、{author} です。個人のサイドプロジェクトで、公式のものではありません。ゲームは作者と出版社のものです。いつか一緒に公式のものにできたらうれしいです。",
    ],
    changelog: "更新履歴",
    publisher: { line: "出版社の方ですか？ご連絡をお待ちしています。", button: "連絡する" },
  },
  ru: {
    title: "О проекте",
    lead: "Настольные игры в 3D, прямо в браузере, чтобы играть с друзьями.",
    paragraphs: [
      "Я сделал этот сайт, чтобы играть с друзьями, когда мы не можем сесть за один стол. Хотелось вернуть ощущение настоящего игрового вечера: карты в руке, стол, те маленькие моменты, когда все затаили дыхание.",
      "Board Game Arena показала путь: правила работают сами, бесплатно, прямо в браузере, с друзьями или с людьми со всего мира. Tabletop Simulator дал мне 3D, настоящий стол, над которым хочется склониться. Play Board Games Online — мой способ получить и то и другое.",
      "Открой стол, отправь ссылку, играйте. Без аккаунта и без установки.",
      "За всем этим стою только я, {author}. Это личный проект, и он неофициальный: игры принадлежат их авторам и издателям, и мне бы очень хотелось однажды сделать его официальным вместе с ними.",
    ],
    changelog: "Что нового",
    publisher: { line: "Ты работаешь в издательстве? Буду рад весточке.", button: "Написать мне" },
  },
  ar: {
    title: "من نحن",
    lead: "ألعاب طاولة ثلاثية الأبعاد، في متصفحك، لتلعبها مع أصدقائك.",
    paragraphs: [
      "صنعت هذا الموقع لألعب مع أصدقائي حين لا نستطيع الجلوس حول الطاولة نفسها. أردت أن أستعيد إحساس سهرة لعب حقيقية: الأوراق في اليد، والطاولة، وتلك اللحظات الصغيرة التي يحبس فيها الجميع أنفاسهم.",
      "Board Game Arena أنارت الطريق: القواعد تُدار عنك، مجانًا، مباشرة في المتصفح، مع أصدقائك أو مع أشخاص من كل أنحاء العالم. ومنحني Tabletop Simulator الأبعاد الثلاثة، طاولة حقيقية ترغب في الانحناء فوقها. Play Board Games Online هو طريقتي في الجمع بين الاثنين.",
      "افتح طاولة، أرسل الرابط، والعبوا. بلا حساب، وبلا تثبيت أي شيء.",
      "وراء الموقع شخص واحد فقط: {author}. إنه مشروع جانبي وليس رسميًا: الألعاب ملك لمؤلفيها وناشريها، وأتمنى كثيرًا أن أجعله رسميًا معهم يومًا ما.",
    ],
    changelog: "ما الجديد",
    publisher: { line: "هل تعمل لدى ناشر؟ يسعدني أن أسمع منك.", button: "راسلني" },
  },
  bn: {
    title: "পরিচিতি",
    lead: "ব্রাউজারেই থ্রিডি বোর্ড গেম, বন্ধুদের সঙ্গে খেলার জন্য।",
    paragraphs: [
      "আমি এই সাইটটা বানিয়েছি বন্ধুদের সঙ্গে খেলার জন্য, যখন আমরা একই টেবিলে বসতে পারি না। আমি সত্যিকারের খেলার সন্ধ্যার অনুভূতিটা ফিরে পেতে চেয়েছিলাম: হাতে কার্ড, টেবিল, আর সেই ছোট্ট মুহূর্তগুলো যখন সবাই দম আটকে থাকে।",
      "Board Game Arena পথ দেখিয়েছে: নিয়মকানুন নিজে থেকেই চলে, বিনামূল্যে, সরাসরি ব্রাউজারে, বন্ধুদের সঙ্গে বা সারা বিশ্বের মানুষের সঙ্গে। Tabletop Simulator আমাকে দিয়েছে থ্রিডি, এমন এক সত্যিকারের টেবিল যার ওপর ঝুঁকে পড়তে ইচ্ছে করে। Play Board Games Online হলো দুটোকেই একসঙ্গে পাওয়ার আমার উপায়।",
      "একটা টেবিল খোলো, লিংক পাঠাও, খেলো। কোনো অ্যাকাউন্ট নেই, কিছু ইনস্টল করতে হয় না।",
      "এর পেছনে শুধু আমি, {author}। এটা একটা সাইড প্রজেক্ট, আর অফিশিয়াল নয়: গেমগুলো তাদের লেখক ও প্রকাশকদের, আর আমি খুব চাই একদিন তাদের সঙ্গে মিলে এটাকে অফিশিয়াল করতে।",
    ],
    changelog: "নতুন কী",
    publisher: { line: "তুমি কি কোনো প্রকাশকের সঙ্গে কাজ করো? তোমার কাছ থেকে শুনতে পেলে খুশি হব।", button: "যোগাযোগ করো" },
  },
  hi: {
    title: "परिचय",
    lead: "आपके ब्राउज़र में 3D बोर्ड गेम, दोस्तों के साथ खेलने के लिए।",
    paragraphs: [
      "मैंने यह साइट अपने दोस्तों के साथ खेलने के लिए बनाई, जब हम एक ही टेबल पर नहीं बैठ पाते। मैं एक सच्ची गेम नाइट का एहसास फिर से पाना चाहता था: हाथ में कार्ड, टेबल, और वे छोटे पल जब सब अपनी साँस रोक लेते हैं।",
      "Board Game Arena ने राह दिखाई: नियम अपने आप संभलते हैं, मुफ़्त, सीधे ब्राउज़र में, दोस्तों के साथ या दुनिया भर के लोगों के साथ। Tabletop Simulator ने मुझे 3D दिया, एक असली टेबल जिस पर झुक जाने का मन करे। Play Board Games Online दोनों को साथ पाने का मेरा तरीका है।",
      "एक टेबल खोलें, लिंक भेजें, खेलें। न खाता, न कुछ इंस्टॉल करना।",
      "इसके पीछे सिर्फ़ मैं हूँ, {author}। यह एक साइड प्रोजेक्ट है और आधिकारिक नहीं है: गेम उनके रचनाकारों और प्रकाशकों के हैं, और मेरी बड़ी इच्छा है कि एक दिन उनके साथ मिलकर इसे आधिकारिक बनाऊँ।",
    ],
    changelog: "नया क्या है",
    publisher: { line: "क्या आप किसी प्रकाशक के साथ काम करते हैं? आपसे सुनकर बहुत ख़ुशी होगी।", button: "संपर्क करें" },
  },
  pt: {
    title: "Sobre",
    lead: "Jogos de tabuleiro em 3D, no seu navegador, para jogar com seus amigos.",
    paragraphs: [
      "Fiz este site para jogar com meus amigos quando a gente não consegue se sentar em volta da mesma mesa. Eu queria reencontrar a sensação de uma noite de jogos de verdade: as cartas na mão, a mesa, aqueles momentinhos em que todo mundo prende a respiração.",
      "O Board Game Arena mostrou o caminho: as regras cuidadas para você, grátis, direto no navegador, com seus amigos ou com gente do mundo todo. O Tabletop Simulator me deu o 3D, uma mesa de verdade sobre a qual dá vontade de se debruçar. Play Board Games Online é o meu jeito de ter os dois.",
      "Abra uma mesa, mande o link e jogue. Sem conta, sem instalar nada.",
      "Por trás dele, sou só eu, {author}. É um projeto paralelo e não é oficial: os jogos pertencem aos seus autores e editoras, e eu adoraria torná-lo oficial com eles um dia.",
    ],
    changelog: "Novidades",
    publisher: { line: "Você trabalha em uma editora? Vou adorar ter notícias suas.", button: "Fale comigo" },
  },
  ko: {
    title: "소개",
    lead: "브라우저에서 즐기는 3D 보드게임, 친구들과 함께.",
    paragraphs: [
      "같은 테이블에 둘러앉을 수 없을 때도 친구들과 게임하려고 이 사이트를 만들었어요. 손에 쥔 카드, 테이블, 모두가 숨을 죽이는 작은 순간들. 진짜 게임의 밤 같은 느낌을 되찾고 싶었어요.",
      "길을 보여 준 건 Board Game Arena였어요. 규칙은 알아서 처리되고, 무료이고, 브라우저에서 바로 친구들이나 전 세계 사람들과 플레이할 수 있죠. 3D는 Tabletop Simulator에게서 얻었어요. 몸을 기울이고 싶어지는 진짜 테이블이요. Play Board Games Online은 그 둘을 모두 갖기 위한 제 방식이에요.",
      "테이블을 열고, 링크를 보내고, 플레이하세요. 계정도 설치도 필요 없어요.",
      "만든 사람은 저 혼자, {author}예요. 사이드 프로젝트이고 공식 서비스가 아니에요. 게임은 원작자와 출판사의 것이고, 언젠가 그들과 함께 공식으로 만들 수 있으면 정말 좋겠어요.",
    ],
    changelog: "업데이트 소식",
    publisher: { line: "출판사에서 일하고 계신가요? 연락 주시면 정말 기쁠 거예요.", button: "연락하기" },
  },
}
