import type { SiteLocale } from "./locales"

// The words of the mark of a favourite game (`GameFavoriteMark`): what a press does, and the toast when it could not be saved; and of the field of the Edit profile window that picks the games of the profile, which the favourites are suggested for.

export type FavoriteTexts = {
  add: string
  remove: string
  /** The toast when the change could not be saved */
  failed: string
  /** The field of the games of the profile, in the Edit profile window: the button that opens the list, its search field, the list with no match, and the line of the suggestions */
  pick: string
  search: string
  noMatch: string
  suggestions: string
}

export const FAVORITE_TEXTS: Record<SiteLocale, FavoriteTexts> = {
  en: { add: "Add to favorites", remove: "Remove from favorites", failed: "Your favorites could not be saved. Try again.", pick: "Add a board game", search: "Search games...", noMatch: "No game matches.", suggestions: "Suggestions" },
  fr: { add: "Ajouter aux favoris", remove: "Retirer des favoris", failed: "Tes favoris n'ont pas pu être enregistrés. Réessaie.", pick: "Ajouter un jeu", search: "Rechercher un jeu...", noMatch: "Aucun jeu ne correspond.", suggestions: "Suggestions" },
  es: { add: "Añadir a favoritos", remove: "Quitar de favoritos", failed: "No se pudieron guardar tus favoritos. Inténtalo de nuevo.", pick: "Añadir un juego", search: "Buscar un juego...", noMatch: "Ningún juego coincide.", suggestions: "Sugerencias" },
  de: { add: "Zu Favoriten hinzufügen", remove: "Aus Favoriten entfernen", failed: "Deine Favoriten konnten nicht gespeichert werden. Versuch es noch einmal.", pick: "Spiel hinzufügen", search: "Spiel suchen...", noMatch: "Kein passendes Spiel.", suggestions: "Vorschläge" },
  zh: { add: "加入收藏", remove: "取消收藏", failed: "收藏未能保存，请重试。", pick: "添加游戏", search: "搜索游戏…", noMatch: "没有匹配的游戏。", suggestions: "推荐" },
  ja: { add: "お気に入りに追加", remove: "お気に入りから削除", failed: "お気に入りを保存できませんでした。もう一度お試しください。", pick: "ゲームを追加", search: "ゲームを検索…", noMatch: "該当するゲームがありません。", suggestions: "おすすめ" },
  ru: { add: "Добавить в избранное", remove: "Убрать из избранного", failed: "Не удалось сохранить избранное. Попробуйте ещё раз.", pick: "Добавить игру", search: "Найти игру...", noMatch: "Ничего не найдено.", suggestions: "Предложения" },
  ar: { add: "إضافة إلى المفضلة", remove: "إزالة من المفضلة", failed: "تعذّر حفظ المفضلة. حاول مرة أخرى.", pick: "إضافة لعبة", search: "ابحث عن لعبة...", noMatch: "لا توجد لعبة مطابقة.", suggestions: "اقتراحات" },
  bn: { add: "প্রিয়তে যোগ করুন", remove: "প্রিয় থেকে সরান", failed: "আপনার প্রিয় তালিকা সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", pick: "গেম যোগ করুন", search: "গেম খুঁজুন...", noMatch: "কোনো গেম মেলেনি।", suggestions: "পরামর্শ" },
  hi: { add: "पसंदीदा में जोड़ें", remove: "पसंदीदा से हटाएँ", failed: "आपके पसंदीदा सहेजे नहीं जा सके। फिर से कोशिश करें।", pick: "गेम जोड़ें", search: "गेम खोजें...", noMatch: "कोई गेम नहीं मिला।", suggestions: "सुझाव" },
  pt: { add: "Adicionar aos favoritos", remove: "Remover dos favoritos", failed: "Não foi possível salvar seus favoritos. Tente novamente.", pick: "Adicionar um jogo", search: "Buscar um jogo...", noMatch: "Nenhum jogo encontrado.", suggestions: "Sugestões" },
  ko: { add: "즐겨찾기에 추가", remove: "즐겨찾기에서 삭제", failed: "즐겨찾기를 저장하지 못했어요. 다시 시도해 주세요.", pick: "게임 추가", search: "게임 검색...", noMatch: "일치하는 게임이 없어요.", suggestions: "추천" },
}
