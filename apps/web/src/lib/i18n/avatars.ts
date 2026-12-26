import type { AvatarId } from "@pbgo/accounts"
import type { SiteLocale } from "./locales"

// The names of the pictures a member can wear (`AvatarField`), in each language of the hub: what a screen reader says once the draw stops.

export type AvatarTexts = {
  /** The button that draws another picture. */
  shuffle: string
  /** The picture of their provider. */
  own: string
} & Record<AvatarId, string>

export const AVATAR_TEXTS: Record<SiteLocale, AvatarTexts> = {
  en: { shuffle: "Change picture at random", own: "Your own picture", knight: "Knight", pirate: "Pirate", astronaut: "Astronaut", fox: "Fox", wizard: "Wizard", queen: "Queen", samurai: "Samurai", cat: "Cat" },
  fr: { shuffle: "Changer d'avatar au hasard", own: "Ta photo", knight: "Chevalier", pirate: "Pirate", astronaut: "Spationaute", fox: "Renard", wizard: "Magicien", queen: "Reine", samurai: "Samouraï", cat: "Chat" },
  es: { shuffle: "Cambiar de avatar al azar", own: "Tu imagen", knight: "Caballero", pirate: "Pirata", astronaut: "Astronauta", fox: "Zorro", wizard: "Mago", queen: "Reina", samurai: "Samurái", cat: "Gato" },
  de: { shuffle: "Zufälliges Bild wählen", own: "Dein eigenes Bild", knight: "Ritter", pirate: "Pirat", astronaut: "Astronaut", fox: "Fuchs", wizard: "Zauberer", queen: "Königin", samurai: "Samurai", cat: "Katze" },
  zh: { shuffle: "随机更换头像", own: "你自己的头像", knight: "骑士", pirate: "海盗", astronaut: "宇航员", fox: "狐狸", wizard: "巫师", queen: "女王", samurai: "武士", cat: "猫" },
  ja: { shuffle: "画像をランダムに変更", own: "自分の画像", knight: "騎士", pirate: "海賊", astronaut: "宇宙飛行士", fox: "キツネ", wizard: "魔法使い", queen: "女王", samurai: "侍", cat: "ネコ" },
  ru: { shuffle: "Сменить аватар случайно", own: "Своя картинка", knight: "Рыцарь", pirate: "Пират", astronaut: "Космонавт", fox: "Лиса", wizard: "Волшебник", queen: "Королева", samurai: "Самурай", cat: "Кот" },
  ar: { shuffle: "تغيير الصورة عشوائيًا", own: "صورتك", knight: "فارس", pirate: "قرصان", astronaut: "رائد فضاء", fox: "ثعلب", wizard: "ساحر", queen: "ملكة", samurai: "ساموراي", cat: "قطة" },
  bn: { shuffle: "এলোমেলোভাবে ছবি বদলাও", own: "তোমার নিজের ছবি", knight: "নাইট", pirate: "জলদস্যু", astronaut: "মহাকাশচারী", fox: "শিয়াল", wizard: "জাদুকর", queen: "রানি", samurai: "সামুরাই", cat: "বিড়াল" },
  hi: { shuffle: "तस्वीर बेतरतीब बदलो", own: "तुम्हारी अपनी तस्वीर", knight: "शूरवीर", pirate: "समुद्री डाकू", astronaut: "अंतरिक्ष यात्री", fox: "लोमड़ी", wizard: "जादूगर", queen: "रानी", samurai: "समुराई", cat: "बिल्ली" },
  pt: { shuffle: "Trocar de avatar ao acaso", own: "Sua imagem", knight: "Cavaleiro", pirate: "Pirata", astronaut: "Astronauta", fox: "Raposa", wizard: "Mago", queen: "Rainha", samurai: "Samurai", cat: "Gato" },
  ko: { shuffle: "사진 무작위로 바꾸기", own: "내 사진", knight: "기사", pirate: "해적", astronaut: "우주비행사", fox: "여우", wizard: "마법사", queen: "여왕", samurai: "사무라이", cat: "고양이" },
}
