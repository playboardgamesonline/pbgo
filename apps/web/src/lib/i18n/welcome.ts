import type { CityWords } from "@/components/location-field"
import type { SiteLocale } from "./locales"

// The words of the first page of a new account (`/me/welcome`, `WelcomeForm`) in each language of the hub. Its other fields have the words of the Edit profile window (`EDIT_PROFILE_TEXTS`), and its button those of a game's page.

export type WelcomeTexts = {
  title: string
  description: string
  /** After the name of a field that may stay empty. */
  optional: string
  city: CityWords
}

export const WELCOME_TEXTS: Record<SiteLocale, WelcomeTexts> = {
  en: {
    title: "Take your seat at the table",
    description: "This is how other players will see you.",
    optional: "(optional)",
    city: { label: "City", search: "Search cities...", prompt: "Type the first letters of your city.", none: "No city matches." },
  },
  fr: {
    title: "Installe-toi à la table",
    description: "C'est comme ça que les autres joueurs te verront.",
    optional: "(optionnel)",
    city: { label: "Ville", search: "Rechercher une ville...", prompt: "Tape les premières lettres de ta ville.", none: "Aucune ville trouvée." },
  },
  es: {
    title: "Toma asiento en la mesa",
    description: "Así te verán los demás jugadores.",
    optional: "(opcional)",
    city: { label: "Ciudad", search: "Buscar una ciudad...", prompt: "Escribe las primeras letras de tu ciudad.", none: "Ninguna ciudad coincide." },
  },
  de: {
    title: "Setz dich an den Tisch",
    description: "So sehen dich die anderen Spieler.",
    optional: "(optional)",
    city: { label: "Stadt", search: "Stadt suchen...", prompt: "Gib die ersten Buchstaben deiner Stadt ein.", none: "Keine Stadt gefunden." },
  },
  zh: {
    title: "入座吧",
    description: "其他玩家会这样看到你。",
    optional: "（选填）",
    city: { label: "城市", search: "搜索城市...", prompt: "输入你所在城市的前几个字母。", none: "没有匹配的城市。" },
  },
  ja: {
    title: "テーブルにつこう",
    description: "ほかのプレイヤーにはこう表示されます。",
    optional: "（任意）",
    city: { label: "都市", search: "都市を検索...", prompt: "都市名の最初の数文字を入力してください。", none: "一致する都市がありません。" },
  },
  ru: {
    title: "Займи место за столом",
    description: "Таким тебя увидят другие игроки.",
    optional: "(необязательно)",
    city: { label: "Город", search: "Найти город...", prompt: "Введи первые буквы своего города.", none: "Город не найден." },
  },
  ar: {
    title: "خذ مكانك على الطاولة",
    description: "هكذا سيراك اللاعبون الآخرون.",
    optional: "(اختياري)",
    city: { label: "المدينة", search: "ابحث عن مدينة...", prompt: "اكتب الحروف الأولى من مدينتك.", none: "لا توجد مدينة مطابقة." },
  },
  bn: {
    title: "টেবিলে তোমার জায়গা নাও",
    description: "অন্য খেলোয়াড়রা তোমাকে এভাবেই দেখবে।",
    optional: "(ঐচ্ছিক)",
    city: { label: "শহর", search: "শহর খোঁজো...", prompt: "তোমার শহরের প্রথম কয়েকটি অক্ষর লেখো।", none: "কোনো শহর মেলেনি।" },
  },
  hi: {
    title: "टेबल पर अपनी जगह लो",
    description: "दूसरे खिलाड़ी तुम्हें ऐसे ही देखेंगे।",
    optional: "(वैकल्पिक)",
    city: { label: "शहर", search: "शहर खोजो...", prompt: "अपने शहर के पहले कुछ अक्षर लिखो।", none: "कोई शहर नहीं मिला।" },
  },
  pt: {
    title: "Sente-se à mesa",
    description: "É assim que os outros jogadores vão ver você.",
    optional: "(opcional)",
    city: { label: "Cidade", search: "Buscar cidades...", prompt: "Digite as primeiras letras da sua cidade.", none: "Nenhuma cidade encontrada." },
  },
  ko: {
    title: "테이블에 앉아요",
    description: "다른 플레이어에게 이렇게 보여요.",
    optional: "(선택)",
    city: { label: "도시", search: "도시 검색...", prompt: "도시 이름의 첫 글자를 입력해 주세요.", none: "일치하는 도시가 없어요." },
  },
}
