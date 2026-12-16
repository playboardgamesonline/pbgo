// What the people credited on a game did, as a screen reader hears it before their names in the credits of a game's page (`creditLines` of `@pbgo/catalog` words them in English: "Designer",
// "Designers", "Publisher"…). One word per role in each language, the same for one person and for several.
import type { SiteLocale } from "./locales"

type Role = "Designer" | "Solo designer" | "Developer" | "Artist" | "Graphic designer" | "Editor" | "Sculptor" | "Writer" | "Insert designer" | "Publisher" | "Released"

const ROLES: Record<Exclude<SiteLocale, "en">, Record<Role, string>> = {
  fr: { Designer: "Auteur", "Solo designer": "Auteur du mode solo", Developer: "Développement", Artist: "Illustration", "Graphic designer": "Graphisme", Editor: "Édition", Sculptor: "Sculpture", Writer: "Textes", "Insert designer": "Thermoformage", Publisher: "Éditeur", Released: "Sortie" },
  es: { Designer: "Autor", "Solo designer": "Autor del modo solitario", Developer: "Desarrollo", Artist: "Ilustración", "Graphic designer": "Diseño gráfico", Editor: "Edición", Sculptor: "Escultura", Writer: "Textos", "Insert designer": "Inserto", Publisher: "Editorial", Released: "Publicado" },
  de: { Designer: "Autor", "Solo designer": "Autor des Solomodus", Developer: "Entwicklung", Artist: "Illustration", "Graphic designer": "Grafik", Editor: "Redaktion", Sculptor: "Figuren", Writer: "Texte", "Insert designer": "Inlay", Publisher: "Verlag", Released: "Erschienen" },
  zh: { Designer: "设计师", "Solo designer": "单人模式设计", Developer: "开发", Artist: "美术", "Graphic designer": "平面设计", Editor: "编辑", Sculptor: "雕塑", Writer: "文案", "Insert designer": "收纳设计", Publisher: "发行商", Released: "发行" },
  ja: { Designer: "デザイナー", "Solo designer": "ソロモードのデザイナー", Developer: "開発", Artist: "アートワーク", "Graphic designer": "グラフィックデザイン", Editor: "編集", Sculptor: "造形", Writer: "テキスト", "Insert designer": "インサート", Publisher: "出版社", Released: "発売" },
  ru: { Designer: "Автор", "Solo designer": "Автор одиночного режима", Developer: "Разработка", Artist: "Иллюстрации", "Graphic designer": "Графический дизайн", Editor: "Редактура", Sculptor: "Скульптор", Writer: "Тексты", "Insert designer": "Органайзер", Publisher: "Издатель", Released: "Год выхода" },
  ar: { Designer: "المصمم", "Solo designer": "مصمم اللعب الفردي", Developer: "التطوير", Artist: "الرسوم", "Graphic designer": "التصميم الجرافيكي", Editor: "التحرير", Sculptor: "النحت", Writer: "النصوص", "Insert designer": "تصميم الحافظة", Publisher: "الناشر", Released: "سنة الإصدار" },
  bn: { Designer: "নকশাকার", "Solo designer": "একক মোডের নকশাকার", Developer: "উন্নয়ন", Artist: "শিল্পী", "Graphic designer": "গ্রাফিক ডিজাইন", Editor: "সম্পাদনা", Sculptor: "ভাস্কর", Writer: "লেখা", "Insert designer": "ইনসার্ট নকশা", Publisher: "প্রকাশক", Released: "প্রকাশ" },
  hi: { Designer: "डिज़ाइनर", "Solo designer": "सोलो मोड डिज़ाइनर", Developer: "विकास", Artist: "कलाकार", "Graphic designer": "ग्राफ़िक डिज़ाइन", Editor: "संपादन", Sculptor: "मूर्तिकार", Writer: "लेखन", "Insert designer": "इनसर्ट डिज़ाइन", Publisher: "प्रकाशक", Released: "रिलीज़" },
  pt: { Designer: "Autor", "Solo designer": "Autor do modo solo", Developer: "Desenvolvimento", Artist: "Ilustração", "Graphic designer": "Design gráfico", Editor: "Edição", Sculptor: "Escultura", Writer: "Textos", "Insert designer": "Insert", Publisher: "Editora", Released: "Lançamento" },
  ko: { Designer: "디자이너", "Solo designer": "솔로 모드 디자이너", Developer: "개발", Artist: "아트", "Graphic designer": "그래픽 디자인", Editor: "편집", Sculptor: "조형", Writer: "텍스트", "Insert designer": "인서트 디자인", Publisher: "출판사", Released: "출시" },
}

/** The label of a line of the credits in `locale`, from its English one ("Designers" → "Auteur"): the English label where the language has none. */
export function creditLabel(label: string, locale: SiteLocale): string {
  if (locale === "en") return label
  const role = (Object.keys(ROLES.fr) as Role[]).find((name) => label === name || label === `${name}s`)
  return role ? ROLES[locale][role] : label
}
