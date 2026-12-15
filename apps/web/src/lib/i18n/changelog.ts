import type { SiteLocale } from "./locales"

// The changelog of the site (`/changelog`, `/fr/changelog`…): what changed for the players, one dated entry per day that something shipped, the newest first, written in every language of the hub's
// pages. The owner's voice (2026-12-15), after Arc's release notes: a date and one short paragraph, no title, no list, no picture; it says hello in its first sentence (the cards skip it: `summaryOf`), tells what changed in plain words, in the first
// person (one person makes the site), and says goodbye. An entry is added at the top of `CHANGELOG`, in all twelve languages (`i18n.test.ts` refuses one that lacks a language). Only what a player
// sees: the gamemaster, the docs and the code's own changes stay out.

export type ChangelogEntry = {
  /** The entry's anchor on the page, `#<id>`: stable once published, since links point at it. */
  id: string
  /** The day it went out, `YYYY-MM-DD`. */
  date: string
  /** The entry's paragraph, in each language. */
  texts: Record<SiteLocale, string>
}

/** A short line of an entry, for a card (the home's "What's new", the cards of About): its sentences after the greeting that opens every entry, up to about `max` characters (at least one full sentence past a very short one), cut at the end of a sentence. */
export function summaryOf(text: string, max = 180): string {
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]+\s*/g) ?? [text]
  let summary = ""
  for (const sentence of sentences.length > 1 ? sentences.slice(1) : sentences) {
    if (summary.length > 60 && (summary + sentence).length > max) break
    summary += sentence
  }
  return summary.trim()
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
    id: "2026-12-15",
    date: "2026-12-15",
    texts: {
      en: "Good evening, and thanks for playing! A big one today. Every game now opens with a little opening ritual, and the end of a round and of a game finally get their moment, with a brand-new end-of-game window: podium, scores and rematch in one place. Each table now wears the colours and the material of its game's box. In Courtisans and Odin, you can drag your cards onto the table, and Courtisans tells you what's left to place on your turn. The game aids, like a peek at the discard pile or greyed-out cards you can't play, can be switched off in Settings › Helpers. Oh, and the cookie banner has stopped pushing the page around. See you at the table!",
      fr: "Bonsoir, et merci de jouer ! Une grosse mise à jour aujourd'hui. Chaque partie s'ouvre maintenant sur un petit rituel d'ouverture, et la fin d'une manche comme celle d'une partie ont enfin leur moment, avec une toute nouvelle fenêtre de fin de partie : podium, scores et revanche au même endroit. Chaque table porte désormais les couleurs et la matière de la boîte de son jeu. Dans Courtisans et Odin, tu peux glisser tes cartes sur la table, et Courtisans te dit ce qu'il te reste à poser pendant ton tour. Les aides de jeu, comme un coup d'œil à la défausse ou les cartes injouables grisées, se désactivent dans Paramètres › Helpers. Et le bandeau des cookies ne pousse plus la page. On se retrouve à table !",
      es: "¡Buenas noches, y gracias por jugar! Hoy toca una actualización grande. Cada partida empieza ahora con un pequeño ritual de apertura, y el final de una ronda y el de una partida por fin tienen su momento, con una ventana de fin de partida totalmente nueva: podio, puntuaciones y revancha en un solo lugar. Cada mesa lleva ahora los colores y el material de la caja de su juego. En Courtisans y Odin puedes arrastrar tus cartas a la mesa, y Courtisans te dice lo que te queda por colocar en tu turno. Las ayudas de juego, como echar un vistazo al descarte o ver en gris las cartas que no puedes jugar, se desactivan en Ajustes › Helpers. Y el aviso de cookies ya no empuja la página. ¡Nos vemos en la mesa!",
      de: "Guten Abend, und danke fürs Spielen! Heute gibt es ein großes Update. Jede Partie beginnt jetzt mit einem kleinen Eröffnungsritual, und das Ende einer Runde und einer Partie bekommen endlich ihren Moment, mit einem ganz neuen Fenster am Spielende: Siegertreppchen, Punkte und Revanche an einem Ort. Jeder Tisch trägt jetzt die Farben und das Material der Schachtel seines Spiels. In Courtisans und Odin kannst du deine Karten auf den Tisch ziehen, und Courtisans sagt dir, was du in deinem Zug noch legen musst. Die Spielhilfen, etwa ein Blick auf den Ablagestapel oder ausgegraute Karten, die du nicht spielen kannst, lassen sich unter Einstellungen › Helpers abschalten. Und das Cookie-Banner schiebt die Seite nicht mehr herum. Wir sehen uns am Tisch!",
      zh: "晚上好，感谢你来玩！今天的更新不小。每局游戏现在都以一段小小的开场仪式开始，一轮结束和整局结束也终于有了属于自己的时刻，还有全新的终局窗口：领奖台、得分和再来一局都在一处。每张桌子现在都换上了所属游戏盒子的颜色和材质。在 Courtisans 和 Odin 中，你可以把牌拖到桌上，Courtisans 还会提示你本回合还需放置什么。游戏辅助，比如查看弃牌堆、把无法打出的牌置灰，都可以在「设置 › Helpers」中关闭。另外，Cookie 提示条不会再挤动页面了。桌边见！",
      ja: "こんばんは、遊んでくれてありがとう！今日は大きなアップデートです。すべてのゲームが小さなオープニングの演出で始まるようになり、ラウンドの終わりとゲームの終わりにもちゃんと見せ場ができました。新しいゲーム終了ウィンドウでは、表彰台、スコア、再戦がひとつにまとまっています。各テーブルは、そのゲームの箱の色と質感をまとうようになりました。Courtisans と Odin ではカードをテーブルへドラッグでき、Courtisans は手番で残りの配置を教えてくれます。捨て札の確認や出せないカードのグレー表示などのゲーム補助は、設定 › Helpers でオフにできます。それから、Cookie のバナーがページを押しのけなくなりました。テーブルで会いましょう！",
      ru: "Добрый вечер, и спасибо, что играешь! Сегодня большое обновление. Каждая партия теперь начинается с небольшого вступительного ритуала, а конец раунда и конец партии наконец получили свой момент, вместе с совершенно новым окном конца партии: пьедестал, очки и реванш в одном месте. Каждый стол теперь в цветах и фактуре коробки своей игры. В Courtisans и Odin карты можно перетаскивать на стол, а Courtisans подсказывает, что ещё нужно выложить за ход. Игровые подсказки, например просмотр сброса или серые карты, которые нельзя сыграть, отключаются в «Настройки › Helpers». И баннер cookie больше не сдвигает страницу. До встречи за столом!",
      ar: "مساء الخير، وشكرًا لأنك تلعب! تحديث كبير اليوم. تبدأ كل مباراة الآن بطقس افتتاحي صغير، ونهاية الجولة ونهاية المباراة صار لهما أخيرًا لحظتهما، مع نافذة جديدة كليًا لنهاية المباراة: منصة الفائزين والنقاط وإعادة المباراة في مكان واحد. كل طاولة ترتدي الآن ألوان علبة لعبتها وخامتها. في Courtisans وOdin يمكنك سحب أوراقك إلى الطاولة، وتخبرك Courtisans بما تبقى عليك وضعه في دورك. مساعدات اللعب، مثل نظرة على كومة المهملات أو تظليل الأوراق التي لا يمكنك لعبها، يمكن إيقافها من الإعدادات › Helpers. وشريط ملفات تعريف الارتباط لم يعد يزيح الصفحة. نلتقي على الطاولة!",
      bn: "শুভ সন্ধ্যা, আর খেলার জন্য ধন্যবাদ! আজকের আপডেটটা বড়। প্রতিটি খেলা এখন একটা ছোট্ট সূচনা-আচার দিয়ে শুরু হয়, আর রাউন্ডের শেষ ও খেলার শেষ অবশেষে নিজেদের মুহূর্ত পেয়েছে, সঙ্গে একদম নতুন খেলা শেষের উইন্ডো: পোডিয়াম, স্কোর আর রিম্যাচ এক জায়গায়। প্রতিটি টেবিল এখন তার গেমের বাক্সের রং আর উপকরণে সাজানো। Courtisans আর Odin-এ তুমি কার্ড টেনে টেবিলে রাখতে পারো, আর Courtisans তোমার চালে কী রাখা বাকি তা বলে দেয়। খেলার সহায়তা, যেমন বাতিল স্তূপে এক নজর বা খেলা যায় না এমন কার্ড ধূসর করা, সেটিংস › Helpers-এ বন্ধ করা যায়। আর কুকি ব্যানার আর পাতাকে ঠেলে সরায় না। টেবিলে দেখা হবে!",
      hi: "शुभ संध्या, और खेलने के लिए धन्यवाद! आज का अपडेट बड़ा है। हर गेम अब एक छोटी-सी शुरुआती रस्म से शुरू होता है, और राउंड का अंत और गेम का अंत आख़िरकार अपना पल पाते हैं, एक बिलकुल नई गेम-समाप्ति विंडो के साथ: पोडियम, स्कोर और दोबारा खेलना, सब एक जगह। हर टेबल अब अपने गेम के डिब्बे के रंगों और बनावट में है। Courtisans और Odin में आप कार्ड खींचकर टेबल पर रख सकते हैं, और Courtisans बताता है कि आपकी बारी में क्या रखना बाकी है। खेल की मदद, जैसे डिस्कार्ड पाइल पर एक नज़र या न खेले जा सकने वाले कार्ड धूसर दिखना, सेटिंग्स › Helpers में बंद की जा सकती है। और कुकी बैनर अब पेज को नहीं खिसकाता। टेबल पर मिलते हैं!",
      pt: "Boa noite, e obrigado por jogar! Hoje a atualização é grande. Cada partida agora começa com um pequeno ritual de abertura, e o fim de uma rodada e o de uma partida finalmente ganharam seu momento, com uma janela de fim de partida totalmente nova: pódio, pontuações e revanche no mesmo lugar. Cada mesa agora veste as cores e o material da caixa do seu jogo. Em Courtisans e Odin, você pode arrastar suas cartas para a mesa, e Courtisans mostra o que ainda falta colocar no seu turno. As ajudas de jogo, como espiar o descarte ou ver em cinza as cartas que você não pode jogar, podem ser desligadas em Configurações › Helpers. E o aviso de cookies parou de empurrar a página. Até a próxima rodada!",
      ko: "좋은 저녁이에요, 플레이해 주셔서 고마워요! 오늘은 큰 업데이트예요. 이제 모든 게임이 짧은 오프닝 연출로 시작하고, 라운드와 게임의 끝에도 드디어 제 순간이 생겼어요. 완전히 새로운 게임 종료 창에서 시상대, 점수, 재대결을 한곳에서 볼 수 있어요. 테이블마다 그 게임 박스의 색과 질감을 입었어요. Courtisans와 Odin에서는 카드를 테이블로 끌어다 놓을 수 있고, Courtisans는 내 차례에 남은 배치를 알려 줘요. 버린 카드 엿보기나 낼 수 없는 카드 회색 처리 같은 게임 도우미는 설정 › Helpers에서 끌 수 있어요. 그리고 쿠키 배너가 더 이상 페이지를 밀어내지 않아요. 테이블에서 만나요!",
    },
  },
  {
    id: "2026-12-14",
    date: "2026-12-14",
    texts: {
      en: "Hi again! Today was all about feel. Cards in every game now move with a softer, livelier touch: they glide, settle and land with a little more life. Love Letter got a tidier play area too, and you can now aim at a player directly, right at their seat. Have a good game!",
      fr: "Re-bonjour ! Aujourd'hui, tout tournait autour des sensations. Dans tous les jeux, les cartes bougent maintenant avec plus de douceur et de vie : elles glissent, se posent et atterrissent avec un peu plus de caractère. Love Letter a aussi une zone de jeu mieux rangée, et tu peux maintenant viser un joueur directement, à sa place. Bonne partie !",
      es: "¡Hola de nuevo! Hoy todo iba de sensaciones. En todos los juegos, las cartas se mueven ahora con un toque más suave y con más vida: se deslizan, se asientan y aterrizan con un poco más de carácter. Love Letter también tiene una zona de juego más ordenada, y ahora puedes apuntar a un jugador directamente, en su sitio. ¡Buena partida!",
      de: "Hallo nochmal! Heute ging es ganz ums Gefühl. In allen Spielen bewegen sich die Karten jetzt weicher und lebendiger: Sie gleiten, kommen zur Ruhe und landen mit ein bisschen mehr Leben. Love Letter hat außerdem einen aufgeräumteren Spielbereich, und du kannst jetzt direkt auf einen Mitspieler zielen, genau an seinem Platz. Gutes Spiel!",
      zh: "又见面了！今天的主题是手感。所有游戏里的卡牌现在都动得更柔和、更有生气：滑动、落定、落地都多了一点活力。Love Letter 的出牌区也更整洁了，现在你可以直接在玩家的座位上指定他。玩得开心！",
      ja: "また会えましたね！今日のテーマは手ざわりです。すべてのゲームで、カードの動きがよりやわらかく、生き生きとしました。すべり、落ち着き、着地するときに、少しだけ表情が増えています。Love Letter はプレイエリアがすっきりし、相手の席で直接その人を指定できるようになりました。よいゲームを！",
      ru: "Снова привет! Сегодня всё было про ощущения. Во всех играх карты теперь двигаются мягче и живее: скользят, ложатся и приземляются с чуть большим характером. В Love Letter стало аккуратнее игровое поле, и теперь можно указать игрока прямо на его месте. Хорошей игры!",
      ar: "أهلًا من جديد! كان اليوم كله عن الإحساس. في كل الألعاب، تتحرك الأوراق الآن بلمسة أنعم وأكثر حيوية: تنزلق وتستقر وتهبط بقليل من الروح الإضافية. وصارت منطقة اللعب في Love Letter أكثر ترتيبًا، ويمكنك الآن استهداف لاعب مباشرة، في مكانه. لعبًا ممتعًا!",
      bn: "আবার দেখা হলো! আজকের সবটাই ছিল অনুভূতি নিয়ে। সব গেমে কার্ড এখন আরও কোমল আর প্রাণবন্তভাবে নড়ে: পিছলে যায়, থিতু হয়, আর একটু বেশি প্রাণ নিয়ে নামে। Love Letter-এর খেলার জায়গাও এখন আরও গোছানো, আর তুমি এখন সরাসরি কোনো খেলোয়াড়ের জায়গায় গিয়ে তাকে লক্ষ্য করতে পারো। ভালো খেলো!",
      hi: "फिर से नमस्ते! आज सब कुछ एहसास के बारे में था। हर गेम में कार्ड अब ज़्यादा नरमी और जीवंतता से चलते हैं: वे फिसलते हैं, ठहरते हैं और थोड़े ज़्यादा जोश के साथ उतरते हैं। Love Letter का खेल का हिस्सा भी अब ज़्यादा साफ़-सुथरा है, और अब आप किसी खिलाड़ी को सीधे उसकी जगह पर निशाना बना सकते हैं। अच्छा खेलें!",
      pt: "Oi de novo! Hoje o assunto foi a sensação. Em todos os jogos, as cartas agora se movem com um toque mais suave e cheio de vida: deslizam, se acomodam e pousam com um pouco mais de personalidade. Love Letter também ganhou uma área de jogo mais arrumada, e agora você pode mirar em um jogador direto no lugar dele. Bom jogo!",
      ko: "또 만났네요! 오늘은 손맛에 집중했어요. 이제 모든 게임에서 카드가 더 부드럽고 생동감 있게 움직여요. 미끄러지고, 자리 잡고, 내려앉을 때 조금 더 살아 있어요. Love Letter는 플레이 영역이 더 깔끔해졌고, 이제 플레이어의 자리에서 바로 지목할 수 있어요. 즐거운 게임 되세요!",
    },
  },
  {
    id: "2026-12-13",
    date: "2026-12-13",
    texts: {
      en: "Hello, and welcome to the beta! Every live game now wears a small Beta badge: everything works, and I polish a little more every day. Hover a card with a power in Flip 7, Flip 7: With a Vengeance, Courtisans or Skull King, and it tells you what it does. Games that aren't out yet have a “Notify me when it's live” button, so you won't miss them. In Love Letter, you now pick a card and play it in the middle, and whatever you secretly look at shows up right in front of you. Talk soon!",
      fr: "Bonjour, et bienvenue dans la bêta ! Chaque jeu en ligne porte maintenant un petit badge Bêta : tout fonctionne, et je peaufine un peu plus chaque jour. Survole une carte à pouvoir dans Flip 7, Flip 7: With a Vengeance, Courtisans ou Skull King, et elle te dit ce qu'elle fait. Les jeux pas encore sortis ont un bouton « Préviens-moi quand il sort », pour ne pas les rater. Dans Love Letter, tu choisis maintenant une carte et tu la joues au centre, et ce que tu regardes en secret s'affiche juste devant toi. À très vite !",
      es: "¡Hola, y bienvenido a la beta! Cada juego disponible lleva ahora una pequeña insignia Beta: todo funciona, y lo pulo un poco más cada día. Pasa el cursor por una carta con poder en Flip 7, Flip 7: With a Vengeance, Courtisans o Skull King, y te dirá lo que hace. Los juegos que aún no han salido tienen un botón «Avísame cuando salga», para que no te los pierdas. En Love Letter, ahora eliges una carta y la juegas en el centro, y lo que miras en secreto aparece justo delante de ti. ¡Hasta pronto!",
      de: "Hallo, und willkommen in der Beta! Jedes spielbare Spiel trägt jetzt ein kleines Beta-Abzeichen: Alles funktioniert, und ich feile jeden Tag ein bisschen mehr daran. Fahr in Flip 7, Flip 7: With a Vengeance, Courtisans oder Skull King über eine Karte mit Kraft, und sie sagt dir, was sie tut. Spiele, die noch nicht erschienen sind, haben einen Knopf „Benachrichtige mich zum Start“, damit du sie nicht verpasst. In Love Letter wählst du jetzt eine Karte und spielst sie in der Mitte, und was du heimlich ansiehst, erscheint direkt vor dir. Bis bald!",
      zh: "你好，欢迎来到公测！每款已上线的游戏现在都带着一个小小的 Beta 标记：一切都能正常运行，我每天都会再打磨一点。在 Flip 7、Flip 7: With a Vengeance、Courtisans 或 Skull King 中，把鼠标悬停在有能力的牌上，它就会告诉你它的作用。尚未推出的游戏有了「上线时通知我」按钮，让你不会错过。在 Love Letter 中，现在你先选一张牌，再在中央打出，你偷偷查看的内容会直接出现在你面前。回头见！",
      ja: "こんにちは、ベータへようこそ！公開中のゲームにはすべて小さな Beta バッジが付きました。ちゃんと動きますし、毎日少しずつ磨いています。Flip 7、Flip 7: With a Vengeance、Courtisans、Skull King では、能力のあるカードにカーソルを合わせると、その効果を教えてくれます。まだ公開されていないゲームには「公開されたら通知」ボタンが付いたので、見逃しません。Love Letter では、カードを選んでから中央に出すようになり、こっそり見た内容は目の前に表示されます。またね！",
      ru: "Привет, и добро пожаловать в бету! У каждой доступной игры теперь есть маленький значок Beta: всё работает, и я каждый день немного шлифую. Наведи курсор на карту со свойством в Flip 7, Flip 7: With a Vengeance, Courtisans или Skull King, и она расскажет, что делает. У игр, которые ещё не вышли, появилась кнопка «Сообщить о выходе», чтобы ты их не пропустил. В Love Letter теперь выбираешь карту и играешь её в центре, а то, что ты смотришь тайно, появляется прямо перед тобой. До скорого!",
      ar: "مرحبًا، وأهلًا بك في النسخة التجريبية! كل لعبة متاحة تحمل الآن شارة Beta صغيرة: كل شيء يعمل، وأنا أصقله قليلًا كل يوم. مرّر المؤشر على ورقة لها قدرة في Flip 7 أو Flip 7: With a Vengeance أو Courtisans أو Skull King، وستخبرك بما تفعله. للألعاب التي لم تصدر بعد زر «أعلمني عند الإطلاق»، كي لا تفوتك. وفي Love Letter، صرت تختار ورقة ثم تلعبها في الوسط، وما تنظر إليه سرًا يظهر أمامك مباشرة. إلى اللقاء قريبًا!",
      bn: "হ্যালো, আর বেটায় স্বাগতম! চালু থাকা প্রতিটি গেমে এখন একটা ছোট্ট Beta ব্যাজ: সবকিছু কাজ করে, আর আমি প্রতিদিন একটু একটু করে ঘষামাজা করি। Flip 7, Flip 7: With a Vengeance, Courtisans বা Skull King-এ ক্ষমতাওয়ালা কার্ডের ওপর পয়েন্টার রাখো, সে বলে দেবে কী করে। যে গেমগুলো এখনো আসেনি, সেগুলোতে “চালু হলে জানিও” বোতাম আছে, যাতে তুমি মিস না করো। Love Letter-এ এখন তুমি একটা কার্ড বেছে মাঝখানে খেলো, আর গোপনে যা দেখো তা ঠিক তোমার সামনে দেখা যায়। শিগগিরই দেখা হবে!",
      hi: "नमस्ते, और बीटा में आपका स्वागत है! हर उपलब्ध गेम पर अब एक छोटा Beta बैज है: सब कुछ चलता है, और मैं हर दिन इसे थोड़ा और निखारता हूँ। Flip 7, Flip 7: With a Vengeance, Courtisans या Skull King में शक्ति वाले कार्ड पर पॉइंटर ले जाएँ, और वह बता देगा कि क्या करता है। जो गेम अभी नहीं आए, उन पर “लाइव होने पर बताएँ” बटन है, ताकि आप उन्हें न चूकें। Love Letter में अब आप एक कार्ड चुनकर बीच में खेलते हैं, और जो आप छिपकर देखते हैं वह ठीक आपके सामने दिखता है। जल्द मिलते हैं!",
      pt: "Olá, e bem-vindo à beta! Cada jogo disponível agora tem um pequeno selo Beta: tudo funciona, e eu dou uma lapidada a mais todo dia. Passe o cursor sobre uma carta com poder em Flip 7, Flip 7: With a Vengeance, Courtisans ou Skull King, e ela conta o que faz. Os jogos que ainda não saíram têm um botão “Avise-me quando lançar”, para você não perder. Em Love Letter, agora você escolhe uma carta e a joga no centro, e o que você olha em segredo aparece bem na sua frente. Até logo!",
      ko: "안녕하세요, 베타에 오신 걸 환영해요! 이제 공개된 모든 게임에 작은 Beta 배지가 붙어요. 모든 게 잘 돌아가고, 매일 조금씩 더 다듬고 있어요. Flip 7, Flip 7: With a Vengeance, Courtisans, Skull King에서 능력이 있는 카드에 마우스를 올리면 무슨 효과인지 알려 줘요. 아직 나오지 않은 게임에는 '출시되면 알려 주기' 버튼이 생겨서 놓치지 않을 거예요. Love Letter에서는 이제 카드를 고른 뒤 가운데에 내고, 몰래 본 내용은 바로 눈앞에 나타나요. 또 만나요!",
    },
  },
]
