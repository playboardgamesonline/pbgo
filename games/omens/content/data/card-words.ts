import type { Localized } from "@pbgo/content-kit"

/**
 * What each card is called and what it does, by its key; the six cards worth 30 to 35 share `absolute`. The effects are PBGO's own wording of what the engine does. The cards print their name in French only: the other languages are PBGO's own, for the owner to read.
 */
export const CARD_WORDS: Record<string, { name: Localized; effect: Localized }> = {
  life: {
    name: { fr: "La Vie", en: "Life", es: "La Vida", de: "Das Leben" },
    effect: { fr: "Défausse la carte verte la plus forte.", en: "Discard the highest green card.", es: "Descarta la carta verde más alta.", de: "Lege die höchste grüne Karte ab." },
  },
  love: {
    name: { fr: "L’Amour", en: "Love", es: "El Amor", de: "Die Liebe" },
    effect: { fr: "Défausse cette carte s’il y a une autre carte verte en jeu.", en: "Discard this card if there is another green card in play.", es: "Descarta esta carta si hay otra carta verde en juego.", de: "Lege diese Karte ab, wenn eine andere grüne Karte im Spiel ist." },
  },
  friendship: {
    name: { fr: "L’Amitié", en: "Friendship", es: "La Amistad", de: "Die Freundschaft" },
    effect: { fr: "Défausse cette carte s’il y a une carte jaune en jeu.", en: "Discard this card if there is a yellow card in play.", es: "Descarta esta carta si hay una carta amarilla en juego.", de: "Lege diese Karte ab, wenn eine gelbe Karte im Spiel ist." },
  },
  calm: {
    name: { fr: "Le Calme", en: "Calm", es: "La Calma", de: "Die Ruhe" },
    effect: { fr: "Défausse cette carte s’il y a une carte rouge en jeu.", en: "Discard this card if there is a red card in play.", es: "Descarta esta carta si hay una carta roja en juego.", de: "Lege diese Karte ab, wenn eine rote Karte im Spiel ist." },
  },
  feast: {
    name: { fr: "Le Festin", en: "Feast", es: "El Festín", de: "Das Festmahl" },
    effect: { fr: "Défausse cette carte s’il y a une carte bleue en jeu.", en: "Discard this card if there is a blue card in play.", es: "Descarta esta carta si hay una carta azul en juego.", de: "Lege diese Karte ab, wenn eine blaue Karte im Spiel ist." },
  },
  hope: {
    name: { fr: "L’Espoir", en: "Hope", es: "La Esperanza", de: "Die Hoffnung" },
    effect: { fr: "Défausse cette carte si c’est la plus faible en jeu.", en: "Discard this card if it is the lowest card in play.", es: "Descarta esta carta si es la más baja en juego.", de: "Lege diese Karte ab, wenn sie die niedrigste im Spiel ist." },
  },
  spring: {
    name: { fr: "Le Printemps", en: "Spring", es: "La Primavera", de: "Der Frühling" },
    effect: { fr: "Défausse cette carte si c’est la seule verte en jeu.", en: "Discard this card if it is the only green card in play.", es: "Descarta esta carta si es la única verde en juego.", de: "Lege diese Karte ab, wenn sie die einzige grüne im Spiel ist." },
  },
  death: {
    name: { fr: "La Mort", en: "Death", es: "La Muerte", de: "Der Tod" },
    effect: { fr: "Défausse la carte verte la plus faible.", en: "Discard the lowest green card.", es: "Descarta la carta verde más baja.", de: "Lege die niedrigste grüne Karte ab." },
  },
  lie: {
    name: { fr: "Le Mensonge", en: "Lie", es: "La Mentira", de: "Die Lüge" },
    effect: { fr: "Défausse la carte jaune la plus forte.", en: "Discard the highest yellow card.", es: "Descarta la carta amarilla más alta.", de: "Lege die höchste gelbe Karte ab." },
  },
  riddle: {
    name: { fr: "L’Énigme", en: "Enigma", es: "El Enigma", de: "Das Rätsel" },
    effect: { fr: "Défausse cette carte s’il y a un Absolu (30 à 35) en jeu.", en: "Discard this card if there is an Absolute (30 to 35) in play.", es: "Descarta esta carta si hay un Absoluto (30 a 35) en juego.", de: "Lege diese Karte ab, wenn ein Absolutes (30 bis 35) im Spiel ist." },
  },
  summer: {
    name: { fr: "L’Été", en: "Summer", es: "El Verano", de: "Der Sommer" },
    effect: { fr: "Défausse cette carte si c’est la seule jaune en jeu.", en: "Discard this card if it is the only yellow card in play.", es: "Descarta esta carta si es la única amarilla en juego.", de: "Lege diese Karte ab, wenn sie die einzige gelbe im Spiel ist." },
  },
  fear: {
    name: { fr: "La Peur", en: "Fear", es: "El Miedo", de: "Die Angst" },
    effect: { fr: "Jamais défaussée, sauf si elle remporte le tour.", en: "Never discarded, unless it wins the bout.", es: "Nunca se descarta, salvo si gana la baza.", de: "Wird nie abgelegt, außer sie gewinnt den Stich." },
  },
  luck: {
    name: { fr: "La Chance", en: "Luck", es: "La Suerte", de: "Das Glück" },
    effect: { fr: "Si cette carte est défaussée, défausse aussi une carte de ta main.", en: "If this card is discarded, discard a card of your hand too.", es: "Si se descarta esta carta, descarta también una carta de tu mano.", de: "Wird diese Karte abgelegt, lege auch eine Karte aus deiner Hand ab." },
  },
  mirror: {
    name: { fr: "Le Miroir", en: "Mirror", es: "El Espejo", de: "Der Spiegel" },
    effect: { fr: "La carte la plus faible remporte le tour.", en: "The lowest card wins the bout.", es: "La carta más baja gana la baza.", de: "Die niedrigste Karte gewinnt den Stich." },
  },
  law: {
    name: { fr: "La Loi", en: "Law", es: "La Ley", de: "Das Gesetz" },
    effect: { fr: "Tout de suite : les cartes suivantes doivent, si possible, être plus faibles ou plus fortes que 15. Tu choisis.", en: "Now: the cards that follow must be lower, or higher, than 15 when possible. You choose.", es: "Al momento: las cartas siguientes deben ser, si es posible, menores o mayores que 15. Tú eliges.", de: "Sofort: Die folgenden Karten müssen, wenn möglich, niedriger oder höher als 15 sein. Du wählst." },
  },
  truth: {
    name: { fr: "La Vérité", en: "Truth", es: "La Verdad", de: "Die Wahrheit" },
    effect: { fr: "Défausse la carte jaune la plus faible.", en: "Discard the lowest yellow card.", es: "Descarta la carta amarilla más baja.", de: "Lege die niedrigste gelbe Karte ab." },
  },
  mischief: {
    name: { fr: "La Malice", en: "Mischief", es: "La Picardía", de: "Der Schabernack" },
    effect: { fr: "Cette carte est verte, jaune, rouge et bleue.", en: "This card is green, yellow, red and blue.", es: "Esta carta es verde, amarilla, roja y azul.", de: "Diese Karte ist grün, gelb, rot und blau." },
  },
  day: {
    name: { fr: "Le Jour", en: "Day", es: "El Día", de: "Der Tag" },
    effect: { fr: "Défausse la carte rouge la plus forte.", en: "Discard the highest red card.", es: "Descarta la carta roja más alta.", de: "Lege die höchste rote Karte ab." },
  },
  autumn: {
    name: { fr: "L’Automne", en: "Autumn", es: "El Otoño", de: "Der Herbst" },
    effect: { fr: "Défausse cette carte si c’est la seule rouge en jeu.", en: "Discard this card if it is the only red card in play.", es: "Descarta esta carta si es la única roja en juego.", de: "Lege diese Karte ab, wenn sie die einzige rote im Spiel ist." },
  },
  harmony: {
    name: { fr: "L’Harmonie", en: "Harmony", es: "La Armonía", de: "Die Harmonie" },
    effect: { fr: "Défausse la carte la plus faible.", en: "Discard the lowest card.", es: "Descarta la carta más baja.", de: "Lege die niedrigste Karte ab." },
  },
  dream: {
    name: { fr: "Le Rêve", en: "Dream", es: "El Sueño", de: "Der Traum" },
    effect: { fr: "Tout de suite : tu peux la jouer devant quelqu’un qui n’a pas encore joué. Cette personne joue une carte devant toi.", en: "Now: you may play it in front of somebody who has not played. They play a card in front of you.", es: "Al momento: puedes jugarla delante de alguien que aún no ha jugado. Esa persona juega una carta delante de ti.", de: "Sofort: Du darfst sie vor jemandem ausspielen, der noch nicht gespielt hat. Diese Person spielt eine Karte vor dir aus." },
  },
  pride: {
    name: { fr: "L’Orgueil", en: "Pride", es: "El Orgullo", de: "Der Stolz" },
    effect: { fr: "La personne à ta gauche commence le tour suivant.", en: "The player on your left starts the next bout.", es: "La persona a tu izquierda empieza la baza siguiente.", de: "Die Person links von dir beginnt den nächsten Stich." },
  },
  jealousy: {
    name: { fr: "La Jalousie", en: "Jealousy", es: "Los Celos", de: "Die Eifersucht" },
    effect: { fr: "Tout de suite : échange cette carte avec une autre carte en jeu.", en: "Now: exchange this card with another card in play.", es: "Al momento: cambia esta carta por otra carta en juego.", de: "Sofort: Tausche diese Karte gegen eine andere Karte im Spiel." },
  },
  secret: {
    name: { fr: "Le Secret", en: "Secret", es: "El Secreto", de: "Das Geheimnis" },
    effect: { fr: "Tout de suite : quelqu’un te montre une carte, ou tu lui en montres une.", en: "Now: somebody shows you a card, or you show them one.", es: "Al momento: alguien te muestra una carta, o tú le muestras una.", de: "Sofort: Jemand zeigt dir eine Karte, oder du zeigst ihm eine." },
  },
  night: {
    name: { fr: "La Nuit", en: "Night", es: "La Noche", de: "Die Nacht" },
    effect: { fr: "Défausse la carte rouge la plus faible.", en: "Discard the lowest red card.", es: "Descarta la carta roja más baja.", de: "Lege die niedrigste rote Karte ab." },
  },
  sadness: {
    name: { fr: "La Tristesse", en: "Sadness", es: "La Tristeza", de: "Die Traurigkeit" },
    effect: { fr: "La carte la plus forte ne peut pas remporter le tour.", en: "The highest card cannot win the bout.", es: "La carta más alta no puede ganar la baza.", de: "Die höchste Karte kann den Stich nicht gewinnen." },
  },
  winter: {
    name: { fr: "L’Hiver", en: "Winter", es: "El Invierno", de: "Der Winter" },
    effect: { fr: "Défausse toutes les cartes jaunes en jeu.", en: "Discard every yellow card in play.", es: "Descarta todas las cartas amarillas en juego.", de: "Lege alle gelben Karten im Spiel ab." },
  },
  wrath: {
    name: { fr: "La Colère", en: "Wrath", es: "La Ira", de: "Der Zorn" },
    effect: { fr: "Tout de suite : la carte d’une autre personne retourne dans sa main. Elle en joue une différente.", en: "Now: the card of another player goes back to their hand. They play a different one.", es: "Al momento: la carta de otra persona vuelve a su mano. Juega una distinta.", de: "Sofort: Die Karte einer anderen Person geht auf ihre Hand zurück. Sie spielt eine andere." },
  },
  betrayal: {
    name: { fr: "La Trahison", en: "Betrayal", es: "La Traición", de: "Der Verrat" },
    effect: { fr: "Tout de suite : échange une carte de ta main avec une carte en jeu.", en: "Now: exchange a card of your hand with a card in play.", es: "Al momento: cambia una carta de tu mano por una carta en juego.", de: "Sofort: Tausche eine Karte aus deiner Hand gegen eine Karte im Spiel." },
  },
  absolute: {
    name: { fr: "L’Absolu", en: "The Absolute", es: "El Absoluto", de: "Das Absolute" },
    effect: { fr: "Tout de suite : échange une carte de ta main avec la personne de ton choix.", en: "Now: exchange a card of your hand with the player you choose.", es: "Al momento: intercambia una carta de tu mano con la persona que elijas.", de: "Sofort: Tausche eine Karte aus deiner Hand mit einer Person deiner Wahl." },
  },
}
