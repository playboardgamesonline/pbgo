import type { SiteLocale } from "./locales"

// The words of the About page (`/about`, `/fr/about`…), in each language of the hub's pages. The owner's brief (2026-12-15): a warm and simple tone; what the site is (board games in 3D, the rules built
// in, no account and nothing to install) and who it is for (groups of friends who play together from a distance, with the closeness of a real table); that it is not official, a side project, made by
// one person, oré, with the wish to make it official with the publishers (a wish, never an agreement); no AI bots; no word of the beta (the changelog says it). `{author}` in a paragraph is the link
// to the author's site, with the name the footer writes (`AUTHOR`).

export type AboutSection = { id: string; heading: string; paragraphs: string[] }

export type AboutTexts = {
  /** The page's title, in the navbar's words. */
  title: string
  /** The line under the title, and the page's description for the search engines. */
  lead: string
  idea: AboutSection
  how: AboutSection
  unofficial: AboutSection
  who: AboutSection
  principles: { id: string; heading: string; items: { lead: string; text: string }[] }
  whatsNew: { heading: string; link: string }
  publisher: { line: string; button: string }
}

export const ABOUT_TEXTS: Record<SiteLocale, AboutTexts> = {
  en: {
    title: "About",
    lead: "Play Board Games Online is the game table you open in one click: board games in 3D, with the rules built in, no account to create and nothing to install.",
    idea: {
      id: "idea",
      heading: "Play together, even far apart",
      paragraphs: [
        "The site is made for groups of friends who want to play together when they can't sit at the same table. What matters here is the feeling of a real game night: the cards you pick up, the table in the colours of the box, the little moments when everyone holds their breath.",
        "That is what the 3D is for: bringing back the closeness and the atmosphere of playing in person, with your friends, wherever they are.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "How it works",
      paragraphs: [
        "Pick a game, open a table and send the link to your friends. You can play as a guest with just a nickname: no account, no download, everything runs in your browser.",
        "The rules are built in. The game deals, counts the points and shows what you can do, so you can chat and laugh instead of checking the rulebook. An account is optional: it keeps your friends, your history and your ranks.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "An unofficial project, for now",
      paragraphs: [
        "Play Board Games Online is not an official site. It is a side project, and the games you play here belong to their authors and their publishers.",
        "I would love for it to become official, hand in hand with the publishers, so that their games can be played online the right way. If you work on one of these games, I would be glad to talk.",
      ],
    },
    who: {
      id: "who",
      heading: "Who's behind it",
      paragraphs: ["Just one person: {author}. No team, no company: someone who loves board games and builds this site on the side."],
    },
    principles: {
      id: "principles",
      heading: "What I hold to",
      items: [
        { lead: "Real people only.", text: "No AI bots at the table: you play with people, that is the whole point." },
        { lead: "Free, with nothing to install.", text: "A browser and a link are all you need." },
        { lead: "Faithful to the games.", text: "The look of each table comes from the game's own material, and its rules from its rulebook." },
        { lead: "A little better every week.", text: "Every change is written down in the changelog." },
      ],
    },
    whatsNew: { heading: "What's new", link: "Read the changelog" },
    publisher: { line: "Are you a publisher? I would love to hear from you.", button: "Get in touch" },
  },
  fr: {
    title: "À propos",
    lead: "Play Board Games Online, c'est la table de jeu que tu ouvres en un clic : des jeux de société en 3D, avec les règles intégrées, sans compte à créer et sans rien installer.",
    idea: {
      id: "idea",
      heading: "Jouer ensemble, même à distance",
      paragraphs: [
        "Le site est fait pour les groupes d'amis qui veulent jouer ensemble quand ils ne peuvent pas s'asseoir à la même table. Ce qui compte ici, c'est la sensation d'une vraie soirée jeux : les cartes qu'on prend en main, la table aux couleurs de la boîte, ces petits moments où tout le monde retient son souffle.",
        "La 3D est là pour ça : retrouver l'intimité et l'ambiance d'une partie en vrai, avec tes amis, où qu'ils soient.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "Comment ça marche",
      paragraphs: [
        "Choisis un jeu, ouvre une table et envoie le lien à tes amis. Tu peux jouer en invité avec un simple pseudo : pas de compte, pas de téléchargement, tout se passe dans ton navigateur.",
        "Les règles sont intégrées. Le jeu distribue, compte les points et te montre ce que tu peux faire : vous discutez et vous riez au lieu de chercher dans le livret. Le compte est facultatif : il garde tes amis, ton historique et tes rangs.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "Un projet non officiel, pour l'instant",
      paragraphs: [
        "Play Board Games Online n'est pas un site officiel. C'est un side project, et les jeux auxquels tu joues ici appartiennent à leurs auteurs et à leurs éditeurs.",
        "J'aimerais beaucoup qu'il devienne officiel, main dans la main avec les éditeurs, pour que leurs jeux puissent se jouer en ligne comme il se doit. Si tu travailles sur l'un de ces jeux, je serais ravi d'en parler.",
      ],
    },
    who: {
      id: "who",
      heading: "Qui est derrière",
      paragraphs: ["Une seule personne : {author}. Pas d'équipe, pas d'entreprise : quelqu'un qui aime les jeux de société et qui construit ce site à côté."],
    },
    principles: {
      id: "principles",
      heading: "Ce à quoi je tiens",
      items: [
        { lead: "Des humains, rien que des humains.", text: "Aucun bot IA à la table : tu joues avec des personnes, c'est tout l'intérêt." },
        { lead: "Gratuit, sans rien à installer.", text: "Un navigateur et un lien suffisent." },
        { lead: "Fidèle aux jeux.", text: "L'allure de chaque table vient du matériel du jeu, et ses règles de son livret." },
        { lead: "Un peu mieux chaque semaine.", text: "Chaque changement est noté dans les nouveautés." },
      ],
    },
    whatsNew: { heading: "Nouveautés", link: "Lire les nouveautés" },
    publisher: { line: "Tu travailles chez un éditeur ? J'adorerais avoir de tes nouvelles.", button: "Me contacter" },
  },
  es: {
    title: "Acerca de",
    lead: "Play Board Games Online es la mesa de juego que abres con un clic: juegos de mesa en 3D, con las reglas incluidas, sin crear una cuenta y sin instalar nada.",
    idea: {
      id: "idea",
      heading: "Jugar juntos, aunque estéis lejos",
      paragraphs: [
        "El sitio está pensado para grupos de amigos que quieren jugar juntos cuando no pueden sentarse a la misma mesa. Lo que importa aquí es la sensación de una noche de juegos de verdad: las cartas que coges, la mesa con los colores de la caja, esos momentos en los que todos contienen la respiración.",
        "Para eso está el 3D: para recuperar la cercanía y el ambiente de jugar en persona, con tus amigos, estén donde estén.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "Cómo funciona",
      paragraphs: [
        "Elige un juego, abre una mesa y envía el enlace a tus amigos. Puedes jugar como invitado con solo un apodo: sin cuenta, sin descargas, todo funciona en tu navegador.",
        "Las reglas están incluidas. El juego reparte, cuenta los puntos y te muestra lo que puedes hacer, así que podéis charlar y reír en lugar de consultar el reglamento. La cuenta es opcional: guarda tus amigos, tu historial y tus rangos.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "Un proyecto no oficial, por ahora",
      paragraphs: [
        "Play Board Games Online no es un sitio oficial. Es un proyecto personal, y los juegos a los que juegas aquí pertenecen a sus autores y a sus editoriales.",
        "Me encantaría que llegara a ser oficial, de la mano de las editoriales, para que sus juegos puedan jugarse en línea como se merecen. Si trabajas en uno de estos juegos, estaré encantado de hablar.",
      ],
    },
    who: {
      id: "who",
      heading: "Quién está detrás",
      paragraphs: ["Una sola persona: {author}. Sin equipo, sin empresa: alguien a quien le encantan los juegos de mesa y que construye este sitio en su tiempo libre."],
    },
    principles: {
      id: "principles",
      heading: "Lo que me importa",
      items: [
        { lead: "Solo personas de verdad.", text: "Ningún bot de IA en la mesa: juegas con personas, de eso se trata." },
        { lead: "Gratis y sin instalar nada.", text: "Un navegador y un enlace es todo lo que necesitas." },
        { lead: "Fiel a los juegos.", text: "El aspecto de cada mesa sale del material del propio juego, y sus reglas, de su reglamento." },
        { lead: "Un poco mejor cada semana.", text: "Cada cambio queda anotado en las novedades." },
      ],
    },
    whatsNew: { heading: "Novedades", link: "Leer las novedades" },
    publisher: { line: "¿Trabajas en una editorial? Me encantaría saber de ti.", button: "Escríbeme" },
  },
  de: {
    title: "Über uns",
    lead: "Play Board Games Online ist der Spieltisch, den du mit einem Klick öffnest: Brettspiele in 3D, mit eingebauten Regeln, ohne Konto und ohne Installation.",
    idea: {
      id: "idea",
      heading: "Zusammen spielen, auch auf Distanz",
      paragraphs: [
        "Die Seite ist für Freundesgruppen gemacht, die zusammen spielen wollen, wenn sie nicht am selben Tisch sitzen können. Hier zählt das Gefühl eines echten Spieleabends: die Karten, die man in die Hand nimmt, der Tisch in den Farben der Schachtel, die kleinen Momente, in denen alle den Atem anhalten.",
        "Dafür ist das 3D da: um die Nähe und die Stimmung einer echten Partie zurückzubringen, mit deinen Freunden, wo auch immer sie sind.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "So funktioniert's",
      paragraphs: [
        "Such dir ein Spiel aus, öffne einen Tisch und schick den Link an deine Freunde. Du kannst als Gast mit einem einfachen Spitznamen spielen: kein Konto, kein Download, alles läuft im Browser.",
        "Die Regeln sind eingebaut. Das Spiel teilt aus, zählt die Punkte und zeigt dir, was du tun kannst, damit ihr quatschen und lachen könnt, statt in der Anleitung zu blättern. Ein Konto ist freiwillig: Es speichert deine Freunde, deinen Verlauf und deine Ränge.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "Ein inoffizielles Projekt, vorerst",
      paragraphs: [
        "Play Board Games Online ist keine offizielle Seite. Es ist ein Nebenprojekt, und die Spiele, die du hier spielst, gehören ihren Autorinnen und Autoren und ihren Verlagen.",
        "Ich würde mich sehr freuen, wenn es offiziell würde, Hand in Hand mit den Verlagen, damit ihre Spiele online so gespielt werden können, wie sie es verdienen. Wenn du an einem dieser Spiele arbeitest, rede ich gern mit dir.",
      ],
    },
    who: {
      id: "who",
      heading: "Wer dahintersteckt",
      paragraphs: ["Eine einzige Person: {author}. Kein Team, keine Firma: jemand, der Brettspiele liebt und diese Seite nebenbei baut."],
    },
    principles: {
      id: "principles",
      heading: "Was mir wichtig ist",
      items: [
        { lead: "Nur echte Menschen.", text: "Keine KI-Bots am Tisch: Du spielst mit Menschen, darum geht es ja." },
        { lead: "Kostenlos, ohne Installation.", text: "Ein Browser und ein Link genügen." },
        { lead: "Treu zu den Spielen.", text: "Das Aussehen jedes Tisches stammt aus dem Material des Spiels, seine Regeln aus der Anleitung." },
        { lead: "Jede Woche ein bisschen besser.", text: "Jede Änderung steht in den Neuigkeiten." },
      ],
    },
    whatsNew: { heading: "Neuigkeiten", link: "Neuigkeiten lesen" },
    publisher: { line: "Arbeitest du bei einem Verlag? Ich freue mich, von dir zu hören.", button: "Schreib mir" },
  },
  zh: {
    title: "关于",
    lead: "Play Board Games Online 是一张点一下就能打开的游戏桌：3D 桌游，规则自动处理，无需注册账号，也无需安装任何东西。",
    idea: {
      id: "idea",
      heading: "相隔两地，也能一起玩",
      paragraphs: [
        "这个网站是为想一起玩、却没法坐在同一张桌前的朋友们做的。这里最重要的是真实游戏之夜的感觉：拿起手中的牌，桌面带着游戏盒子的颜色，还有大家一起屏住呼吸的那些小瞬间。",
        "3D 正是为此而存在：无论朋友们身在何处，都能找回面对面游戏时的亲密感和氛围。",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "怎么玩",
      paragraphs: [
        "选一款游戏，开一张桌子，把链接发给朋友。你可以用一个昵称以访客身份游戏：不用账号，不用下载，一切都在浏览器里运行。",
        "规则已经内置。游戏会自动发牌、计分，并告诉你可以做什么，这样你们就能聊天说笑，而不是翻规则书。账号是可选的：它会保存你的好友、对局记录和段位。",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "目前是一个非官方项目",
      paragraphs: [
        "Play Board Games Online 不是官方网站。它是一个业余项目，你在这里玩的游戏属于它们的作者和出版商。",
        "我很希望它有一天能成为官方的，与出版商携手，让他们的游戏能以应有的方式在线上被玩到。如果你参与制作其中某款游戏，我很乐意和你聊聊。",
      ],
    },
    who: {
      id: "who",
      heading: "谁在做这个网站",
      paragraphs: ["只有一个人：{author}。没有团队，也没有公司：只是一个热爱桌游、利用业余时间搭建这个网站的人。"],
    },
    principles: {
      id: "principles",
      heading: "我坚持的原则",
      items: [
        { lead: "只有真人。", text: "桌上没有 AI 机器人：你是和人一起玩，这才是意义所在。" },
        { lead: "免费，无需安装。", text: "一个浏览器加一个链接就够了。" },
        { lead: "忠于原作。", text: "每张桌子的外观都来自游戏本身的素材，规则来自它的规则书。" },
        { lead: "每周都更好一点。", text: "每一处改动都记录在更新日志里。" },
      ],
    },
    whatsNew: { heading: "更新日志", link: "查看更新日志" },
    publisher: { line: "你在出版商工作吗？很期待收到你的消息。", button: "联系我" },
  },
  ja: {
    title: "このサイトについて",
    lead: "Play Board Games Online は、ワンクリックで開けるゲームテーブルです。3D のボードゲームを、ルールはおまかせで、アカウント登録もインストールも不要で楽しめます。",
    idea: {
      id: "idea",
      heading: "離れていても、一緒に遊ぼう",
      paragraphs: [
        "このサイトは、同じテーブルを囲めないときでも一緒に遊びたい友だちグループのために作りました。大切にしているのは本物のゲームナイトの感覚です。手に取るカード、箱の色をまとったテーブル、みんなが息をのむ小さな瞬間。",
        "3D はそのためにあります。友だちがどこにいても、対面で遊ぶときの親しさと雰囲気を取り戻すためです。",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "遊び方",
      paragraphs: [
        "ゲームを選んでテーブルを開き、リンクを友だちに送るだけ。ニックネームだけでゲストとして遊べます。アカウントもダウンロードも不要で、すべてブラウザで動きます。",
        "ルールは組み込まれています。カードを配り、点数を数え、できることを示してくれるので、説明書を確認する代わりにおしゃべりや笑いを楽しめます。アカウントは任意で、友だち、対戦履歴、ランクを保存できます。",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "いまのところ、非公式のプロジェクトです",
      paragraphs: [
        "Play Board Games Online は公式サイトではありません。個人のサイドプロジェクトで、ここで遊べるゲームはそれぞれの作者と出版社のものです。",
        "いつか出版社と手を取り合って公式のものにし、それぞれのゲームにふさわしい形でオンラインで遊べるようにしたいと思っています。これらのゲームに携わっている方がいれば、ぜひお話しさせてください。",
      ],
    },
    who: {
      id: "who",
      heading: "作っている人",
      paragraphs: ["ひとりだけです：{author}。チームも会社もありません。ボードゲームが大好きで、このサイトを個人で作っている人です。"],
    },
    principles: {
      id: "principles",
      heading: "大切にしていること",
      items: [
        { lead: "遊ぶのは人だけ。", text: "テーブルに AI ボットはいません。人と遊ぶこと、それがすべてです。" },
        { lead: "無料、インストール不要。", text: "ブラウザとリンクがあれば十分です。" },
        { lead: "ゲームに忠実に。", text: "テーブルの見た目はそのゲーム自身の素材から、ルールは説明書から作っています。" },
        { lead: "毎週、少しずつ良く。", text: "すべての変更は更新履歴に書いています。" },
      ],
    },
    whatsNew: { heading: "更新履歴", link: "更新履歴を読む" },
    publisher: { line: "出版社の方ですか？ご連絡をお待ちしています。", button: "連絡する" },
  },
  ru: {
    title: "О проекте",
    lead: "Play Board Games Online — это игровой стол, который открывается в один клик: настольные игры в 3D, правила встроены, без регистрации и без установки.",
    idea: {
      id: "idea",
      heading: "Играть вместе, даже на расстоянии",
      paragraphs: [
        "Сайт сделан для компаний друзей, которые хотят играть вместе, когда не могут сесть за один стол. Здесь главное — ощущение настоящего игрового вечера: карты, которые берёшь в руки, стол в цветах коробки, маленькие моменты, когда все затаили дыхание.",
        "Для этого и нужно 3D: чтобы вернуть близость и атмосферу живой партии с друзьями, где бы они ни были.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "Как это работает",
      paragraphs: [
        "Выбери игру, открой стол и отправь ссылку друзьям. Можно играть гостем, просто под ником: без аккаунта, без загрузки, всё работает в браузере.",
        "Правила встроены. Игра сама раздаёт карты, считает очки и показывает, что можно сделать, так что вы болтаете и смеётесь, а не листаете правила. Аккаунт по желанию: в нём хранятся твои друзья, история партий и ранги.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "Пока что неофициальный проект",
      paragraphs: [
        "Play Board Games Online — не официальный сайт. Это личный проект, а игры, в которые ты здесь играешь, принадлежат их авторам и издателям.",
        "Мне бы очень хотелось, чтобы он стал официальным, рука об руку с издателями, чтобы в их игры можно было играть онлайн так, как они того заслуживают. Если ты работаешь над одной из этих игр, буду рад поговорить.",
      ],
    },
    who: {
      id: "who",
      heading: "Кто за этим стоит",
      paragraphs: ["Всего один человек: {author}. Ни команды, ни компании: просто тот, кто любит настольные игры и делает этот сайт в свободное время."],
    },
    principles: {
      id: "principles",
      heading: "Что для меня важно",
      items: [
        { lead: "Только живые люди.", text: "За столом нет ИИ-ботов: ты играешь с людьми, в этом весь смысл." },
        { lead: "Бесплатно и без установки.", text: "Нужны только браузер и ссылка." },
        { lead: "Верность играм.", text: "Облик каждого стола взят из материалов самой игры, а правила — из её книги правил." },
        { lead: "Каждую неделю чуть лучше.", text: "Каждое изменение записано в разделе «Что нового»." },
      ],
    },
    whatsNew: { heading: "Что нового", link: "Читать, что нового" },
    publisher: { line: "Ты работаешь в издательстве? Буду рад весточке.", button: "Написать мне" },
  },
  ar: {
    title: "من نحن",
    lead: "Play Board Games Online هي طاولة اللعب التي تفتحها بنقرة واحدة: ألعاب طاولة ثلاثية الأبعاد، بقواعد مدمجة، من دون إنشاء حساب ومن دون تثبيت أي شيء.",
    idea: {
      id: "idea",
      heading: "العبوا معًا، حتى عن بُعد",
      paragraphs: [
        "صُمّم الموقع لمجموعات الأصدقاء الذين يريدون اللعب معًا حين لا يستطيعون الجلوس إلى الطاولة نفسها. المهم هنا هو إحساس سهرة لعب حقيقية: الأوراق التي تمسكها بيدك، والطاولة بألوان العلبة، وتلك اللحظات الصغيرة التي يحبس فيها الجميع أنفاسهم.",
        "ولهذا وُجدت الأبعاد الثلاثة: لتستعيد قرب اللعب وجهًا لوجه وأجواءه مع أصدقائك، أينما كانوا.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "كيف يعمل",
      paragraphs: [
        "اختر لعبة، وافتح طاولة، وأرسل الرابط إلى أصدقائك. يمكنك اللعب كضيف باسم مستعار فقط: لا حساب، ولا تنزيل، كل شيء يعمل في متصفحك.",
        "القواعد مدمجة. اللعبة توزّع الأوراق وتحسب النقاط وتريك ما يمكنك فعله، فتتحدثون وتضحكون بدل البحث في كتيّب القواعد. الحساب اختياري: يحفظ أصدقاءك وسجلّ مبارياتك ورتبك.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "مشروع غير رسمي، في الوقت الحالي",
      paragraphs: [
        "Play Board Games Online ليس موقعًا رسميًا. إنه مشروع جانبي، والألعاب التي تلعبها هنا ملك لمؤلفيها وناشريها.",
        "أتمنى كثيرًا أن يصبح رسميًا، يدًا بيد مع الناشرين، كي تُلعب ألعابهم على الإنترنت كما تستحق. إن كنت تعمل على إحدى هذه الألعاب، يسعدني أن نتحدث.",
      ],
    },
    who: {
      id: "who",
      heading: "من يقف وراءه",
      paragraphs: ["شخص واحد فقط: {author}. لا فريق ولا شركة: مجرد شخص يحب ألعاب الطاولة ويبني هذا الموقع في وقت فراغه."],
    },
    principles: {
      id: "principles",
      heading: "ما أتمسك به",
      items: [
        { lead: "أشخاص حقيقيون فقط.", text: "لا روبوتات ذكاء اصطناعي على الطاولة: أنت تلعب مع أشخاص، وهذا هو جوهر الأمر." },
        { lead: "مجاني ومن دون تثبيت.", text: "كل ما تحتاجه متصفح ورابط." },
        { lead: "وفيّ للألعاب.", text: "مظهر كل طاولة مأخوذ من مواد اللعبة نفسها، وقواعدها من كتيّب قواعدها." },
        { lead: "أفضل قليلًا كل أسبوع.", text: "كل تغيير مدوّن في صفحة الجديد." },
      ],
    },
    whatsNew: { heading: "ما الجديد", link: "اقرأ ما الجديد" },
    publisher: { line: "هل تعمل لدى ناشر؟ يسعدني أن أسمع منك.", button: "راسلني" },
  },
  bn: {
    title: "পরিচিতি",
    lead: "Play Board Games Online হলো এক ক্লিকেই খোলা যায় এমন একটি খেলার টেবিল: থ্রিডি বোর্ড গেম, নিয়মকানুন আগে থেকেই সাজানো, কোনো অ্যাকাউন্ট খুলতে হয় না, কিছু ইনস্টলও করতে হয় না।",
    idea: {
      id: "idea",
      heading: "দূরে থেকেও একসঙ্গে খেলো",
      paragraphs: [
        "এই সাইটটি বন্ধুদের দলের জন্য, যারা একই টেবিলে বসতে না পারলেও একসঙ্গে খেলতে চায়। এখানে আসল কথা হলো সত্যিকারের খেলার সন্ধ্যার অনুভূতি: হাতে তুলে নেওয়া কার্ড, বাক্সের রঙে সাজানো টেবিল, আর সেই ছোট্ট মুহূর্তগুলো যখন সবাই দম আটকে অপেক্ষা করে।",
        "থ্রিডি সেই জন্যই: বন্ধুরা যেখানেই থাকুক, সামনাসামনি খেলার ঘনিষ্ঠতা আর আমেজ ফিরিয়ে আনতে।",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "কীভাবে কাজ করে",
      paragraphs: [
        "একটি গেম বেছে নাও, একটি টেবিল খোলো আর লিংকটা বন্ধুদের পাঠাও। শুধু একটা ডাকনাম দিয়েই অতিথি হিসেবে খেলতে পারো: কোনো অ্যাকাউন্ট নেই, কোনো ডাউনলোড নেই, সবকিছু চলে তোমার ব্রাউজারে।",
        "নিয়মকানুন আগে থেকেই আছে। গেম নিজেই কার্ড বাঁটে, পয়েন্ট গোনে আর দেখায় তুমি কী করতে পারো, তাই নিয়মের বই ঘাঁটার বদলে তোমরা গল্প আর হাসিতে মেতে থাকতে পারো। অ্যাকাউন্ট ঐচ্ছিক: এতে তোমার বন্ধু, খেলার ইতিহাস আর র‍্যাংক জমা থাকে।",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "আপাতত একটি অনানুষ্ঠানিক প্রকল্প",
      paragraphs: [
        "Play Board Games Online কোনো অফিশিয়াল সাইট নয়। এটি একটি সাইড প্রজেক্ট, আর এখানে তুমি যে গেমগুলো খেলো সেগুলো তাদের লেখক ও প্রকাশকদের।",
        "আমি খুব চাই এটি একদিন অফিশিয়াল হোক, প্রকাশকদের হাতে হাত রেখে, যাতে তাদের গেমগুলো অনলাইনে ঠিকঠাকভাবে খেলা যায়। তুমি যদি এই গেমগুলোর কোনোটির সঙ্গে যুক্ত থাকো, কথা বলতে পারলে খুশি হব।",
      ],
    },
    who: {
      id: "who",
      heading: "এর পেছনে কে",
      paragraphs: ["শুধু একজন মানুষ: {author}। কোনো দল নেই, কোনো কোম্পানি নেই: এমন একজন যে বোর্ড গেম ভালোবাসে আর অবসরে এই সাইটটি বানায়।"],
    },
    principles: {
      id: "principles",
      heading: "যা আমার কাছে জরুরি",
      items: [
        { lead: "শুধু আসল মানুষ।", text: "টেবিলে কোনো এআই বট নেই: তুমি মানুষের সঙ্গেই খেলো, সেটাই আসল কথা।" },
        { lead: "বিনামূল্যে, কিছু ইনস্টল না করেই।", text: "একটা ব্রাউজার আর একটা লিংকই যথেষ্ট।" },
        { lead: "গেমের প্রতি বিশ্বস্ত।", text: "প্রতিটি টেবিলের চেহারা আসে গেমের নিজস্ব উপকরণ থেকে, আর নিয়ম আসে তার নিয়মের বই থেকে।" },
        { lead: "প্রতি সপ্তাহে একটু ভালো।", text: "প্রতিটি পরিবর্তন লেখা থাকে নতুন কী পাতায়।" },
      ],
    },
    whatsNew: { heading: "নতুন কী", link: "নতুন কী পড়ো" },
    publisher: { line: "তুমি কি কোনো প্রকাশকের সঙ্গে কাজ করো? তোমার কাছ থেকে শুনতে পেলে খুশি হব।", button: "যোগাযোগ করো" },
  },
  hi: {
    title: "परिचय",
    lead: "Play Board Games Online एक ऐसी गेम टेबल है जिसे आप एक क्लिक में खोल सकते हैं: 3D में बोर्ड गेम, नियम पहले से शामिल, न कोई खाता बनाना, न कुछ इंस्टॉल करना।",
    idea: {
      id: "idea",
      heading: "दूर रहकर भी साथ खेलें",
      paragraphs: [
        "यह साइट दोस्तों के उन समूहों के लिए बनी है जो एक ही टेबल पर नहीं बैठ सकते, फिर भी साथ खेलना चाहते हैं। यहाँ असली बात है एक सच्ची गेम नाइट का एहसास: हाथ में उठाए गए कार्ड, डिब्बे के रंगों वाली टेबल, और वे छोटे पल जब सब अपनी साँस रोक लेते हैं।",
        "3D इसी के लिए है: आपके दोस्त जहाँ भी हों, आमने-सामने खेलने की नज़दीकी और माहौल को वापस लाना।",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "यह कैसे काम करता है",
      paragraphs: [
        "एक गेम चुनें, एक टेबल खोलें और लिंक अपने दोस्तों को भेज दें। आप सिर्फ़ एक उपनाम के साथ मेहमान बनकर खेल सकते हैं: न खाता, न डाउनलोड, सब कुछ आपके ब्राउज़र में चलता है।",
        "नियम पहले से शामिल हैं। गेम ख़ुद कार्ड बाँटता है, अंक गिनता है और दिखाता है कि आप क्या कर सकते हैं, ताकि आप नियम-पुस्तिका देखने के बजाय बातें करें और हँसें। खाता वैकल्पिक है: इसमें आपके दोस्त, आपका इतिहास और आपकी रैंक सहेजी रहती हैं।",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "फ़िलहाल एक अनौपचारिक प्रोजेक्ट",
      paragraphs: [
        "Play Board Games Online कोई आधिकारिक साइट नहीं है। यह एक साइड प्रोजेक्ट है, और यहाँ जिन गेम को आप खेलते हैं, वे उनके रचनाकारों और प्रकाशकों के हैं।",
        "मेरी बड़ी इच्छा है कि यह प्रकाशकों के साथ मिलकर आधिकारिक बने, ताकि उनके गेम ऑनलाइन उसी तरह खेले जा सकें जैसे उन्हें खेला जाना चाहिए। अगर आप इनमें से किसी गेम पर काम करते हैं, तो मुझे आपसे बात करके ख़ुशी होगी।",
      ],
    },
    who: {
      id: "who",
      heading: "इसके पीछे कौन है",
      paragraphs: ["सिर्फ़ एक व्यक्ति: {author}। न कोई टीम, न कोई कंपनी: बस कोई ऐसा जिसे बोर्ड गेम पसंद हैं और जो यह साइट अपने खाली समय में बनाता है।"],
    },
    principles: {
      id: "principles",
      heading: "मेरे लिए क्या मायने रखता है",
      items: [
        { lead: "सिर्फ़ असली लोग।", text: "टेबल पर कोई AI बॉट नहीं: आप लोगों के साथ खेलते हैं, यही तो असली बात है।" },
        { lead: "मुफ़्त, बिना कुछ इंस्टॉल किए।", text: "बस एक ब्राउज़र और एक लिंक काफ़ी है।" },
        { lead: "गेम के प्रति वफ़ादार।", text: "हर टेबल का रूप उस गेम की अपनी सामग्री से आता है, और उसके नियम उसकी नियम-पुस्तिका से।" },
        { lead: "हर हफ़्ते थोड़ा बेहतर।", text: "हर बदलाव 'नया क्या है' में लिखा जाता है।" },
      ],
    },
    whatsNew: { heading: "नया क्या है", link: "देखें नया क्या है" },
    publisher: { line: "क्या आप किसी प्रकाशक के साथ काम करते हैं? आपसे सुनकर बहुत ख़ुशी होगी।", button: "संपर्क करें" },
  },
  pt: {
    title: "Sobre",
    lead: "Play Board Games Online é a mesa de jogo que você abre com um clique: jogos de tabuleiro em 3D, com as regras embutidas, sem criar conta e sem instalar nada.",
    idea: {
      id: "idea",
      heading: "Jogar juntos, mesmo de longe",
      paragraphs: [
        "O site foi feito para grupos de amigos que querem jogar juntos quando não podem se sentar à mesma mesa. O que importa aqui é a sensação de uma noite de jogos de verdade: as cartas que você pega na mão, a mesa nas cores da caixa, aqueles momentinhos em que todo mundo prende a respiração.",
        "É para isso que serve o 3D: trazer de volta a proximidade e o clima de jogar pessoalmente, com seus amigos, onde quer que eles estejam.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "Como funciona",
      paragraphs: [
        "Escolha um jogo, abra uma mesa e mande o link para seus amigos. Você pode jogar como convidado com só um apelido: sem conta, sem download, tudo roda no seu navegador.",
        "As regras já vêm embutidas. O jogo distribui as cartas, conta os pontos e mostra o que você pode fazer, para vocês conversarem e darem risada em vez de consultar o manual. A conta é opcional: ela guarda seus amigos, seu histórico e seus rankings.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "Um projeto não oficial, por enquanto",
      paragraphs: [
        "Play Board Games Online não é um site oficial. É um projeto paralelo, e os jogos que você joga aqui pertencem aos seus autores e às suas editoras.",
        "Eu adoraria que ele se tornasse oficial, de mãos dadas com as editoras, para que os jogos delas possam ser jogados online do jeito certo. Se você trabalha em um desses jogos, vou adorar conversar.",
      ],
    },
    who: {
      id: "who",
      heading: "Quem está por trás",
      paragraphs: ["Uma pessoa só: {author}. Sem equipe, sem empresa: alguém que ama jogos de tabuleiro e constrói este site nas horas vagas."],
    },
    principles: {
      id: "principles",
      heading: "O que eu valorizo",
      items: [
        { lead: "Só gente de verdade.", text: "Nenhum bot de IA na mesa: você joga com pessoas, e é isso que importa." },
        { lead: "Grátis, sem instalar nada.", text: "Um navegador e um link são tudo de que você precisa." },
        { lead: "Fiel aos jogos.", text: "O visual de cada mesa vem do material do próprio jogo, e as regras, do seu manual." },
        { lead: "Um pouco melhor a cada semana.", text: "Cada mudança fica registrada nas novidades." },
      ],
    },
    whatsNew: { heading: "Novidades", link: "Ler as novidades" },
    publisher: { line: "Você trabalha em uma editora? Vou adorar ter notícias suas.", button: "Fale comigo" },
  },
  ko: {
    title: "소개",
    lead: "Play Board Games Online은 클릭 한 번으로 여는 게임 테이블이에요. 3D 보드게임을 규칙 걱정 없이, 계정 만들 필요도 설치할 필요도 없이 즐길 수 있어요.",
    idea: {
      id: "idea",
      heading: "멀리 있어도 함께 플레이해요",
      paragraphs: [
        "이 사이트는 같은 테이블에 둘러앉을 수 없을 때도 함께 게임하고 싶은 친구들을 위해 만들었어요. 여기서 중요한 건 진짜 게임의 밤 같은 느낌이에요. 손에 쥐는 카드, 박스 색을 입은 테이블, 모두가 숨을 죽이는 작은 순간들.",
        "3D는 바로 그걸 위해 있어요. 친구들이 어디에 있든, 마주 앉아 게임할 때의 친밀함과 분위기를 되살리기 위해서요.",
      ],
    },
    how: {
      id: "how-it-works",
      heading: "이용 방법",
      paragraphs: [
        "게임을 고르고, 테이블을 열고, 친구들에게 링크를 보내세요. 닉네임만으로 게스트로 플레이할 수 있어요. 계정도 다운로드도 필요 없고, 모든 게 브라우저에서 돌아가요.",
        "규칙은 이미 들어 있어요. 게임이 카드를 나눠 주고, 점수를 세고, 할 수 있는 행동을 보여 줘서 규칙서를 뒤지는 대신 수다 떨고 웃을 수 있어요. 계정은 선택이에요. 친구, 전적, 랭크를 저장해 줘요.",
      ],
    },
    unofficial: {
      id: "unofficial",
      heading: "아직은 비공식 프로젝트예요",
      paragraphs: [
        "Play Board Games Online은 공식 사이트가 아니에요. 개인 사이드 프로젝트이고, 여기서 즐기는 게임들은 원작자와 출판사의 것이에요.",
        "언젠가 출판사와 손잡고 공식 서비스가 되어, 그들의 게임을 온라인에서 제대로 즐길 수 있게 되면 정말 좋겠어요. 이 게임들 중 하나에 참여하고 있다면, 꼭 이야기 나누고 싶어요.",
      ],
    },
    who: {
      id: "who",
      heading: "만든 사람",
      paragraphs: ["딱 한 사람이에요: {author}. 팀도 회사도 없어요. 보드게임을 사랑하고 틈틈이 이 사이트를 만드는 사람이에요."],
    },
    principles: {
      id: "principles",
      heading: "지키고 싶은 것들",
      items: [
        { lead: "진짜 사람들만.", text: "테이블에 AI 봇은 없어요. 사람과 함께 플레이하는 것, 그게 핵심이에요." },
        { lead: "무료, 설치 없이.", text: "브라우저와 링크만 있으면 돼요." },
        { lead: "게임에 충실하게.", text: "각 테이블의 모습은 게임 자체의 구성물에서, 규칙은 규칙서에서 가져와요." },
        { lead: "매주 조금씩 더 좋게.", text: "모든 변경 사항은 업데이트 소식에 기록해요." },
      ],
    },
    whatsNew: { heading: "업데이트 소식", link: "업데이트 소식 보기" },
    publisher: { line: "출판사에서 일하고 계신가요? 연락 주시면 정말 기쁠 거예요.", button: "연락하기" },
  },
}
