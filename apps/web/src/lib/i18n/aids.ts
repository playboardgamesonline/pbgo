import type { Aid } from "@pbgo/core/lib/aids"
import type { SiteLocale } from "./locales"

// The aids of the games as Settings › Helpers lists them, in each language of the hub: what each is called and what it does. English is `AIDS`'s own (`@pbgo/core/lib/aids`); French, Spanish and German say what the menu of a game
// says (`UI_TEXTS` of `@pbgo/studio-kit`). Arabic, Bengali and Hindi want a native reader's pass.

type AidWords = { label: string; description: string }

export const AID_TEXTS: Record<Exclude<SiteLocale, "en">, Record<Aid, AidWords>> = {
  fr: {
    "card-powers": { label: "Pouvoir des cartes", description: "Ce que fait une carte, au-dessus de ta main, quand tu la regardes ou la choisis." },
    "clue-notes": { label: "Mémoire des indices", description: "Tes cartes gardent ce que les autres joueurs t'ont dit d'elles." },
    "guess-hints": { label: "Choix impossibles grisés", description: "Quand tu nommes une carte, celles qui ne peuvent plus être la bonne sont grisées." },
    "discard-view": { label: "Voir la défausse", description: "Les cartes de la défausse, dans une petite fenêtre au-dessus de la pile quand tu la survoles." },
    "unplayable-cards": { label: "Cartes injouables", description: "Les cartes de ta main qui ne peuvent pas être jouées maintenant sont grisées." },
  },
  es: {
    "card-powers": { label: "Poder de las cartas", description: "Lo que hace una carta, encima de tu mano, cuando la miras o la eliges." },
    "clue-notes": { label: "Memoria de pistas", description: "Tus cartas guardan lo que los otros jugadores te dijeron de ellas." },
    "guess-hints": { label: "Opciones descartadas", description: "Cuando nombras una carta, las que ya no pueden ser la correcta aparecen en gris." },
    "discard-view": { label: "Ver el descarte", description: "Las cartas del descarte, en una pequeña ventana sobre el montón al pasar el puntero." },
    "unplayable-cards": { label: "Cartas injugables", description: "Las cartas de tu mano que no se pueden jugar ahora aparecen en gris." },
  },
  de: {
    "card-powers": { label: "Kartenfähigkeiten", description: "Was eine Karte bewirkt, über deiner Hand, wenn du sie ansiehst oder wählst." },
    "clue-notes": { label: "Hinweis-Gedächtnis", description: "Deine Karten behalten, was dir die anderen Spieler über sie gesagt haben." },
    "guess-hints": { label: "Ausgeschlossene Optionen", description: "Wenn du eine Karte nennst, sind die, die nicht mehr stimmen können, ausgegraut." },
    "discard-view": { label: "Ablagestapel ansehen", description: "Die Karten des Ablagestapels, in einem kleinen Fenster darüber, wenn du darauf zeigst." },
    "unplayable-cards": { label: "Nicht spielbare Karten", description: "Die Karten deiner Hand, die jetzt nicht gespielt werden können, sind ausgegraut." },
  },
  zh: {
    "card-powers": { label: "卡牌能力", description: "查看或选中一张牌时，在手牌上方显示它的效果。" },
    "clue-notes": { label: "线索记忆", description: "你的牌会记住其他玩家告诉你的信息。" },
    "guess-hints": { label: "已排除的选项", description: "指定一张牌时，不可能正确的牌会变灰。" },
    "discard-view": { label: "弃牌堆", description: "指向弃牌堆时，在上方的小窗口中显示其中的牌。" },
    "unplayable-cards": { label: "不可打出的牌", description: "手牌中现在不能打出的牌会变灰。" },
  },
  ja: {
    "card-powers": { label: "カードの効果", description: "カードを見たり選んだりすると、手札の上に効果が表示されます。" },
    "clue-notes": { label: "ヒントの記憶", description: "他のプレイヤーから教わったことが、自分のカードに残ります。" },
    "guess-hints": { label: "除外された選択肢", description: "カードを宣言するとき、もうあり得ないものは灰色になります。" },
    "discard-view": { label: "捨て札", description: "捨て札を指すと、その上の小さなウィンドウにカードが表示されます。" },
    "unplayable-cards": { label: "出せないカード", description: "手札のうち、今は出せないカードが灰色になります。" },
  },
  ru: {
    "card-powers": { label: "Свойства карт", description: "Что делает карта: над рукой, когда ты смотришь на неё или выбираешь её." },
    "clue-notes": { label: "Память подсказок", description: "Твои карты хранят то, что сказали о них другие игроки." },
    "guess-hints": { label: "Исключённые варианты", description: "Когда ты называешь карту, те, что уже не могут подойти, становятся серыми." },
    "discard-view": { label: "Сброс", description: "Карты сброса в маленьком окне над стопкой, когда ты на неё наводишь." },
    "unplayable-cards": { label: "Неиграбельные карты", description: "Карты в руке, которые сейчас нельзя сыграть, становятся серыми." },
  },
  ar: {
    "card-powers": { label: "قدرات البطاقات", description: "ما تفعله البطاقة، فوق يدك، عندما تنظر إليها أو تختارها." },
    "clue-notes": { label: "ذاكرة التلميحات", description: "تحتفظ بطاقاتك بما أخبرك به اللاعبون الآخرون عنها." },
    "guess-hints": { label: "الخيارات المستبعدة", description: "عندما تسمّي بطاقة، تظهر البطاقات التي لم تعد ممكنة باللون الرمادي." },
    "discard-view": { label: "كومة المهملات", description: "بطاقات كومة المهملات في نافذة صغيرة فوقها عندما تشير إليها." },
    "unplayable-cards": { label: "بطاقات لا يمكن لعبها", description: "تظهر بطاقات يدك التي لا يمكن لعبها الآن باللون الرمادي." },
  },
  bn: {
    "card-powers": { label: "কার্ডের ক্ষমতা", description: "কোনো কার্ড দেখলে বা বাছলে, তোমার হাতের উপরে সেটির কাজ দেখায়।" },
    "clue-notes": { label: "ইঙ্গিতের স্মৃতি", description: "অন্য খেলোয়াড়েরা তোমার কার্ড সম্পর্কে যা বলেছে, কার্ডগুলো তা মনে রাখে।" },
    "guess-hints": { label: "বাদ পড়া বিকল্প", description: "কোনো কার্ডের নাম বলার সময়, যেগুলো আর সঠিক হতে পারে না সেগুলো ধূসর হয়ে যায়।" },
    "discard-view": { label: "ফেলা কার্ডের স্তূপ", description: "স্তূপটি নির্দেশ করলে তার উপরে ছোট একটি জানালায় ফেলা কার্ডগুলো দেখায়।" },
    "unplayable-cards": { label: "খেলা যায় না এমন কার্ড", description: "তোমার হাতের যে কার্ড এখন খেলা যায় না, সেগুলো ধূসর হয়ে যায়।" },
  },
  hi: {
    "card-powers": { label: "कार्ड की शक्तियाँ", description: "कार्ड को देखने या चुनने पर, तुम्हारे हाथ के ऊपर दिखता है कि वह क्या करता है।" },
    "clue-notes": { label: "संकेतों की याद", description: "दूसरे खिलाड़ियों ने तुम्हारे कार्ड के बारे में जो बताया, कार्ड उसे याद रखते हैं।" },
    "guess-hints": { label: "हटाए गए विकल्प", description: "जब तुम किसी कार्ड का नाम लेते हो, तो जो अब सही नहीं हो सकते वे धूसर हो जाते हैं।" },
    "discard-view": { label: "फेंके गए कार्ड", description: "ढेर की ओर इशारा करने पर उसके ऊपर एक छोटी विंडो में फेंके गए कार्ड दिखते हैं।" },
    "unplayable-cards": { label: "न खेले जा सकने वाले कार्ड", description: "तुम्हारे हाथ के जो कार्ड अभी नहीं खेले जा सकते, वे धूसर हो जाते हैं।" },
  },
  pt: {
    "card-powers": { label: "Poderes das cartas", description: "O que uma carta faz, acima da sua mão, quando você olha para ela ou a escolhe." },
    "clue-notes": { label: "Memória de pistas", description: "Suas cartas guardam o que os outros jogadores disseram sobre elas." },
    "guess-hints": { label: "Opções descartadas", description: "Quando você nomeia uma carta, as que não podem mais ser a certa ficam cinza." },
    "discard-view": { label: "Pilha de descarte", description: "As cartas do descarte, em uma pequena janela sobre a pilha quando você aponta para ela." },
    "unplayable-cards": { label: "Cartas não jogáveis", description: "As cartas da sua mão que não podem ser jogadas agora ficam cinza." },
  },
  ko: {
    "card-powers": { label: "카드 능력", description: "카드를 보거나 고르면 손패 위에 카드의 효과가 표시돼요." },
    "clue-notes": { label: "힌트 기억", description: "다른 플레이어가 알려준 내용을 내 카드가 기억해요." },
    "guess-hints": { label: "제외된 선택지", description: "카드를 지목할 때 더 이상 정답일 수 없는 카드는 회색으로 표시돼요." },
    "discard-view": { label: "버린 카드 더미", description: "더미를 가리키면 그 위 작은 창에 버린 카드가 표시돼요." },
    "unplayable-cards": { label: "낼 수 없는 카드", description: "손패에서 지금 낼 수 없는 카드가 회색으로 표시돼요." },
  },
}

/** What an aid is called and what it does in a language: the English row as it comes for English, or for an aid with no words yet. */
export function aidWords(row: { id: string; label: string; description: string }, locale: SiteLocale): AidWords {
  if (locale === "en") return row
  const texts: Partial<Record<string, AidWords>> = AID_TEXTS[locale]
  return texts[row.id] ?? row
}
