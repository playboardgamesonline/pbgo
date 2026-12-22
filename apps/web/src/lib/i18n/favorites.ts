import type { SiteLocale } from "./locales"

// The words of the star of a favourite game (`GameFavoriteStar`): what a press does, and the toast when the member already has as many favourites as a profile holds.

export type FavoriteTexts = {
  add: string
  remove: string
  /** The toast when the favourites are full: the most a profile holds, and how to make room */
  full: (max: number) => string
  /** The toast when the change could not be saved */
  failed: string
}

export const FAVORITE_TEXTS: Record<SiteLocale, FavoriteTexts> = {
  en: { add: "Add to favorites", remove: "Remove from favorites", full: (max) => `${max} favorite games at most: remove one first.`, failed: "Your favorites could not be saved. Try again." },
  fr: { add: "Ajouter aux favoris", remove: "Retirer des favoris", full: (max) => `${max} jeux favoris au plus : retire d'abord un jeu.`, failed: "Tes favoris n'ont pas pu être enregistrés. Réessaie." },
  es: { add: "Añadir a favoritos", remove: "Quitar de favoritos", full: (max) => `${max} juegos favoritos como máximo: quita uno primero.`, failed: "No se pudieron guardar tus favoritos. Inténtalo de nuevo." },
  de: { add: "Zu Favoriten hinzufügen", remove: "Aus Favoriten entfernen", full: (max) => `Höchstens ${max} Lieblingsspiele: entferne zuerst eines.`, failed: "Deine Favoriten konnten nicht gespeichert werden. Versuch es noch einmal." },
  zh: { add: "加入收藏", remove: "取消收藏", full: (max) => `最多收藏 ${max} 款游戏：请先移除一款。`, failed: "收藏未能保存，请重试。" },
  ja: { add: "お気に入りに追加", remove: "お気に入りから削除", full: (max) => `お気に入りは${max}つまでです。先にひとつ外してください。`, failed: "お気に入りを保存できませんでした。もう一度お試しください。" },
  ru: { add: "Добавить в избранное", remove: "Убрать из избранного", full: (max) => `Не больше ${max} любимых игр: сначала уберите одну.`, failed: "Не удалось сохранить избранное. Попробуйте ещё раз." },
  ar: { add: "إضافة إلى المفضلة", remove: "إزالة من المفضلة", full: (max) => `${max} ألعاب مفضلة على الأكثر: أزل واحدة أولًا.`, failed: "تعذّر حفظ المفضلة. حاول مرة أخرى." },
  bn: { add: "প্রিয়তে যোগ করুন", remove: "প্রিয় থেকে সরান", full: (max) => `সর্বোচ্চ ${max}টি প্রিয় গেম: আগে একটি সরান।`, failed: "আপনার প্রিয় তালিকা সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" },
  hi: { add: "पसंदीदा में जोड़ें", remove: "पसंदीदा से हटाएँ", full: (max) => `ज़्यादा से ज़्यादा ${max} पसंदीदा गेम: पहले एक हटाएँ।`, failed: "आपके पसंदीदा सहेजे नहीं जा सके। फिर से कोशिश करें।" },
  pt: { add: "Adicionar aos favoritos", remove: "Remover dos favoritos", full: (max) => `No máximo ${max} jogos favoritos: remova um primeiro.`, failed: "Não foi possível salvar seus favoritos. Tente novamente." },
  ko: { add: "즐겨찾기에 추가", remove: "즐겨찾기에서 삭제", full: (max) => `즐겨찾기는 최대 ${max}개예요. 먼저 하나를 빼 주세요.`, failed: "즐겨찾기를 저장하지 못했어요. 다시 시도해 주세요." },
}
