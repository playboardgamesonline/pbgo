import type { ShelfId } from "@pbgo/catalog/shelves"
import type { SiteLocale } from "./locales"
import { plural } from "./plural"

// The words of the hub's pages of games, in each language of the hub (`SITE_LOCALES`): the front page, the list of the games (`/games`), the pages of the shelves (`/games/party`…), the search with its
// filters and the cards of the games. One object per language, typed as a whole, so a language that misses a word does not compile. A page reads its language's (`HUB_TEXTS[locale]`), a component in the
// browser through `useHubTexts()`. The words of the frame (the navbar and the footer) are `CHROME_TEXTS`, the About page's `ABOUT_TEXTS`. The words of a game itself (its name, its description, its
// categories in the Studio) are the catalog's, and a category with no translation here keeps the Studio's English name (`categoryName`).
//
// Arabic, Bengali and Hindi are a first translation that a native speaker has yet to read again.

export type HubTexts = {
  home: {
    /**
     * The title of the front page, two lines. `{coin}`, `{suits}` and `{die}` are a letter "o" drawn as a piece of the table (a coin that spins, the suits of a deck, a die), `{cards}` the two cards
     * that come before a word. A language with no "o" (or a script with none) leaves the pieces out: the cards alone are enough.
     */
    title: readonly [string, string]
    /** The `<title>` of the front page in search results, after the site's name. */
    metaTitle: string
    metaDescription: string
    perks: readonly [string, string, string, string]
    gamesByKind: string
    seeAll: string
    /** What a screen reader hears for the "See all" of a shelf. */
    seeAllOf: (shelf: string) => string
    sections: Record<"tables" | "tournaments" | "whatsNew", { label: string; action: string }>
  }
  /** What a list says while it has nothing to show (`COMING_SOON`). */
  empty: Record<"tables" | "tournaments" | "whatsNew", { heading: string; description: string }>
  figures: { online: (count: number) => string; members: (count: number) => string; games: (count: number) => string }
  /** `short` is the word of the navbar's button, `people` and `publishers` head the names suggested beside the games, `move` and `open` say what the arrow keys and Enter do. */
  search: { label: string; short: string; placeholder: string; suggested: string; people: string; publishers: string; move: string; open: string; clear: string; /** Over the games of BoardGameGeek that the platform does not have */ elsewhere: string; /** The press of one of them, once pressed, and the press that takes it back */ want: string; wanted: string; unwant: string }
  filters: {
    category: string
    categories: string
    clear: string
    duration: string
    /** What a limit of duration says to a screen reader: "Up to 30 minutes". */
    upToMinutes: (minutes: number) => string
    longest: string
    complexity: string
    /** "Complexity up to 2 of 5, medium light". */
    complexityUpTo: (level: number, of: number) => string
    complexityNames: readonly [string, string, string, string, string]
    age: string
    players: string
    /** "4 players", "8+ players". */
    playersSays: (count: number, orMore: boolean) => string
    filters: string
    /** The button that launches the search, from the count of `list.games`: "Show 12 games". */
    show: (games: string) => string
  }
  list: {
    /** "12 games", "3 of 12 games". */
    count: (shown: number, total: number) => string
    games: (count: number) => string
    filtersCount: (count: number) => string
    allGames: string
    results: string
    resultsFor: (text: string) => string
    noMatch: string
    noMatchHint: string
    reset: string
  }
  sort: { label: string; trending: string; name: string; newest: string }
  /** `title` heads the page and its tab, `metaTitle` is its title in search results. */
  games: { title: string; metaTitle: string; metaDescription: string }
  shelves: Record<ShelfId, { heading: string; title: string; description: string }>
  card: {
    soon: string
    beta: string
    new: string
    /** "2–5 players", "3+ players", "2 players". */
    players: (min: number, max: number | null) => string
    minutes: (minutes: number) => string
    ages: (age: number) => string
  }
  scroll: { back: (row: string) => string; forward: (row: string) => string }
  /** The categories of the games, by their English name in lower case (`categoryName`). */
  categories: Readonly<Record<string, string>>
}

const range = (min: number, max: number | null) => (max === null ? `${min}+` : min === max ? String(min) : `${min}–${max}`)

const en: HubTexts = {
  home: {
    title: ["Play y{coin}ur fav{suits}rite", "b{die}ard games {cards}online"],
    metaTitle: "Your favorite board games in your browser, free, no download",
    metaDescription:
      "Play board and card games online in your browser, on a computer, phone or tablet, with no download and for free, with friends and players from around the world. Pick a game, open a table, share the link.",
    perks: ["Free to play", "No download", "No sign-up needed", "Computer, tablet & mobile"],
    gamesByKind: "Games by kind",
    seeAll: "See all",
    seeAllOf: (shelf) => `See all ${shelf.toLowerCase()}`,
    sections: {
      tables: { label: "Tables in progress", action: "See all tables" },
      tournaments: { label: "Tournaments in progress", action: "See all tournaments" },
      whatsNew: { label: "What's new", action: "See what's new" },
    },
  },
  empty: {
    tables: {
      heading: "No table to join yet",
      description: "The tables that their hosts open to everyone are listed here while they wait for players. Open one from a game, make it public or share its link.",
    },
    tournaments: { heading: "No tournament yet", description: "Brackets between friends, and public ones, are on their way. The tournaments in progress will be listed here." },
    whatsNew: { heading: "Nothing to read yet", description: "The new games and the notes of each release will be posted here." },
  },
  figures: {
    online: (n) => (n === 1 ? "player online" : "players online"),
    members: (n) => (n === 1 ? "member" : "members"),
    games: (n) => (n === 1 ? "game" : "games"),
  },
  search: { label: "Search games", short: "Search", placeholder: "Search games, designers, publishers...", suggested: "Suggested games", people: "Designers & artists", publishers: "Publishers", move: "Move", open: "Open", clear: "Clear the search", elsewhere: "Not on the platform yet", want: "I'm interested", wanted: "Noted", unwant: "Take it back" },
  filters: {
    category: "Category",
    categories: "Categories",
    clear: "Clear",
    duration: "Duration",
    upToMinutes: (m) => `Up to ${m} minutes`,
    longest: "Longest duration",
    complexity: "Complexity",
    complexityUpTo: (level, of) => `Complexity up to ${level} of ${of}`,
    complexityNames: ["light", "medium light", "medium", "medium heavy", "heavy"],
    age: "Age",
    players: "Players",
    playersSays: (n, orMore) => (orMore ? `${n}+ players` : n === 1 ? "1 player" : `${n} players`),
    filters: "Filters",
    show: (games) => `Show ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} ${total === 1 ? "game" : "games"}` : `${shown} of ${total} ${total === 1 ? "game" : "games"}`),
    games: (n) => `${n} ${n === 1 ? "game" : "games"}`,
    filtersCount: (n) => `${n} ${n === 1 ? "filter" : "filters"}`,
    allGames: "All games",
    results: "Results",
    resultsFor: (text) => `Results for “${text}”`,
    noMatch: "No game matches",
    noMatchHint: "Try another word, or put the filters back where they start.",
    reset: "Reset filters",
  },
  sort: { label: "Sort by", trending: "Trending", name: "A–Z", newest: "Newest" },
  games: {
    title: "Games",
    metaTitle: "Free board games to play online",
    metaDescription: "Every board and card game of Play Board Games Online, the ones to play now and the ones to come. Filter them by players, duration and age.",
  },
  shelves: {
    party: {
      heading: "Party games",
      title: "Party games to play online with friends",
      description: "Light games for a big table: six players or more, rules learnt in a minute, and laughs from the first turn. Play them free in your browser.",
    },
    coop: {
      heading: "Cooperative games",
      title: "Cooperative board games to play online",
      description: "Win or lose together: board and card games where the players are one team against the game. Play them free in your browser with your friends.",
    },
    bluff: {
      heading: "Bluff and hidden roles",
      title: "Bluff and hidden role games to play online",
      description: "Lie, suspect, unmask: games of bluff, betrayal and hidden roles, where reading the other players is the whole game. Play them free in your browser.",
    },
    expert: {
      heading: "Expert games",
      title: "Expert board games to play online",
      description: "Deeper games for players who like to plan: more choices, more strategy, longer evenings. Play them free in your browser with your friends.",
    },
    duo: {
      heading: "Two-player games",
      title: "Two-player board games to play online",
      description: "Board and card games for two, the ones made for a duel first, then the ones that play just as well at two. Play them free in your browser.",
    },
    quick: {
      heading: "Quick games",
      title: "Quick board games to play online",
      description: "Games that are over in 20 minutes or less: one between two meetings, or 3 in a row. Play them free in your browser with your friends.",
    },
    deduction: {
      heading: "Deduction games",
      title: "Deduction games to play online",
      description: "Clues, crossed-out options and a flash of insight: games where the one who works it out first wins. Play them free in your browser with your friends.",
    },
    kids: {
      heading: "Games to play with children",
      title: "Board games to play online with children",
      description: "Simple rules and short turns, from 7 years old or younger, for children and adults at the same table. Play them free in your browser.",
    },
    takethat: {
      heading: "Dirty tricks",
      title: "Take that games to play online",
      description: "Steal, sabotage, betray: games where the best move is the one that ruins someone else's. Play them free in your browser with your friends.",
    },
    tricks: {
      heading: "Trick-taking games",
      title: "Trick-taking card games to play online",
      description: "Follow the suit, trump, take the trick or dodge it: the great family of trick-taking card games. Play them free in your browser with your friends.",
    },
    solo: {
      heading: "Games to play solo",
      title: "Board games to play solo online",
      description: "Board and card games that also play with a single player, for the evenings when nobody is around. Play them free in your browser.",
    },
  },
  card: {
    soon: "Coming soon",
    beta: "Beta",
    new: "New",
    players: (min, max) => `${range(min, max)} ${min === max && max === 1 ? "player" : "players"}`,
    minutes: (m) => `${m} min`,
    ages: (age) => `Ages ${age}+`,
  },
  scroll: { back: (row) => `Scroll ${row} back`, forward: (row) => `Scroll ${row} forward` },
  categories: {},
}

const fr: HubTexts = {
  home: {
    title: ["J{coin}ue à tes jeux de s{suits}ciété", "préférés {cards}en ligne"],
    metaTitle: "Tes jeux de société préférés dans ton navigateur, gratuits, sans téléchargement",
    metaDescription:
      "Joue à des jeux de société et de cartes en ligne dans ton navigateur, sur ordinateur, mobile ou tablette, gratuitement et sans téléchargement, avec tes amis et des joueurs du monde entier. Choisis un jeu, ouvre une table, partage le lien.",
    perks: ["Gratuit", "Sans téléchargement", "Sans inscription", "Ordinateur, tablette & mobile"],
    gamesByKind: "Les jeux par genre",
    seeAll: "Tout voir",
    seeAllOf: (shelf) => `Voir tous les ${shelf.toLowerCase()}`,
    sections: {
      tables: { label: "Tables en cours", action: "Voir toutes les tables" },
      tournaments: { label: "Tournois en cours", action: "Voir tous les tournois" },
      whatsNew: { label: "Nouveautés", action: "Voir les nouveautés" },
    },
  },
  empty: {
    tables: {
      heading: "Aucune table à rejoindre pour l'instant",
      description: "Les tables que leurs hôtes ouvrent à tous s'affichent ici tant qu'elles attendent des joueurs. Ouvre-en une depuis un jeu, rends-la publique ou partage son lien.",
    },
    tournaments: { heading: "Pas encore de tournoi pour le moment", description: "Les tournois entre amis, et les publics, arrivent bientôt. Les tournois en cours s'afficheront ici." },
    whatsNew: { heading: "Rien à lire pour l'instant", description: "Les nouveaux jeux et les nouveautés de chaque version seront publiés ici." },
  },
  figures: {
    online: (n) => (n <= 1 ? "joueur en ligne" : "joueurs en ligne"),
    members: (n) => (n <= 1 ? "membre" : "membres"),
    games: (n) => (n <= 1 ? "jeu" : "jeux"),
  },
  search: { label: "Rechercher des jeux", short: "Rechercher", placeholder: "Jeux, auteurs, éditeurs...", suggested: "Jeux suggérés", people: "Auteurs et artistes", publishers: "Éditeurs", move: "Naviguer", open: "Ouvrir", clear: "Effacer la recherche", elsewhere: "Pas encore sur la plateforme", want: "Ça m'intéresse", wanted: "C'est noté", unwant: "Retirer" },
  filters: {
    category: "Catégorie",
    categories: "Catégories",
    clear: "Effacer",
    duration: "Durée",
    upToMinutes: (m) => `Jusqu'à ${m} minutes`,
    longest: "Durée maximale",
    complexity: "Complexité",
    complexityUpTo: (level, of) => `Complexité jusqu'à ${level} sur ${of}`,
    complexityNames: ["légère", "plutôt légère", "moyenne", "plutôt élevée", "élevée"],
    age: "Âge",
    players: "Joueurs",
    playersSays: (n, orMore) => (orMore ? `${n} joueurs ou plus` : n === 1 ? "1 joueur" : `${n} joueurs`),
    filters: "Filtres",
    show: (games) => `Voir ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} ${total <= 1 ? "jeu" : "jeux"}` : `${shown} sur ${total} jeux`),
    games: (n) => `${n} ${n <= 1 ? "jeu" : "jeux"}`,
    filtersCount: (n) => `${n} ${n <= 1 ? "filtre" : "filtres"}`,
    allGames: "Tous les jeux",
    results: "Résultats",
    resultsFor: (text) => `Résultats pour « ${text} »`,
    noMatch: "Aucun jeu ne correspond",
    noMatchHint: "Essaie un autre mot, ou remets les filtres à zéro.",
    reset: "Réinitialiser les filtres",
  },
  sort: { label: "Trier par", trending: "Tendances", name: "A–Z", newest: "Nouveautés" },
  games: {
    title: "Jeux",
    metaTitle: "Jeux de société en ligne gratuits",
    metaDescription: "Tous les jeux de société et de cartes de Play Board Games Online, ceux auxquels jouer maintenant et ceux à venir. Filtre-les par nombre de joueurs, durée et âge.",
  },
  shelves: {
    party: {
      heading: "Jeux d'ambiance",
      title: "Jeux d'ambiance à jouer en ligne entre amis",
      description: "Des jeux légers pour une grande tablée : six joueurs ou plus, des règles apprises en une minute et des rires dès le premier tour. Gratuits dans ton navigateur.",
    },
    coop: {
      heading: "Jeux coopératifs",
      title: "Jeux de société coopératifs à jouer en ligne",
      description: "Gagner ou perdre ensemble : des jeux de société et de cartes où les joueurs forment une équipe contre le jeu. Gratuits dans ton navigateur, avec tes amis.",
    },
    bluff: {
      heading: "Bluff et rôles cachés",
      title: "Jeux de bluff et de rôles cachés à jouer en ligne",
      description: "Mentir, soupçonner, démasquer : des jeux de bluff, de trahison et de rôles cachés, où tout se joue à lire les autres. Gratuits dans ton navigateur.",
    },
    expert: {
      heading: "Jeux experts",
      title: "Jeux de société experts à jouer en ligne",
      description: "Des jeux plus profonds pour qui aime planifier : plus de choix, plus de stratégie, des soirées plus longues. Gratuits dans ton navigateur, avec tes amis.",
    },
    duo: {
      heading: "Jeux à deux",
      title: "Jeux de société à deux à jouer en ligne",
      description: "Des jeux de société et de cartes pour deux, ceux pensés pour le duel d'abord, puis ceux qui tournent aussi bien à deux. Gratuits dans ton navigateur.",
    },
    quick: {
      heading: "Parties rapides",
      title: "Jeux de société rapides à jouer en ligne",
      description: "Des jeux pliés en 20 minutes ou moins : une partie entre deux rendez-vous, ou 3 d'affilée. Gratuits dans ton navigateur, avec tes amis.",
    },
    deduction: {
      heading: "Jeux de déduction",
      title: "Jeux de déduction à jouer en ligne",
      description: "Des indices, des pistes à éliminer et le bon éclair au bon moment : des jeux où comprendre avant les autres fait gagner. Gratuits dans ton navigateur.",
    },
    kids: {
      heading: "À jouer avec des enfants",
      title: "Jeux de société à jouer en ligne avec des enfants",
      description: "Des règles simples et des tours courts, dès 7 ans ou moins, pour des enfants et des adultes à la même table. Gratuits dans ton navigateur.",
    },
    takethat: {
      heading: "Coups bas",
      title: "Jeux de coups bas à jouer en ligne",
      description: "Voler, saboter, trahir : des jeux où le meilleur coup est celui qui gâche celui des autres. Gratuits dans ton navigateur, avec tes amis.",
    },
    tricks: {
      heading: "Jeux de plis",
      title: "Jeux de plis à jouer en ligne",
      description: "Suivre la couleur, couper, prendre le pli ou l'éviter : la grande famille des jeux de cartes à plis. Gratuits dans ton navigateur, avec tes amis.",
    },
    solo: {
      heading: "À jouer en solo",
      title: "Jeux de société à jouer en solo en ligne",
      description: "Des jeux de société et de cartes qui se jouent aussi à un seul joueur, pour les soirs où personne n'est là. Gratuits dans ton navigateur.",
    },
  },
  card: {
    soon: "Bientôt",
    beta: "Bêta",
    new: "Nouveau",
    players: (min, max) => `${range(min, max)} ${min === max && max === 1 ? "joueur" : "joueurs"}`,
    minutes: (m) => `${m} min`,
    ages: (age) => `Dès ${age} ans`,
  },
  scroll: { back: (row) => `Faire défiler ${row} vers l'arrière`, forward: (row) => `Faire défiler ${row} vers l'avant` },
  categories: {
    alliances: "Alliances",
    ambiance: "Ambiance",
    asymmetrical: "Asymétrique",
    betrayal: "Trahison",
    collection: "Collection",
    cooperation: "Coopération",
    deduction: "Déduction",
    discard: "Défausse",
    draft: "Draft",
    folds: "Plis",
    "hidden role": "Rôle caché",
    majority: "Majorité",
    management: "Gestion",
    memory: "Mémoire",
    negotiation: "Négociation",
    "push your luck": "Stop ou encore",
    "semi-cooperation": "Semi-coop",
    plotting: "Programmation",
    strategy: "Stratégie",
    "take that": "Coups bas",
    bluff: "Bluff",
  },
}

const es: HubTexts = {
  home: {
    title: ["Juega a tus jueg{coin}s de mesa", "fav{suits}rit{die}s {cards}en línea"],
    metaTitle: "Tus juegos de mesa favoritos en el navegador, gratis y sin descargas",
    metaDescription:
      "Juega a juegos de mesa y de cartas en línea desde el navegador, en ordenador, móvil o tableta, gratis y sin descargas, con tus amigos y con jugadores de todo el mundo. Elige un juego, abre una mesa y comparte el enlace.",
    perks: ["Gratis", "Sin descargas", "Sin registro", "Ordenador, tableta y móvil"],
    gamesByKind: "Juegos por tipo",
    seeAll: "Ver todo",
    seeAllOf: (shelf) => `Ver todos: ${shelf.toLowerCase()}`,
    sections: {
      tables: { label: "Mesas en curso", action: "Ver todas las mesas" },
      tournaments: { label: "Torneos en curso", action: "Ver todos los torneos" },
      whatsNew: { label: "Novedades", action: "Ver las novedades" },
    },
  },
  empty: {
    tables: {
      heading: "Todavía no hay mesas a las que unirse",
      description: "Aquí aparecen las mesas que sus anfitriones abren a todo el mundo mientras esperan jugadores. Abre una desde un juego, hazla pública o comparte su enlace.",
    },
    tournaments: { heading: "Todavía no hay torneos", description: "Los torneos entre amigos, y los públicos, están en camino. Los torneos en curso aparecerán aquí." },
    whatsNew: { heading: "Todavía no hay nada que leer", description: "Aquí se publicarán los juegos nuevos y las novedades de cada versión." },
  },
  figures: {
    online: (n) => (n === 1 ? "jugador en línea" : "jugadores en línea"),
    members: (n) => (n === 1 ? "miembro" : "miembros"),
    games: (n) => (n === 1 ? "juego" : "juegos"),
  },
  search: { label: "Buscar juegos", short: "Buscar", placeholder: "Juegos, autores, editoriales...", suggested: "Juegos sugeridos", people: "Autores y artistas", publishers: "Editoriales", move: "Moverse", open: "Abrir", clear: "Borrar la búsqueda", elsewhere: "Aún no están en la plataforma", want: "Me interesa", wanted: "Anotado", unwant: "Quitar" },
  filters: {
    category: "Categoría",
    categories: "Categorías",
    clear: "Borrar",
    duration: "Duración",
    upToMinutes: (m) => `Hasta ${m} minutos`,
    longest: "Duración máxima",
    complexity: "Complejidad",
    complexityUpTo: (level, of) => `Complejidad hasta ${level} de ${of}`,
    complexityNames: ["ligera", "medio ligera", "media", "medio alta", "alta"],
    age: "Edad",
    players: "Jugadores",
    playersSays: (n, orMore) => (orMore ? `${n} jugadores o más` : n === 1 ? "1 jugador" : `${n} jugadores`),
    filters: "Filtros",
    show: (games) => `Ver ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} ${total === 1 ? "juego" : "juegos"}` : `${shown} de ${total} juegos`),
    games: (n) => `${n} ${n === 1 ? "juego" : "juegos"}`,
    filtersCount: (n) => `${n} ${n === 1 ? "filtro" : "filtros"}`,
    allGames: "Todos los juegos",
    results: "Resultados",
    resultsFor: (text) => `Resultados para «${text}»`,
    noMatch: "Ningún juego coincide",
    noMatchHint: "Prueba con otra palabra o restablece los filtros.",
    reset: "Restablecer filtros",
  },
  sort: { label: "Ordenar por", trending: "Tendencias", name: "A–Z", newest: "Más recientes" },
  games: {
    title: "Juegos",
    metaTitle: "Juegos de mesa online gratis",
    metaDescription: "Todos los juegos de mesa y de cartas de Play Board Games Online, los que ya se pueden jugar y los que llegarán. Fíltralos por jugadores, duración y edad.",
  },
  shelves: {
    party: {
      heading: "Juegos de fiesta",
      title: "Juegos de fiesta para jugar en línea con amigos",
      description: "Juegos ligeros para mesas grandes: seis jugadores o más, reglas que se aprenden en un minuto y risas desde el primer turno. Gratis en tu navegador.",
    },
    coop: {
      heading: "Juegos cooperativos",
      title: "Juegos de mesa cooperativos para jugar en línea",
      description: "Ganar o perder juntos: juegos de mesa y de cartas en los que los jugadores forman un equipo contra el juego. Gratis en tu navegador, con tus amigos.",
    },
    bluff: {
      heading: "Faroleo y roles ocultos",
      title: "Juegos de faroleo y roles ocultos para jugar en línea",
      description: "Mentir, sospechar, desenmascarar: juegos de faroleo, traición y roles ocultos, donde leer a los demás lo es todo. Gratis en tu navegador.",
    },
    expert: {
      heading: "Juegos para expertos",
      title: "Juegos de mesa para expertos para jugar en línea",
      description: "Juegos más profundos para quienes disfrutan planificando: más decisiones, más estrategia, partidas más largas. Gratis en tu navegador, con tus amigos.",
    },
    duo: {
      heading: "Juegos para dos",
      title: "Juegos de mesa para dos para jugar en línea",
      description: "Juegos de mesa y de cartas para dos: primero los pensados para el duelo, luego los que funcionan igual de bien a dos. Gratis en tu navegador.",
    },
    quick: {
      heading: "Partidas rápidas",
      title: "Juegos de mesa rápidos para jugar en línea",
      description: "Juegos que se acaban en 20 minutos o menos: una partida entre dos citas, o tres seguidas. Gratis en tu navegador, con tus amigos.",
    },
    deduction: {
      heading: "Juegos de deducción",
      title: "Juegos de deducción para jugar en línea",
      description: "Pistas, opciones que descartar y la idea justa en el momento justo: juegos en los que gana quien lo entiende antes. Gratis en tu navegador.",
    },
    kids: {
      heading: "Para jugar con niños",
      title: "Juegos de mesa para jugar en línea con niños",
      description: "Reglas sencillas y turnos cortos, a partir de 7 años o menos, para niños y adultos en la misma mesa. Gratis en tu navegador.",
    },
    takethat: {
      heading: "Juego sucio",
      title: "Juegos de ataque directo para jugar en línea",
      description: "Robar, sabotear, traicionar: juegos en los que la mejor jugada es la que arruina la de otro. Gratis en tu navegador, con tus amigos.",
    },
    tricks: {
      heading: "Juegos de bazas",
      title: "Juegos de bazas para jugar en línea",
      description: "Seguir el palo, fallar, ganar la baza o evitarla: la gran familia de los juegos de cartas de bazas. Gratis en tu navegador, con tus amigos.",
    },
    solo: {
      heading: "Para jugar en solitario",
      title: "Juegos de mesa en solitario para jugar en línea",
      description: "Juegos de mesa y de cartas que también admiten un solo jugador, para las noches en que no hay nadie más. Gratis en tu navegador.",
    },
  },
  card: {
    soon: "Próximamente",
    beta: "Beta",
    new: "Nuevo",
    players: (min, max) => `${range(min, max)} ${min === max && max === 1 ? "jugador" : "jugadores"}`,
    minutes: (m) => `${m} min`,
    ages: (age) => `A partir de ${age} años`,
  },
  scroll: { back: (row) => `Desplazar ${row} hacia atrás`, forward: (row) => `Desplazar ${row} hacia delante` },
  categories: {
    alliances: "Alianzas",
    ambiance: "Ambiente",
    asymmetrical: "Asimétrico",
    betrayal: "Traición",
    collection: "Colección",
    cooperation: "Cooperación",
    deduction: "Deducción",
    discard: "Descarte",
    draft: "Draft",
    folds: "Bazas",
    "hidden role": "Rol oculto",
    majority: "Mayorías",
    management: "Gestión",
    memory: "Memoria",
    negotiation: "Negociación",
    "push your luck": "Tentar la suerte",
    "semi-cooperation": "Semicooperación",
    plotting: "Programación",
    strategy: "Estrategia",
    "take that": "Ataque directo",
    bluff: "Faroleo",
  },
}

const de: HubTexts = {
  home: {
    title: ["Spiel deine liebsten", "Brettspiele {cards}{coin}nline"],
    metaTitle: "Deine liebsten Brettspiele im Browser, kostenlos, ohne Download",
    metaDescription:
      "Spiele Brett- und Kartenspiele online im Browser, auf Computer, Handy oder Tablet, kostenlos und ohne Download, mit Freunden und Spielern aus aller Welt. Wähle ein Spiel, eröffne einen Tisch, teile den Link.",
    perks: ["Kostenlos", "Kein Download", "Keine Anmeldung nötig", "Computer, Tablet und Handy"],
    gamesByKind: "Spiele nach Art",
    seeAll: "Alle ansehen",
    seeAllOf: (shelf) => `Alle ansehen: ${shelf}`,
    sections: {
      tables: { label: "Laufende Tische", action: "Alle Tische ansehen" },
      tournaments: { label: "Laufende Turniere", action: "Alle Turniere ansehen" },
      whatsNew: { label: "Neuigkeiten", action: "Neuigkeiten ansehen" },
    },
  },
  empty: {
    tables: {
      heading: "Noch kein Tisch zum Mitspielen",
      description: "Hier stehen die Tische, die ihre Gastgeber für alle öffnen, solange sie auf Spieler warten. Eröffne einen über ein Spiel, mach ihn öffentlich oder teile seinen Link.",
    },
    tournaments: { heading: "Noch keine Turniere", description: "Turniere unter Freunden und öffentliche Turniere sind unterwegs. Laufende Turniere erscheinen hier." },
    whatsNew: { heading: "Noch nichts zu lesen", description: "Neue Spiele und die Neuerungen jeder Version erscheinen hier." },
  },
  figures: {
    online: (n) => (n === 1 ? "Spieler online" : "Spieler online"),
    members: (n) => (n === 1 ? "Mitglied" : "Mitglieder"),
    games: (n) => (n === 1 ? "Spiel" : "Spiele"),
  },
  search: { label: "Spiele suchen", short: "Suchen", placeholder: "Spiele, Autoren, Verlage...", suggested: "Vorgeschlagene Spiele", people: "Autoren und Künstler", publishers: "Verlage", move: "Bewegen", open: "Öffnen", clear: "Suche löschen", elsewhere: "Noch nicht auf der Plattform", want: "Interessiert mich", wanted: "Notiert", unwant: "Zurücknehmen" },
  filters: {
    category: "Kategorie",
    categories: "Kategorien",
    clear: "Löschen",
    duration: "Dauer",
    upToMinutes: (m) => `Bis zu ${m} Minuten`,
    longest: "Längste Dauer",
    complexity: "Komplexität",
    complexityUpTo: (level, of) => `Komplexität bis ${level} von ${of}`,
    complexityNames: ["leicht", "eher leicht", "mittel", "eher schwer", "schwer"],
    age: "Alter",
    players: "Spieler",
    playersSays: (n, orMore) => (orMore ? `${n} oder mehr Spieler` : `${n} Spieler`),
    filters: "Filter",
    show: (games) => `${games} anzeigen`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} ${total === 1 ? "Spiel" : "Spiele"}` : `${shown} von ${total} Spielen`),
    games: (n) => `${n} ${n === 1 ? "Spiel" : "Spiele"}`,
    filtersCount: (n) => `${n} Filter`,
    allGames: "Alle Spiele",
    results: "Ergebnisse",
    resultsFor: (text) => `Ergebnisse für „${text}“`,
    noMatch: "Kein Spiel passt",
    noMatchHint: "Versuch es mit einem anderen Wort oder setz die Filter zurück.",
    reset: "Filter zurücksetzen",
  },
  sort: { label: "Sortieren nach", trending: "Beliebt", name: "A–Z", newest: "Neueste" },
  games: {
    title: "Spiele",
    metaTitle: "Brettspiele kostenlos online spielen",
    metaDescription: "Alle Brett- und Kartenspiele von Play Board Games Online, die spielbaren und die kommenden. Filtere sie nach Spielerzahl, Dauer und Alter.",
  },
  shelves: {
    party: {
      heading: "Partyspiele",
      title: "Partyspiele online mit Freunden spielen",
      description: "Leichte Spiele für große Runden: sechs Spieler oder mehr, Regeln in einer Minute gelernt und Gelächter ab dem ersten Zug. Kostenlos im Browser.",
    },
    coop: {
      heading: "Kooperative Spiele",
      title: "Kooperative Brettspiele online spielen",
      description: "Gemeinsam gewinnen oder verlieren: Brett- und Kartenspiele, in denen alle als Team gegen das Spiel antreten. Kostenlos im Browser, mit deinen Freunden.",
    },
    bluff: {
      heading: "Bluff und geheime Rollen",
      title: "Bluff- und Rollenspiele online spielen",
      description: "Lügen, verdächtigen, enttarnen: Spiele mit Bluff, Verrat und geheimen Rollen, bei denen es darum geht, die anderen zu durchschauen. Kostenlos im Browser.",
    },
    expert: {
      heading: "Expertenspiele",
      title: "Expertenspiele online spielen",
      description: "Tiefere Spiele für alle, die gern planen: mehr Entscheidungen, mehr Strategie, längere Abende. Kostenlos im Browser, mit deinen Freunden.",
    },
    duo: {
      heading: "Spiele zu zweit",
      title: "Brettspiele für zwei online spielen",
      description: "Brett- und Kartenspiele für zwei: zuerst die fürs Duell gemachten, dann die, die zu zweit genauso gut funktionieren. Kostenlos im Browser.",
    },
    quick: {
      heading: "Schnelle Spiele",
      title: "Schnelle Brettspiele online spielen",
      description: "Spiele, die in 20 Minuten oder weniger vorbei sind: eine Partie zwischendurch oder drei hintereinander. Kostenlos im Browser, mit deinen Freunden.",
    },
    deduction: {
      heading: "Deduktionsspiele",
      title: "Deduktionsspiele online spielen",
      description: "Hinweise, Ausschlussverfahren und der richtige Geistesblitz: Spiele, in denen gewinnt, wer es zuerst durchschaut. Kostenlos im Browser.",
    },
    kids: {
      heading: "Spiele mit Kindern",
      title: "Brettspiele online mit Kindern spielen",
      description: "Einfache Regeln und kurze Züge, ab 7 Jahren oder jünger, für Kinder und Erwachsene am selben Tisch. Kostenlos im Browser.",
    },
    takethat: {
      heading: "Fiese Spiele",
      title: "Ärgerspiele online spielen",
      description: "Stehlen, sabotieren, verraten: Spiele, in denen der beste Zug der ist, der einem anderen den Plan verdirbt. Kostenlos im Browser, mit deinen Freunden.",
    },
    tricks: {
      heading: "Stichspiele",
      title: "Stichspiele online spielen",
      description: "Farbe bedienen, trumpfen, den Stich machen oder vermeiden: die große Familie der Stichspiele. Kostenlos im Browser, mit deinen Freunden.",
    },
    solo: {
      heading: "Solospiele",
      title: "Brettspiele online allein spielen",
      description: "Brett- und Kartenspiele, die auch allein funktionieren, für Abende, an denen sonst niemand da ist. Kostenlos im Browser.",
    },
  },
  card: {
    soon: "Demnächst",
    beta: "Beta",
    new: "Neu",
    players: (min, max) => `${range(min, max)} Spieler`,
    minutes: (m) => `${m} Min.`,
    ages: (age) => `Ab ${age} Jahren`,
  },
  scroll: { back: (row) => `${row} zurückblättern`, forward: (row) => `${row} weiterblättern` },
  categories: {
    alliances: "Allianzen",
    ambiance: "Partystimmung",
    asymmetrical: "Asymmetrisch",
    betrayal: "Verrat",
    collection: "Sammeln",
    cooperation: "Kooperation",
    deduction: "Deduktion",
    discard: "Ablegen",
    draft: "Draft",
    folds: "Stiche",
    "hidden role": "Geheime Rolle",
    majority: "Mehrheiten",
    management: "Management",
    memory: "Gedächtnis",
    negotiation: "Verhandlung",
    "push your luck": "Push your Luck",
    "semi-cooperation": "Teilkooperation",
    plotting: "Programmierung",
    strategy: "Strategie",
    "take that": "Ärgern",
    bluff: "Bluff",
  },
}

const zh: HubTexts = {
  home: {
    title: ["在线畅玩", "你最爱的桌游{cards}"],
    metaTitle: "在浏览器里畅玩你最爱的桌游，免费，无需下载",
    metaDescription: "在浏览器里在线玩桌游和卡牌游戏，电脑、手机和平板都能玩，免费且无需下载，与朋友和来自世界各地的玩家一起。选一款游戏，开一张牌桌，分享链接即可。",
    perks: ["免费畅玩", "无需下载", "无需注册", "电脑、平板和手机"],
    gamesByKind: "按类型浏览游戏",
    seeAll: "查看全部",
    seeAllOf: (shelf) => `查看全部${shelf}`,
    sections: {
      tables: { label: "进行中的牌桌", action: "查看全部牌桌" },
      tournaments: { label: "进行中的锦标赛", action: "查看全部锦标赛" },
      whatsNew: { label: "最新动态", action: "查看最新动态" },
    },
  },
  empty: {
    tables: { heading: "暂时没有可加入的牌桌", description: "房主向所有人开放、正在等待玩家的牌桌会显示在这里。从任意游戏开一张牌桌，设为公开或分享链接。" },
    tournaments: { heading: "暂时没有锦标赛", description: "好友之间的锦标赛和公开锦标赛即将上线。进行中的锦标赛会显示在这里。" },
    whatsNew: { heading: "暂时没有内容", description: "新游戏和每个版本的更新说明会发布在这里。" },
  },
  figures: { online: () => "位玩家在线", members: () => "位会员", games: () => "款游戏" },
  search: { label: "搜索游戏", short: "搜索", placeholder: "搜索游戏、设计师、出版商...", suggested: "推荐游戏", people: "设计师与美术", publishers: "出版商", move: "移动", open: "打开", clear: "清除搜索", elsewhere: "平台上还没有", want: "我感兴趣", wanted: "已记下", unwant: "取消" },
  filters: {
    category: "类别",
    categories: "类别",
    clear: "清除",
    duration: "时长",
    upToMinutes: (m) => `最多 ${m} 分钟`,
    longest: "最长时长",
    complexity: "复杂度",
    complexityUpTo: (level, of) => `复杂度最高 ${level}/${of}`,
    complexityNames: ["轻度", "偏轻", "中等", "偏重", "重度"],
    age: "年龄",
    players: "玩家",
    playersSays: (n, orMore) => (orMore ? `${n} 人及以上` : `${n} 人`),
    filters: "筛选",
    show: (games) => `查看 ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} 款游戏` : `${total} 款游戏中的 ${shown} 款`),
    games: (n) => `${n} 款游戏`,
    filtersCount: (n) => `${n} 个筛选条件`,
    allGames: "全部游戏",
    results: "搜索结果",
    resultsFor: (text) => `“${text}”的搜索结果`,
    noMatch: "没有匹配的游戏",
    noMatchHint: "换个关键词试试，或者重置筛选条件。",
    reset: "重置筛选",
  },
  sort: { label: "排序", trending: "热门", name: "A–Z", newest: "最新" },
  games: { title: "游戏", metaTitle: "免费在线桌游", metaDescription: "Play Board Games Online 的全部桌游和卡牌游戏，包括现在就能玩的和即将上线的。可按人数、时长和年龄筛选。" },
  shelves: {
    party: { heading: "聚会游戏", title: "与朋友在线玩的聚会游戏", description: "适合大桌的轻松游戏：六人或以上，一分钟学会规则，第一轮就笑声不断。在浏览器里免费畅玩。" },
    coop: { heading: "合作游戏", title: "在线玩合作桌游", description: "一起赢，一起输：所有玩家组成一队对抗游戏的桌游和卡牌游戏。与朋友在浏览器里免费畅玩。" },
    bluff: { heading: "诈唬与隐藏身份", title: "在线玩诈唬和隐藏身份游戏", description: "说谎、怀疑、揭穿：诈唬、背叛和隐藏身份的游戏，看透对手就是一切。在浏览器里免费畅玩。" },
    expert: { heading: "硬核游戏", title: "在线玩硬核策略桌游", description: "为喜欢规划的玩家准备的深度游戏：更多选择、更多策略、更长的夜晚。与朋友在浏览器里免费畅玩。" },
    duo: { heading: "双人游戏", title: "在线玩双人桌游", description: "双人桌游和卡牌游戏：先是专为对决设计的，再是两人玩同样精彩的。在浏览器里免费畅玩。" },
    quick: { heading: "快速游戏", title: "在线玩快节奏桌游", description: "20 分钟以内就能结束的游戏：忙里偷闲来一局，或者连玩三局。与朋友在浏览器里免费畅玩。" },
    deduction: { heading: "推理游戏", title: "在线玩推理桌游", description: "线索、排除法和灵光一现：谁先想明白，谁就赢。在浏览器里免费畅玩。" },
    kids: { heading: "和孩子一起玩", title: "和孩子在线玩的桌游", description: "规则简单、回合短，7 岁或更小就能玩，大人小孩同桌同乐。在浏览器里免费畅玩。" },
    takethat: { heading: "互相使坏", title: "在线玩互相攻击的桌游", description: "偷牌、破坏、背叛：最妙的一手，就是毁掉别人的那一手。与朋友在浏览器里免费畅玩。" },
    tricks: { heading: "吃墩游戏", title: "在线玩吃墩卡牌游戏", description: "跟花色、出将牌、赢下一墩或躲开它：吃墩卡牌游戏的大家族。与朋友在浏览器里免费畅玩。" },
    solo: { heading: "单人游戏", title: "在线玩单人桌游", description: "一个人也能玩的桌游和卡牌游戏，适合没人陪的夜晚。在浏览器里免费畅玩。" },
  },
  card: {
    soon: "即将推出",
    beta: "测试版",
    new: "新",
    players: (min, max) => `${range(min, max)} 人`,
    minutes: (m) => `${m} 分钟`,
    ages: (age) => `${age} 岁以上`,
  },
  scroll: { back: (row) => `向后滚动${row}`, forward: (row) => `向前滚动${row}` },
  categories: {
    alliances: "结盟",
    ambiance: "欢乐",
    asymmetrical: "非对称",
    betrayal: "背叛",
    collection: "收集",
    cooperation: "合作",
    deduction: "推理",
    discard: "弃牌",
    draft: "轮抽",
    folds: "吃墩",
    "hidden role": "隐藏身份",
    majority: "多数控制",
    management: "经营",
    memory: "记忆",
    negotiation: "谈判",
    "push your luck": "拼运气",
    "semi-cooperation": "半合作",
    plotting: "行动编程",
    strategy: "策略",
    "take that": "互相伤害",
    bluff: "诈唬",
  },
}

const ja: HubTexts = {
  home: {
    title: ["好きなボードゲームを", "{cards}オンラインで"],
    metaTitle: "好きなボードゲームをブラウザで、無料・ダウンロード不要",
    metaDescription:
      "ボードゲームやカードゲームをブラウザでオンラインプレイ。パソコン、スマホ、タブレットで、無料でダウンロード不要、友だちや世界中のプレイヤーと遊べます。ゲームを選んでテーブルを開き、リンクを共有するだけ。",
    perks: ["無料で遊べる", "ダウンロード不要", "登録不要", "パソコン・タブレット・スマホ"],
    gamesByKind: "ジャンル別のゲーム",
    seeAll: "すべて見る",
    seeAllOf: (shelf) => `${shelf}をすべて見る`,
    sections: {
      tables: { label: "進行中のテーブル", action: "すべてのテーブルを見る" },
      tournaments: { label: "開催中のトーナメント", action: "すべてのトーナメントを見る" },
      whatsNew: { label: "最新情報", action: "最新情報を見る" },
    },
  },
  empty: {
    tables: {
      heading: "参加できるテーブルはまだありません",
      description: "ホストが全員に公開し、プレイヤーを待っているテーブルがここに表示されます。ゲームからテーブルを開いて、公開するかリンクを共有しましょう。",
    },
    tournaments: { heading: "トーナメントはまだありません", description: "友だち同士のトーナメントや公開トーナメントを準備中です。開催中のトーナメントはここに表示されます。" },
    whatsNew: { heading: "まだ読むものはありません", description: "新しいゲームや各リリースのお知らせはここに掲載されます。" },
  },
  figures: { online: () => "人がオンライン", members: () => "人のメンバー", games: () => "個のゲーム" },
  search: { label: "ゲームを検索", short: "検索", placeholder: "ゲーム、デザイナー、出版社を検索...", suggested: "おすすめのゲーム", people: "デザイナーとアーティスト", publishers: "出版社", move: "移動", open: "開く", clear: "検索をクリア", elsewhere: "まだ未対応のゲーム", want: "興味があります", wanted: "記録しました", unwant: "取り消す" },
  filters: {
    category: "カテゴリー",
    categories: "カテゴリー",
    clear: "クリア",
    duration: "プレイ時間",
    upToMinutes: (m) => `${m}分以内`,
    longest: "最長のプレイ時間",
    complexity: "難易度",
    complexityUpTo: (level, of) => `難易度 ${of}段階中 ${level} まで`,
    complexityNames: ["軽量級", "やや軽量級", "中量級", "やや重量級", "重量級"],
    age: "対象年齢",
    players: "人数",
    playersSays: (n, orMore) => (orMore ? `${n}人以上` : `${n}人`),
    filters: "フィルター",
    show: (games) => `${games}を見る`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total}個のゲーム` : `${total}個中${shown}個のゲーム`),
    games: (n) => `${n}個のゲーム`,
    filtersCount: (n) => `フィルター${n}件`,
    allGames: "すべてのゲーム",
    results: "検索結果",
    resultsFor: (text) => `「${text}」の検索結果`,
    noMatch: "一致するゲームはありません",
    noMatchHint: "別の言葉で探すか、フィルターをリセットしてください。",
    reset: "フィルターをリセット",
  },
  sort: { label: "並べ替え", trending: "人気順", name: "A–Z", newest: "新着順" },
  games: { title: "ゲーム", metaTitle: "無料で遊べるオンラインボードゲーム", metaDescription: "Play Board Games Online のボードゲームとカードゲームの一覧。今すぐ遊べるものも、近日公開のものも。人数、プレイ時間、年齢で絞り込めます。" },
  shelves: {
    party: {
      heading: "パーティーゲーム",
      title: "友だちとオンラインで遊べるパーティーゲーム",
      description: "大人数で楽しめる軽いゲーム。6人以上で遊べて、ルールは1分で覚えられ、最初のターンから笑いが起きます。ブラウザで無料で遊べます。",
    },
    coop: {
      heading: "協力ゲーム",
      title: "オンラインで遊べる協力ボードゲーム",
      description: "勝つも負けるも一緒。プレイヤー全員がチームになってゲームに挑むボードゲームとカードゲーム。友だちとブラウザで無料で遊べます。",
    },
    bluff: {
      heading: "ブラフと正体隠匿",
      title: "オンラインで遊べるブラフ・正体隠匿ゲーム",
      description: "嘘をつき、疑い、見破る。ブラフ、裏切り、正体隠匿のゲームでは、相手を読むことがすべてです。ブラウザで無料で遊べます。",
    },
    expert: {
      heading: "重量級ゲーム",
      title: "オンラインで遊べる重量級ボードゲーム",
      description: "計画を立てるのが好きな人のための奥深いゲーム。選択肢も戦略も多く、長い夜に。友だちとブラウザで無料で遊べます。",
    },
    duo: {
      heading: "2人用ゲーム",
      title: "オンラインで遊べる2人用ボードゲーム",
      description: "2人で遊べるボードゲームとカードゲーム。まずは対戦用に作られたもの、次に2人でも同じくらい楽しめるもの。ブラウザで無料で遊べます。",
    },
    quick: {
      heading: "短時間で遊べるゲーム",
      title: "オンラインで遊べる短時間ボードゲーム",
      description: "20分以内で終わるゲーム。すきま時間に1回、または続けて3回。友だちとブラウザで無料で遊べます。",
    },
    deduction: {
      heading: "推理ゲーム",
      title: "オンラインで遊べる推理ゲーム",
      description: "手がかりを集め、可能性を消し、ひらめく。先に見抜いた人が勝つゲームです。ブラウザで無料で遊べます。",
    },
    kids: {
      heading: "子どもと遊べるゲーム",
      title: "子どもとオンラインで遊べるボードゲーム",
      description: "ルールは簡単で手番は短く、7歳以下から遊べます。子どもも大人も同じテーブルで。ブラウザで無料で遊べます。",
    },
    takethat: {
      heading: "妨害ゲーム",
      title: "オンラインで遊べる妨害系ゲーム",
      description: "奪い、邪魔し、裏切る。最高の一手は、誰かの一手を台無しにする一手です。友だちとブラウザで無料で遊べます。",
    },
    tricks: {
      heading: "トリックテイキング",
      title: "オンラインで遊べるトリックテイキングゲーム",
      description: "スートに従い、切り札を出し、トリックを取るか避けるか。トリックテイキングのカードゲームが揃っています。友だちとブラウザで無料で遊べます。",
    },
    solo: {
      heading: "1人で遊べるゲーム",
      title: "オンラインで1人で遊べるボードゲーム",
      description: "1人でも遊べるボードゲームとカードゲーム。相手がいない夜に。ブラウザで無料で遊べます。",
    },
  },
  card: {
    soon: "近日公開",
    beta: "ベータ",
    new: "新着",
    players: (min, max) => (max === null ? `${min}人以上` : min === max ? `${min}人` : `${min}〜${max}人`),
    minutes: (m) => `${m}分`,
    ages: (age) => `${age}歳以上`,
  },
  scroll: { back: (row) => `${row}を前へスクロール`, forward: (row) => `${row}を次へスクロール` },
  categories: {
    alliances: "同盟",
    ambiance: "パーティー",
    asymmetrical: "非対称",
    betrayal: "裏切り",
    collection: "コレクション",
    cooperation: "協力",
    deduction: "推理",
    discard: "捨て札",
    draft: "ドラフト",
    folds: "トリックテイキング",
    "hidden role": "正体隠匿",
    majority: "マジョリティ",
    management: "リソース管理",
    memory: "記憶",
    negotiation: "交渉",
    "push your luck": "バースト",
    "semi-cooperation": "半協力",
    plotting: "プロット",
    strategy: "戦略",
    "take that": "妨害",
    bluff: "ブラフ",
  },
}

const ru: HubTexts = {
  home: {
    title: ["Играй в любимые", "наст{coin}льные игры {cards}{suits}нлайн"],
    metaTitle: "Любимые настольные игры в браузере, бесплатно и без скачивания",
    metaDescription:
      "Играй в настольные и карточные игры онлайн прямо в браузере, на компьютере, телефоне или планшете, бесплатно и без скачивания, с друзьями и игроками со всего мира. Выбери игру, открой стол и поделись ссылкой.",
    perks: ["Бесплатно", "Без скачивания", "Без регистрации", "Компьютер, планшет и телефон"],
    gamesByKind: "Игры по жанрам",
    seeAll: "Смотреть все",
    seeAllOf: (shelf) => `Смотреть все: ${shelf.toLowerCase()}`,
    sections: {
      tables: { label: "Идущие столы", action: "Все столы" },
      tournaments: { label: "Идущие турниры", action: "Все турниры" },
      whatsNew: { label: "Что нового", action: "Смотреть, что нового" },
    },
  },
  empty: {
    tables: {
      heading: "Пока нет столов, к которым можно присоединиться",
      description: "Здесь появляются столы, которые хозяева открыли для всех, пока они ждут игроков. Открой стол в любой игре, сделай его публичным или поделись ссылкой.",
    },
    tournaments: { heading: "Турниров пока нет", description: "Турниры с друзьями и открытые турниры уже на подходе. Идущие турниры появятся здесь." },
    whatsNew: { heading: "Пока нечего читать", description: "Здесь будут новые игры и заметки о каждом обновлении." },
  },
  figures: {
    online: (n) => plural("ru", n, { one: "игрок онлайн", few: "игрока онлайн", many: "игроков онлайн", other: "игрока онлайн" }),
    members: (n) => plural("ru", n, { one: "участник", few: "участника", many: "участников", other: "участника" }),
    games: (n) => plural("ru", n, { one: "игра", few: "игры", many: "игр", other: "игры" }),
  },
  search: { label: "Поиск игр", short: "Поиск", placeholder: "Игры, авторы, издатели...", suggested: "Предлагаемые игры", people: "Авторы и художники", publishers: "Издатели", move: "Перейти", open: "Открыть", clear: "Очистить поиск", elsewhere: "Пока нет на платформе", want: "Мне интересно", wanted: "Записано", unwant: "Убрать" },
  filters: {
    category: "Категория",
    categories: "Категории",
    clear: "Сбросить",
    duration: "Длительность",
    upToMinutes: (m) => `До ${m} минут`,
    longest: "Максимальная длительность",
    complexity: "Сложность",
    complexityUpTo: (level, of) => `Сложность до ${level} из ${of}`,
    complexityNames: ["лёгкая", "ниже средней", "средняя", "выше средней", "высокая"],
    age: "Возраст",
    players: "Игроки",
    playersSays: (n, orMore) =>
      `${orMore ? "от " : ""}${n} ${orMore ? plural("ru", n, { one: "игрока", other: "игроков" }) : plural("ru", n, { one: "игрок", few: "игрока", many: "игроков", other: "игрока" })}`,
    filters: "Фильтры",
    show: (games) => `Показать: ${games}`,
  },
  list: {
    count: (shown, total) =>
      shown === total
        ? `${total} ${plural("ru", total, { one: "игра", few: "игры", many: "игр", other: "игры" })}`
        : `${shown} из ${total} ${plural("ru", total, { one: "игры", other: "игр" })}`,
    games: (n) => `${n} ${plural("ru", n, { one: "игра", few: "игры", many: "игр", other: "игры" })}`,
    filtersCount: (n) => `${n} ${plural("ru", n, { one: "фильтр", few: "фильтра", many: "фильтров", other: "фильтра" })}`,
    allGames: "Все игры",
    results: "Результаты",
    resultsFor: (text) => `Результаты по запросу «${text}»`,
    noMatch: "Подходящих игр нет",
    noMatchHint: "Попробуй другое слово или сбрось фильтры.",
    reset: "Сбросить фильтры",
  },
  sort: { label: "Сортировка", trending: "Популярные", name: "А–Я", newest: "Новые" },
  games: {
    title: "Игры",
    metaTitle: "Настольные игры онлайн бесплатно",
    metaDescription: "Все настольные и карточные игры Play Board Games Online: те, в которые можно играть уже сейчас, и те, что скоро появятся. Фильтруй по числу игроков, длительности и возрасту.",
  },
  shelves: {
    party: {
      heading: "Игры для вечеринок",
      title: "Игры для вечеринок онлайн с друзьями",
      description: "Лёгкие игры для большой компании: от шести игроков, правила за минуту и смех с первого хода. Бесплатно в браузере.",
    },
    coop: {
      heading: "Кооперативные игры",
      title: "Кооперативные настольные игры онлайн",
      description: "Побеждать и проигрывать вместе: настольные и карточные игры, где все игроки — одна команда против игры. Бесплатно в браузере с друзьями.",
    },
    bluff: {
      heading: "Блеф и скрытые роли",
      title: "Игры с блефом и скрытыми ролями онлайн",
      description: "Лгать, подозревать, разоблачать: игры с блефом, предательством и скрытыми ролями, где всё решает умение читать других. Бесплатно в браузере.",
    },
    expert: {
      heading: "Игры для опытных",
      title: "Сложные настольные игры онлайн",
      description: "Глубокие игры для тех, кто любит планировать: больше решений, больше стратегии, долгие вечера. Бесплатно в браузере с друзьями.",
    },
    duo: {
      heading: "Игры на двоих",
      title: "Настольные игры на двоих онлайн",
      description: "Настольные и карточные игры на двоих: сначала созданные для дуэли, затем те, что вдвоём играются не хуже. Бесплатно в браузере.",
    },
    quick: {
      heading: "Быстрые игры",
      title: "Быстрые настольные игры онлайн",
      description: "Игры на 20 минут или меньше: одна партия между делами или три подряд. Бесплатно в браузере с друзьями.",
    },
    deduction: {
      heading: "Игры на дедукцию",
      title: "Игры на дедукцию онлайн",
      description: "Подсказки, отброшенные версии и вовремя пришедшая догадка: побеждает тот, кто разгадает первым. Бесплатно в браузере.",
    },
    kids: {
      heading: "Игры с детьми",
      title: "Настольные игры онлайн с детьми",
      description: "Простые правила и короткие ходы, с 7 лет или младше, для детей и взрослых за одним столом. Бесплатно в браузере.",
    },
    takethat: {
      heading: "Подставы",
      title: "Игры с подставами онлайн",
      description: "Красть, вредить, предавать: игры, где лучший ход портит чужой. Бесплатно в браузере с друзьями.",
    },
    tricks: {
      heading: "Игры на взятки",
      title: "Карточные игры на взятки онлайн",
      description: "Ходить в масть, бить козырем, брать взятку или избегать её: большая семья карточных игр на взятки. Бесплатно в браузере с друзьями.",
    },
    solo: {
      heading: "Игры для одного",
      title: "Настольные игры для одного онлайн",
      description: "Настольные и карточные игры, в которые можно играть и одному, для вечеров без компании. Бесплатно в браузере.",
    },
  },
  card: {
    soon: "Скоро",
    beta: "Бета",
    new: "Новинка",
    players: (min, max) => `${range(min, max)} ${plural("ru", max ?? min, max === null ? { one: "игрока", other: "игроков" } : { one: "игрок", few: "игрока", many: "игроков", other: "игрока" })}`,
    minutes: (m) => `${m} мин`,
    ages: (age) => `${age}+`,
  },
  scroll: { back: (row) => `Прокрутить назад: ${row}`, forward: (row) => `Прокрутить вперёд: ${row}` },
  categories: {
    alliances: "Союзы",
    ambiance: "Для вечеринок",
    asymmetrical: "Асимметричная",
    betrayal: "Предательство",
    collection: "Коллекционирование",
    cooperation: "Кооператив",
    deduction: "Дедукция",
    discard: "Сброс",
    draft: "Драфт",
    folds: "Взятки",
    "hidden role": "Скрытые роли",
    majority: "Большинство",
    management: "Управление",
    memory: "Память",
    negotiation: "Переговоры",
    "push your luck": "Испытай удачу",
    "semi-cooperation": "Полукооператив",
    plotting: "Программирование",
    strategy: "Стратегия",
    "take that": "Подставы",
    bluff: "Блеф",
  },
}

const ar: HubTexts = {
  home: {
    title: ["العب ألعاب الطاولة", "المفضلة لديك {cards}عبر الإنترنت"],
    metaTitle: "ألعاب الطاولة المفضلة لديك في متصفحك، مجانًا ودون تنزيل",
    metaDescription: "العب ألعاب الطاولة والورق عبر الإنترنت في متصفحك، على الحاسوب أو الهاتف أو الجهاز اللوحي، مجانًا ودون تنزيل، مع أصدقائك ومع لاعبين من حول العالم. اختر لعبة، وافتح طاولة، وشارك الرابط.",
    perks: ["مجانية", "دون تنزيل", "دون تسجيل", "الحاسوب والجهاز اللوحي والهاتف"],
    gamesByKind: "الألعاب حسب النوع",
    seeAll: "عرض الكل",
    seeAllOf: (shelf) => `عرض كل ${shelf}`,
    sections: {
      tables: { label: "طاولات جارية", action: "عرض كل الطاولات" },
      tournaments: { label: "بطولات جارية", action: "عرض كل البطولات" },
      whatsNew: { label: "الجديد", action: "عرض الجديد" },
    },
  },
  empty: {
    tables: {
      heading: "لا توجد طاولة للانضمام بعد",
      description: "تظهر هنا الطاولات التي يفتحها أصحابها للجميع ما دامت تنتظر لاعبين. افتح طاولة من أي لعبة، واجعلها عامة أو شارك رابطها.",
    },
    tournaments: { heading: "لا توجد بطولات بعد", description: "البطولات بين الأصدقاء والبطولات العامة في الطريق. ستظهر البطولات الجارية هنا." },
    whatsNew: { heading: "لا شيء للقراءة بعد", description: "ستُنشر هنا الألعاب الجديدة وملاحظات كل إصدار." },
  },
  figures: {
    online: (n) => plural("ar", n, { one: "لاعب متصل", two: "لاعبان متصلان", few: "لاعبين متصلين", many: "لاعبًا متصلًا", other: "لاعب متصل" }),
    members: (n) => plural("ar", n, { one: "عضو", two: "عضوان", few: "أعضاء", many: "عضوًا", other: "عضو" }),
    games: (n) => plural("ar", n, { one: "لعبة", two: "لعبتان", few: "ألعاب", many: "لعبة", other: "لعبة" }),
  },
  search: { label: "ابحث عن الألعاب", short: "بحث", placeholder: "ألعاب، مصممون، ناشرون...", suggested: "ألعاب مقترحة", people: "المصممون والرسامون", publishers: "الناشرون", move: "تنقّل", open: "فتح", clear: "مسح البحث", elsewhere: "ليست على المنصة بعد", want: "يهمّني ذلك", wanted: "تم التسجيل", unwant: "إزالة" },
  filters: {
    category: "الفئة",
    categories: "الفئات",
    clear: "مسح",
    duration: "المدة",
    upToMinutes: (m) => `حتى ${m} دقيقة`,
    longest: "أطول مدة",
    complexity: "الصعوبة",
    complexityUpTo: (level, of) => `الصعوبة حتى ${level} من ${of}`,
    complexityNames: ["خفيفة", "خفيفة إلى متوسطة", "متوسطة", "متوسطة إلى عالية", "عالية"],
    age: "العمر",
    players: "اللاعبون",
    playersSays: (n, orMore) => (orMore ? `${n} لاعبين أو أكثر` : n === 1 ? "لاعب واحد" : n === 2 ? "لاعبان" : `${n} لاعبين`),
    filters: "عوامل التصفية",
    show: (games) => `عرض ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `عدد الألعاب: ${total}` : `${shown} من ${total} لعبة`),
    games: (n) => `عدد الألعاب: ${n}`,
    filtersCount: (n) => `عوامل التصفية: ${n}`,
    allGames: "كل الألعاب",
    results: "النتائج",
    resultsFor: (text) => `نتائج «${text}»`,
    noMatch: "لا توجد لعبة مطابقة",
    noMatchHint: "جرّب كلمة أخرى، أو أعد ضبط عوامل التصفية.",
    reset: "إعادة ضبط عوامل التصفية",
  },
  sort: { label: "الترتيب حسب", trending: "الأكثر رواجًا", name: "أ–ي", newest: "الأحدث" },
  games: { title: "الألعاب", metaTitle: "ألعاب طاولة مجانية عبر الإنترنت", metaDescription: "كل ألعاب الطاولة والورق على Play Board Games Online، المتاحة الآن والقادمة قريبًا. صفّها حسب عدد اللاعبين والمدة والعمر." },
  shelves: {
    party: {
      heading: "ألعاب الحفلات",
      title: "ألعاب حفلات للعب عبر الإنترنت مع الأصدقاء",
      description: "ألعاب خفيفة لطاولة كبيرة: ستة لاعبين أو أكثر، وقواعد تُتعلَّم في دقيقة، وضحك من الجولة الأولى. مجانًا في متصفحك.",
    },
    coop: {
      heading: "ألعاب تعاونية",
      title: "ألعاب طاولة تعاونية للعب عبر الإنترنت",
      description: "الفوز معًا أو الخسارة معًا: ألعاب طاولة وورق يكون فيها اللاعبون فريقًا واحدًا ضد اللعبة. مجانًا في متصفحك مع أصدقائك.",
    },
    bluff: {
      heading: "الخداع والأدوار الخفية",
      title: "ألعاب الخداع والأدوار الخفية عبر الإنترنت",
      description: "اكذب، اشكّ، اكشف: ألعاب خداع وخيانة وأدوار خفية، حيث قراءة الآخرين هي كل شيء. مجانًا في متصفحك.",
    },
    expert: {
      heading: "ألعاب للخبراء",
      title: "ألعاب طاولة للخبراء عبر الإنترنت",
      description: "ألعاب أعمق لمن يحب التخطيط: خيارات أكثر، واستراتيجية أكثر، وأمسيات أطول. مجانًا في متصفحك مع أصدقائك.",
    },
    duo: {
      heading: "ألعاب لشخصين",
      title: "ألعاب طاولة لشخصين عبر الإنترنت",
      description: "ألعاب طاولة وورق لشخصين: أولًا المصممة للمبارزة، ثم التي تُلعب بالمتعة نفسها بين اثنين. مجانًا في متصفحك.",
    },
    quick: {
      heading: "ألعاب سريعة",
      title: "ألعاب طاولة سريعة عبر الإنترنت",
      description: "ألعاب تنتهي في 20 دقيقة أو أقل: جولة بين موعدين، أو ثلاث جولات متتالية. مجانًا في متصفحك مع أصدقائك.",
    },
    deduction: {
      heading: "ألعاب الاستنتاج",
      title: "ألعاب الاستنتاج عبر الإنترنت",
      description: "أدلة واحتمالات تُستبعد وفكرة تلمع في وقتها: ألعاب يفوز فيها من يفهم أولًا. مجانًا في متصفحك.",
    },
    kids: {
      heading: "ألعاب مع الأطفال",
      title: "ألعاب طاولة للعب مع الأطفال عبر الإنترنت",
      description: "قواعد بسيطة وأدوار قصيرة، من عمر 7 سنوات أو أقل، للأطفال والكبار حول الطاولة نفسها. مجانًا في متصفحك.",
    },
    takethat: {
      heading: "ضربات ماكرة",
      title: "ألعاب المواجهة المباشرة عبر الإنترنت",
      description: "اسرق، خرّب، اغدر: ألعاب أفضل حركة فيها هي التي تفسد حركة غيرك. مجانًا في متصفحك مع أصدقائك.",
    },
    tricks: {
      heading: "ألعاب الأكلات",
      title: "ألعاب ورق الأكلات عبر الإنترنت",
      description: "اتبع النقش، اقطع بالحكم، خذ الأكلة أو تجنّبها: العائلة الكبيرة لألعاب الأكلات. مجانًا في متصفحك مع أصدقائك.",
    },
    solo: {
      heading: "ألعاب فردية",
      title: "ألعاب طاولة للاعب واحد عبر الإنترنت",
      description: "ألعاب طاولة وورق يمكن لعبها منفردًا أيضًا، للأمسيات التي لا يكون فيها أحد. مجانًا في متصفحك.",
    },
  },
  card: {
    soon: "قريبًا",
    beta: "تجريبي",
    new: "جديد",
    players: (min, max) => (min === max && max === 1 ? "لاعب واحد" : `${range(min, max)} لاعبين`),
    minutes: (m) => `${m} دقيقة`,
    ages: (age) => `من ${age} سنوات`,
  },
  scroll: { back: (row) => `التمرير إلى الخلف: ${row}`, forward: (row) => `التمرير إلى الأمام: ${row}` },
  categories: {
    alliances: "تحالفات",
    ambiance: "أجواء",
    asymmetrical: "غير متماثلة",
    betrayal: "خيانة",
    collection: "جمع",
    cooperation: "تعاون",
    deduction: "استنتاج",
    discard: "تخلّص",
    draft: "اختيار البطاقات",
    folds: "أكلات",
    "hidden role": "دور خفي",
    majority: "أغلبية",
    management: "إدارة",
    memory: "ذاكرة",
    negotiation: "تفاوض",
    "push your luck": "المجازفة",
    "semi-cooperation": "شبه تعاونية",
    plotting: "برمجة الحركات",
    strategy: "استراتيجية",
    "take that": "مواجهة مباشرة",
    bluff: "خداع",
  },
}

const bn: HubTexts = {
  home: {
    title: ["তোমার প্রিয় বোর্ড গেম", "{cards}অনলাইনে খেলো"],
    metaTitle: "তোমার প্রিয় বোর্ড গেম ব্রাউজারে, বিনামূল্যে, ডাউনলোড ছাড়াই",
    metaDescription:
      "ব্রাউজারেই অনলাইনে বোর্ড গেম আর কার্ড গেম খেলো, কম্পিউটার, ফোন বা ট্যাবলেটে, বিনামূল্যে আর ডাউনলোড ছাড়াই, বন্ধুদের সঙ্গে আর সারা বিশ্বের খেলোয়াড়দের সঙ্গে। একটা গেম বেছে নাও, টেবিল খোলো, লিংক শেয়ার করো।",
    perks: ["বিনামূল্যে", "ডাউনলোড লাগে না", "সাইন-আপ লাগে না", "কম্পিউটার, ট্যাবলেট আর ফোন"],
    gamesByKind: "ধরন অনুযায়ী গেম",
    seeAll: "সব দেখো",
    seeAllOf: (shelf) => `সব ${shelf} দেখো`,
    sections: {
      tables: { label: "চলমান টেবিল", action: "সব টেবিল দেখো" },
      tournaments: { label: "চলমান টুর্নামেন্ট", action: "সব টুর্নামেন্ট দেখো" },
      whatsNew: { label: "নতুন কী", action: "নতুন কী দেখো" },
    },
  },
  empty: {
    tables: {
      heading: "এখনো যোগ দেওয়ার মতো কোনো টেবিল নেই",
      description: "হোস্টরা সবার জন্য খুলে দেওয়া যে টেবিলগুলো খেলোয়াড়ের অপেক্ষায় আছে, সেগুলো এখানে দেখা যায়। যেকোনো গেম থেকে একটা টেবিল খোলো, পাবলিক করো বা লিংক শেয়ার করো।",
    },
    tournaments: { heading: "এখনো কোনো টুর্নামেন্ট নেই", description: "বন্ধুদের মধ্যে আর সবার জন্য টুর্নামেন্ট আসছে। চলমান টুর্নামেন্টগুলো এখানে দেখা যাবে।" },
    whatsNew: { heading: "এখনো পড়ার মতো কিছু নেই", description: "নতুন গেম আর প্রতিটি রিলিজের খবর এখানে প্রকাশিত হবে।" },
  },
  figures: { online: () => "জন খেলোয়াড় অনলাইনে", members: () => "জন সদস্য", games: () => "টি গেম" },
  search: { label: "গেম খুঁজুন", short: "খুঁজুন", placeholder: "গেম, ডিজাইনার, প্রকাশক খুঁজুন...", suggested: "প্রস্তাবিত গেম", people: "ডিজাইনার ও শিল্পী", publishers: "প্রকাশক", move: "সরান", open: "খুলুন", clear: "খোঁজা মুছুন", elsewhere: "এখনও প্ল্যাটফর্মে নেই", want: "আমি আগ্রহী", wanted: "নোট করা হয়েছে", unwant: "সরিয়ে নিন" },
  filters: {
    category: "বিভাগ",
    categories: "বিভাগ",
    clear: "মুছুন",
    duration: "সময়",
    upToMinutes: (m) => `সর্বোচ্চ ${m} মিনিট`,
    longest: "সর্বোচ্চ সময়",
    complexity: "জটিলতা",
    complexityUpTo: (level, of) => `${of}-এর মধ্যে সর্বোচ্চ ${level} জটিলতা`,
    complexityNames: ["সহজ", "মোটামুটি সহজ", "মাঝারি", "মোটামুটি কঠিন", "কঠিন"],
    age: "বয়স",
    players: "খেলোয়াড়",
    playersSays: (n, orMore) => (orMore ? `${n} বা তার বেশি খেলোয়াড়` : `${n} জন খেলোয়াড়`),
    filters: "ফিল্টার",
    show: (games) => `${games} দেখো`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total}টি গেম` : `${total}টির মধ্যে ${shown}টি গেম`),
    games: (n) => `${n}টি গেম`,
    filtersCount: (n) => `${n}টি ফিল্টার`,
    allGames: "সব গেম",
    results: "ফলাফল",
    resultsFor: (text) => `“${text}”-এর ফলাফল`,
    noMatch: "কোনো গেম মেলেনি",
    noMatchHint: "অন্য কোনো শব্দ দিয়ে চেষ্টা করো, বা ফিল্টারগুলো আগের অবস্থায় ফিরিয়ে দাও।",
    reset: "ফিল্টার রিসেট করো",
  },
  sort: { label: "সাজাও", trending: "জনপ্রিয়", name: "A–Z", newest: "নতুন" },
  games: {
    title: "গেম",
    metaTitle: "বিনামূল্যে অনলাইন বোর্ড গেম",
    metaDescription: "Play Board Games Online-এর সব বোর্ড আর কার্ড গেম, এখনই খেলার মতো আর শিগগির আসছে এমন। খেলোয়াড়, সময় আর বয়স দিয়ে ফিল্টার করো।",
  },
  shelves: {
    party: {
      heading: "পার্টি গেম",
      title: "বন্ধুদের সঙ্গে অনলাইনে খেলার পার্টি গেম",
      description: "বড় দলের জন্য হালকা গেম: ছয় বা তার বেশি খেলোয়াড়, এক মিনিটে শেখা নিয়ম, প্রথম দান থেকেই হাসি। ব্রাউজারে বিনামূল্যে খেলো।",
    },
    coop: {
      heading: "সহযোগিতামূলক গেম",
      title: "অনলাইনে খেলার সহযোগিতামূলক বোর্ড গেম",
      description: "একসঙ্গে জেতা বা হারা: এমন বোর্ড আর কার্ড গেম যেখানে সব খেলোয়াড় মিলে গেমের বিরুদ্ধে একটা দল। বন্ধুদের সঙ্গে ব্রাউজারে বিনামূল্যে খেলো।",
    },
    bluff: {
      heading: "ধোঁকা আর গোপন ভূমিকা",
      title: "অনলাইনে ধোঁকা আর গোপন ভূমিকার গেম",
      description: "মিথ্যা বলো, সন্দেহ করো, মুখোশ খুলে দাও: ধোঁকা, বিশ্বাসঘাতকতা আর গোপন ভূমিকার গেম, যেখানে অন্যদের বোঝাই আসল খেলা। ব্রাউজারে বিনামূল্যে খেলো।",
    },
    expert: {
      heading: "অভিজ্ঞদের গেম",
      title: "অনলাইনে অভিজ্ঞদের বোর্ড গেম",
      description: "পরিকল্পনা করতে যারা ভালোবাসে তাদের জন্য গভীর গেম: বেশি সিদ্ধান্ত, বেশি কৌশল, লম্বা সন্ধ্যা। বন্ধুদের সঙ্গে ব্রাউজারে বিনামূল্যে খেলো।",
    },
    duo: {
      heading: "দুজনের গেম",
      title: "অনলাইনে দুজনের বোর্ড গেম",
      description: "দুজনের জন্য বোর্ড আর কার্ড গেম: আগে দ্বৈরথের জন্য বানানোগুলো, তারপর যেগুলো দুজনেও সমান মজার। ব্রাউজারে বিনামূল্যে খেলো।",
    },
    quick: {
      heading: "ঝটপট গেম",
      title: "অনলাইনে ঝটপট খেলার বোর্ড গেম",
      description: "20 মিনিট বা তার কমে শেষ হওয়া গেম: কাজের ফাঁকে একটা, কিংবা পরপর তিনটা। বন্ধুদের সঙ্গে ব্রাউজারে বিনামূল্যে খেলো।",
    },
    deduction: {
      heading: "অনুমানের গেম",
      title: "অনলাইনে অনুমানের গেম",
      description: "সূত্র, বাদ দেওয়া সম্ভাবনা আর ঠিক সময়ে মাথায় আসা বুদ্ধি: যে আগে বোঝে সে-ই জেতে। ব্রাউজারে বিনামূল্যে খেলো।",
    },
    kids: {
      heading: "বাচ্চাদের সঙ্গে খেলার গেম",
      title: "বাচ্চাদের সঙ্গে অনলাইনে খেলার বোর্ড গেম",
      description: "সহজ নিয়ম আর ছোট দান, 7 বছর বা তার কম বয়স থেকে, একই টেবিলে ছোট-বড় সবাই। ব্রাউজারে বিনামূল্যে খেলো।",
    },
    takethat: {
      heading: "শয়তানি চাল",
      title: "অনলাইনে সরাসরি আক্রমণের গেম",
      description: "চুরি করো, বাধা দাও, বিশ্বাসঘাতকতা করো: এমন গেম যেখানে সেরা চাল অন্যের চাল নষ্ট করে। বন্ধুদের সঙ্গে ব্রাউজারে বিনামূল্যে খেলো।",
    },
    tricks: {
      heading: "ট্রিক নেওয়ার গেম",
      title: "অনলাইনে ট্রিক নেওয়ার তাসের গেম",
      description: "রঙ মেলাও, তুরুপ মারো, ট্রিক নাও বা এড়াও: ট্রিক নেওয়ার তাসের গেমের বড় পরিবার। বন্ধুদের সঙ্গে ব্রাউজারে বিনামূল্যে খেলো।",
    },
    solo: {
      heading: "একা খেলার গেম",
      title: "অনলাইনে একা খেলার বোর্ড গেম",
      description: "একজনেও খেলা যায় এমন বোর্ড আর কার্ড গেম, যে সন্ধ্যায় সঙ্গে কেউ নেই তার জন্য। ব্রাউজারে বিনামূল্যে খেলো।",
    },
  },
  card: {
    soon: "শিগগির আসছে",
    beta: "বেটা",
    new: "নতুন",
    players: (min, max) => `${range(min, max)} জন খেলোয়াড়`,
    minutes: (m) => `${m} মিনিট`,
    ages: (age) => `${age}+ বছর`,
  },
  scroll: { back: (row) => `${row} পেছনে স্ক্রল করো`, forward: (row) => `${row} সামনে স্ক্রল করো` },
  categories: {
    alliances: "জোট",
    ambiance: "পার্টি",
    asymmetrical: "অসম",
    betrayal: "বিশ্বাসঘাতকতা",
    collection: "সংগ্রহ",
    cooperation: "সহযোগিতা",
    deduction: "অনুমান",
    discard: "বাতিল",
    draft: "ড্রাফট",
    folds: "ট্রিক",
    "hidden role": "গোপন ভূমিকা",
    majority: "সংখ্যাগরিষ্ঠতা",
    management: "ব্যবস্থাপনা",
    memory: "স্মৃতি",
    negotiation: "দরকষাকষি",
    "push your luck": "ভাগ্য পরীক্ষা",
    "semi-cooperation": "আংশিক সহযোগিতা",
    plotting: "চাল পরিকল্পনা",
    strategy: "কৌশল",
    "take that": "সরাসরি আক্রমণ",
    bluff: "ধোঁকা",
  },
}

const hi: HubTexts = {
  home: {
    title: ["अपने पसंदीदा बोर्ड गेम", "{cards}ऑनलाइन खेलें"],
    metaTitle: "आपके पसंदीदा बोर्ड गेम ब्राउज़र में, मुफ़्त, बिना डाउनलोड",
    metaDescription:
      "बोर्ड और कार्ड गेम अपने ब्राउज़र में ऑनलाइन खेलें, कंप्यूटर, फ़ोन या टैबलेट पर, मुफ़्त और बिना डाउनलोड के, दोस्तों और दुनिया भर के खिलाड़ियों के साथ। एक गेम चुनें, टेबल खोलें, लिंक शेयर करें।",
    perks: ["मुफ़्त", "डाउनलोड की ज़रूरत नहीं", "साइन-अप की ज़रूरत नहीं", "कंप्यूटर, टैबलेट और फ़ोन"],
    gamesByKind: "तरह के हिसाब से गेम",
    seeAll: "सभी देखें",
    seeAllOf: (shelf) => `सभी ${shelf} देखें`,
    sections: {
      tables: { label: "चल रही टेबलें", action: "सभी टेबलें देखें" },
      tournaments: { label: "चल रहे टूर्नामेंट", action: "सभी टूर्नामेंट देखें" },
      whatsNew: { label: "नया क्या है", action: "नया क्या है देखें" },
    },
  },
  empty: {
    tables: {
      heading: "अभी जुड़ने के लिए कोई टेबल नहीं है",
      description: "होस्ट जो टेबलें सबके लिए खोलते हैं, वे खिलाड़ियों का इंतज़ार करते समय यहाँ दिखती हैं। किसी गेम से एक टेबल खोलें, उसे पब्लिक करें या उसका लिंक शेयर करें।",
    },
    tournaments: { heading: "अभी कोई टूर्नामेंट नहीं", description: "दोस्तों के बीच और सबके लिए टूर्नामेंट जल्द आ रहे हैं। चल रहे टूर्नामेंट यहाँ दिखेंगे।" },
    whatsNew: { heading: "अभी पढ़ने के लिए कुछ नहीं", description: "नए गेम और हर रिलीज़ की जानकारी यहाँ प्रकाशित होगी।" },
  },
  figures: { online: () => "खिलाड़ी ऑनलाइन", members: () => "सदस्य", games: () => "गेम" },
  search: { label: "गेम खोजें", short: "खोजें", placeholder: "गेम, डिज़ाइनर, प्रकाशक खोजें...", suggested: "सुझाए गए गेम", people: "डिज़ाइनर और कलाकार", publishers: "प्रकाशक", move: "चुनें", open: "खोलें", clear: "खोज साफ़ करें", elsewhere: "अभी प्लेटफ़ॉर्म पर नहीं", want: "मुझे दिलचस्पी है", wanted: "नोट हो गया", unwant: "हटाएँ" },
  filters: {
    category: "श्रेणी",
    categories: "श्रेणियाँ",
    clear: "साफ़ करें",
    duration: "अवधि",
    upToMinutes: (m) => `${m} मिनट तक`,
    longest: "सबसे लंबी अवधि",
    complexity: "जटिलता",
    complexityUpTo: (level, of) => `जटिलता ${of} में से ${level} तक`,
    complexityNames: ["हल्की", "थोड़ी हल्की", "मध्यम", "थोड़ी भारी", "भारी"],
    age: "उम्र",
    players: "खिलाड़ी",
    playersSays: (n, orMore) => (orMore ? `${n} या ज़्यादा खिलाड़ी` : `${n} खिलाड़ी`),
    filters: "फ़िल्टर",
    show: (games) => `${games} देखो`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} गेम` : `${total} में से ${shown} गेम`),
    games: (n) => `${n} गेम`,
    filtersCount: (n) => `${n} फ़िल्टर`,
    allGames: "सभी गेम",
    results: "नतीजे",
    resultsFor: (text) => `“${text}” के नतीजे`,
    noMatch: "कोई गेम मेल नहीं खाता",
    noMatchHint: "कोई दूसरा शब्द आज़माएँ, या फ़िल्टर पहले जैसे कर दें।",
    reset: "फ़िल्टर रीसेट करें",
  },
  sort: { label: "क्रम", trending: "लोकप्रिय", name: "A–Z", newest: "नए" },
  games: {
    title: "गेम",
    metaTitle: "मुफ़्त ऑनलाइन बोर्ड गेम",
    metaDescription: "Play Board Games Online के सभी बोर्ड और कार्ड गेम, जो अभी खेले जा सकते हैं और जो जल्द आ रहे हैं। खिलाड़ियों, अवधि और उम्र से फ़िल्टर करें।",
  },
  shelves: {
    party: {
      heading: "पार्टी गेम",
      title: "दोस्तों के साथ ऑनलाइन खेलने के लिए पार्टी गेम",
      description: "बड़ी टोली के लिए हल्के गेम: छह या ज़्यादा खिलाड़ी, एक मिनट में सीखे जाने वाले नियम और पहली बारी से हँसी। ब्राउज़र में मुफ़्त खेलें।",
    },
    coop: {
      heading: "सहयोगी गेम",
      title: "ऑनलाइन खेलने के लिए सहयोगी बोर्ड गेम",
      description: "साथ जीतें या साथ हारें: ऐसे बोर्ड और कार्ड गेम जिनमें सभी खिलाड़ी गेम के खिलाफ़ एक टीम हैं। दोस्तों के साथ ब्राउज़र में मुफ़्त खेलें।",
    },
    bluff: {
      heading: "ब्लफ़ और छिपी भूमिकाएँ",
      title: "ऑनलाइन ब्लफ़ और छिपी भूमिका वाले गेम",
      description: "झूठ बोलें, शक करें, पर्दाफ़ाश करें: ब्लफ़, धोखे और छिपी भूमिकाओं वाले गेम, जिनमें दूसरों को पढ़ना ही असली खेल है। ब्राउज़र में मुफ़्त खेलें।",
    },
    expert: {
      heading: "एक्सपर्ट गेम",
      title: "ऑनलाइन एक्सपर्ट बोर्ड गेम",
      description: "योजना बनाना पसंद करने वालों के लिए गहरे गेम: ज़्यादा फ़ैसले, ज़्यादा रणनीति, लंबी शामें। दोस्तों के साथ ब्राउज़र में मुफ़्त खेलें।",
    },
    duo: {
      heading: "दो खिलाड़ियों वाले गेम",
      title: "ऑनलाइन दो खिलाड़ियों वाले बोर्ड गेम",
      description: "दो लोगों के लिए बोर्ड और कार्ड गेम: पहले मुक़ाबले के लिए बने गेम, फिर वे जो दो लोगों में भी उतने ही अच्छे चलते हैं। ब्राउज़र में मुफ़्त खेलें।",
    },
    quick: {
      heading: "झटपट गेम",
      title: "ऑनलाइन झटपट खेले जाने वाले बोर्ड गेम",
      description: "20 मिनट या उससे कम में ख़त्म होने वाले गेम: काम के बीच एक, या लगातार तीन। दोस्तों के साथ ब्राउज़र में मुफ़्त खेलें।",
    },
    deduction: {
      heading: "अनुमान वाले गेम",
      title: "ऑनलाइन अनुमान वाले गेम",
      description: "सुराग़, हटाई गई संभावनाएँ और सही समय पर आई सूझ: जो पहले समझे वही जीते। ब्राउज़र में मुफ़्त खेलें।",
    },
    kids: {
      heading: "बच्चों के साथ खेलने के गेम",
      title: "बच्चों के साथ ऑनलाइन खेलने के बोर्ड गेम",
      description: "आसान नियम और छोटी बारियाँ, 7 साल या उससे कम उम्र से, बच्चे और बड़े एक ही टेबल पर। ब्राउज़र में मुफ़्त खेलें।",
    },
    takethat: {
      heading: "शरारती चालें",
      title: "ऑनलाइन सीधे हमले वाले गेम",
      description: "चुराएँ, बिगाड़ें, धोखा दें: ऐसे गेम जिनमें सबसे अच्छी चाल वही है जो दूसरे की चाल बिगाड़े। दोस्तों के साथ ब्राउज़र में मुफ़्त खेलें।",
    },
    tricks: {
      heading: "ट्रिक वाले गेम",
      title: "ऑनलाइन ट्रिक वाले ताश के गेम",
      description: "रंग का पत्ता चलें, तुरुप लगाएँ, ट्रिक जीतें या उससे बचें: ट्रिक वाले ताश के गेम का बड़ा परिवार। दोस्तों के साथ ब्राउज़र में मुफ़्त खेलें।",
    },
    solo: {
      heading: "अकेले खेलने के गेम",
      title: "ऑनलाइन अकेले खेलने के बोर्ड गेम",
      description: "बोर्ड और कार्ड गेम जो एक खिलाड़ी के साथ भी चलते हैं, उन शामों के लिए जब कोई साथ न हो। ब्राउज़र में मुफ़्त खेलें।",
    },
  },
  card: {
    soon: "जल्द आ रहा है",
    beta: "बीटा",
    new: "नया",
    players: (min, max) => `${range(min, max)} खिलाड़ी`,
    minutes: (m) => `${m} मिनट`,
    ages: (age) => `${age}+ वर्ष`,
  },
  scroll: { back: (row) => `${row} पीछे स्क्रॉल करें`, forward: (row) => `${row} आगे स्क्रॉल करें` },
  categories: {
    alliances: "गठबंधन",
    ambiance: "पार्टी",
    asymmetrical: "असममित",
    betrayal: "विश्वासघात",
    collection: "संग्रह",
    cooperation: "सहयोग",
    deduction: "अनुमान",
    discard: "पत्ते छोड़ना",
    draft: "ड्राफ़्ट",
    folds: "ट्रिक",
    "hidden role": "छिपी भूमिका",
    majority: "बहुमत",
    management: "प्रबंधन",
    memory: "याददाश्त",
    negotiation: "मोलभाव",
    "push your luck": "किस्मत आज़माएँ",
    "semi-cooperation": "अर्ध-सहयोग",
    plotting: "चाल की योजना",
    strategy: "रणनीति",
    "take that": "सीधा हमला",
    bluff: "ब्लफ़",
  },
}

const pt: HubTexts = {
  home: {
    title: ["J{coin}gue seus j{suits}g{die}s", "de tabuleiro {cards}online"],
    metaTitle: "Seus jogos de tabuleiro favoritos no navegador, grátis e sem download",
    metaDescription:
      "Jogue jogos de tabuleiro e de cartas online no navegador, no computador, celular ou tablet, de graça e sem download, com seus amigos e jogadores do mundo todo. Escolha um jogo, abra uma mesa e compartilhe o link.",
    perks: ["Grátis", "Sem download", "Sem cadastro", "Computador, tablet e celular"],
    gamesByKind: "Jogos por tipo",
    seeAll: "Ver tudo",
    seeAllOf: (shelf) => `Ver todos: ${shelf.toLowerCase()}`,
    sections: {
      tables: { label: "Mesas em andamento", action: "Ver todas as mesas" },
      tournaments: { label: "Torneios em andamento", action: "Ver todos os torneios" },
      whatsNew: { label: "Novidades", action: "Ver as novidades" },
    },
  },
  empty: {
    tables: {
      heading: "Ainda não há mesas para entrar",
      description: "As mesas que os anfitriões abrem para todos aparecem aqui enquanto esperam jogadores. Abra uma a partir de um jogo, torne-a pública ou compartilhe o link.",
    },
    tournaments: { heading: "Ainda não há torneios", description: "Torneios entre amigos, e públicos, estão a caminho. Os torneios em andamento vão aparecer aqui." },
    whatsNew: { heading: "Ainda não há nada para ler", description: "Os novos jogos e as novidades de cada versão serão publicados aqui." },
  },
  figures: {
    online: (n) => (n === 1 ? "jogador online" : "jogadores online"),
    members: (n) => (n === 1 ? "membro" : "membros"),
    games: (n) => (n === 1 ? "jogo" : "jogos"),
  },
  search: { label: "Buscar jogos", short: "Buscar", placeholder: "Jogos, autores, editoras...", suggested: "Jogos sugeridos", people: "Autores e artistas", publishers: "Editoras", move: "Navegar", open: "Abrir", clear: "Limpar a busca", elsewhere: "Ainda não estão na plataforma", want: "Tenho interesse", wanted: "Anotado", unwant: "Remover" },
  filters: {
    category: "Categoria",
    categories: "Categorias",
    clear: "Limpar",
    duration: "Duração",
    upToMinutes: (m) => `Até ${m} minutos`,
    longest: "Duração máxima",
    complexity: "Complexidade",
    complexityUpTo: (level, of) => `Complexidade até ${level} de ${of}`,
    complexityNames: ["leve", "médio-leve", "média", "médio-pesada", "pesada"],
    age: "Idade",
    players: "Jogadores",
    playersSays: (n, orMore) => (orMore ? `${n} jogadores ou mais` : n === 1 ? "1 jogador" : `${n} jogadores`),
    filters: "Filtros",
    show: (games) => `Ver ${games}`,
  },
  list: {
    count: (shown, total) => (shown === total ? `${total} ${total === 1 ? "jogo" : "jogos"}` : `${shown} de ${total} jogos`),
    games: (n) => `${n} ${n === 1 ? "jogo" : "jogos"}`,
    filtersCount: (n) => `${n} ${n === 1 ? "filtro" : "filtros"}`,
    allGames: "Todos os jogos",
    results: "Resultados",
    resultsFor: (text) => `Resultados para “${text}”`,
    noMatch: "Nenhum jogo corresponde",
    noMatchHint: "Tente outra palavra ou volte os filtros ao início.",
    reset: "Redefinir filtros",
  },
  sort: { label: "Ordenar por", trending: "Em alta", name: "A–Z", newest: "Mais recentes" },
  games: {
    title: "Jogos",
    metaTitle: "Jogos de tabuleiro online grátis",
    metaDescription: "Todos os jogos de tabuleiro e de cartas do Play Board Games Online, os que já dá para jogar e os que estão chegando. Filtre por jogadores, duração e idade.",
  },
  shelves: {
    party: {
      heading: "Jogos de festa",
      title: "Jogos de festa para jogar online com amigos",
      description: "Jogos leves para uma mesa cheia: seis jogadores ou mais, regras aprendidas em um minuto e risadas desde a primeira rodada. Grátis no navegador.",
    },
    coop: {
      heading: "Jogos cooperativos",
      title: "Jogos de tabuleiro cooperativos para jogar online",
      description: "Ganhar ou perder juntos: jogos de tabuleiro e de cartas em que todos formam um time contra o jogo. Grátis no navegador, com seus amigos.",
    },
    bluff: {
      heading: "Blefe e papéis ocultos",
      title: "Jogos de blefe e papéis ocultos para jogar online",
      description: "Mentir, desconfiar, desmascarar: jogos de blefe, traição e papéis ocultos, em que ler os outros é o jogo todo. Grátis no navegador.",
    },
    expert: {
      heading: "Jogos para experientes",
      title: "Jogos de tabuleiro para experientes para jogar online",
      description: "Jogos mais profundos para quem gosta de planejar: mais escolhas, mais estratégia, noites mais longas. Grátis no navegador, com seus amigos.",
    },
    duo: {
      heading: "Jogos para dois",
      title: "Jogos de tabuleiro para dois para jogar online",
      description: "Jogos de tabuleiro e de cartas para dois: primeiro os feitos para o duelo, depois os que funcionam igualmente bem a dois. Grátis no navegador.",
    },
    quick: {
      heading: "Partidas rápidas",
      title: "Jogos de tabuleiro rápidos para jogar online",
      description: "Jogos que acabam em 20 minutos ou menos: uma partida entre dois compromissos, ou três seguidas. Grátis no navegador, com seus amigos.",
    },
    deduction: {
      heading: "Jogos de dedução",
      title: "Jogos de dedução para jogar online",
      description: "Pistas, opções descartadas e o estalo na hora certa: jogos em que ganha quem entende primeiro. Grátis no navegador.",
    },
    kids: {
      heading: "Para jogar com crianças",
      title: "Jogos de tabuleiro para jogar online com crianças",
      description: "Regras simples e rodadas curtas, a partir de 7 anos ou menos, para crianças e adultos na mesma mesa. Grátis no navegador.",
    },
    takethat: {
      heading: "Jogo sujo",
      title: "Jogos de ataque direto para jogar online",
      description: "Roubar, sabotar, trair: jogos em que a melhor jogada é a que estraga a do outro. Grátis no navegador, com seus amigos.",
    },
    tricks: {
      heading: "Jogos de vazas",
      title: "Jogos de vazas para jogar online",
      description: "Seguir o naipe, cortar, levar a vaza ou fugir dela: a grande família dos jogos de cartas de vazas. Grátis no navegador, com seus amigos.",
    },
    solo: {
      heading: "Para jogar sozinho",
      title: "Jogos de tabuleiro para jogar sozinho online",
      description: "Jogos de tabuleiro e de cartas que também funcionam com um só jogador, para as noites sem companhia. Grátis no navegador.",
    },
  },
  card: {
    soon: "Em breve",
    beta: "Beta",
    new: "Novo",
    players: (min, max) => `${range(min, max)} ${min === max && max === 1 ? "jogador" : "jogadores"}`,
    minutes: (m) => `${m} min`,
    ages: (age) => `A partir de ${age} anos`,
  },
  scroll: { back: (row) => `Rolar ${row} para trás`, forward: (row) => `Rolar ${row} para frente` },
  categories: {
    alliances: "Alianças",
    ambiance: "Festa",
    asymmetrical: "Assimétrico",
    betrayal: "Traição",
    collection: "Coleção",
    cooperation: "Cooperação",
    deduction: "Dedução",
    discard: "Descarte",
    draft: "Draft",
    folds: "Vazas",
    "hidden role": "Papel oculto",
    majority: "Maioria",
    management: "Gestão",
    memory: "Memória",
    negotiation: "Negociação",
    "push your luck": "Forçar a sorte",
    "semi-cooperation": "Semicooperação",
    plotting: "Programação",
    strategy: "Estratégia",
    "take that": "Ataque direto",
    bluff: "Blefe",
  },
}

const ko: HubTexts = {
  home: {
    title: ["좋아하는 보드게임을", "{cards}온라인으로"],
    metaTitle: "좋아하는 보드게임을 브라우저에서, 무료로, 다운로드 없이",
    metaDescription: "보드게임과 카드게임을 브라우저에서 온라인으로 즐기세요. 컴퓨터, 휴대폰, 태블릿 어디서나 무료이고 다운로드도 필요 없으며, 친구들과 전 세계 플레이어와 함께할 수 있어요. 게임을 고르고, 테이블을 열고, 링크를 공유하세요.",
    perks: ["무료", "다운로드 없음", "가입 필요 없음", "컴퓨터·태블릿·휴대폰"],
    gamesByKind: "종류별 게임",
    seeAll: "모두 보기",
    seeAllOf: (shelf) => `${shelf} 모두 보기`,
    sections: {
      tables: { label: "진행 중인 테이블", action: "모든 테이블 보기" },
      tournaments: { label: "진행 중인 토너먼트", action: "모든 토너먼트 보기" },
      whatsNew: { label: "새 소식", action: "새 소식 보기" },
    },
  },
  empty: {
    tables: {
      heading: "아직 참가할 테이블이 없어요",
      description: "호스트가 모두에게 공개한 테이블이 플레이어를 기다리는 동안 여기에 표시돼요. 게임에서 테이블을 열고 공개로 바꾸거나 링크를 공유하세요.",
    },
    tournaments: { heading: "아직 토너먼트가 없어요", description: "친구끼리 하는 토너먼트와 공개 토너먼트가 준비 중이에요. 진행 중인 토너먼트는 여기에 표시돼요." },
    whatsNew: { heading: "아직 읽을 소식이 없어요", description: "새 게임과 업데이트 소식이 여기에 올라와요." },
  },
  figures: { online: () => "명 접속 중", members: () => "명의 회원", games: () => "개의 게임" },
  search: { label: "게임 검색", short: "검색", placeholder: "게임, 디자이너, 출판사 검색...", suggested: "추천 게임", people: "디자이너와 아티스트", publishers: "출판사", move: "이동", open: "열기", clear: "검색어 지우기", elsewhere: "아직 플랫폼에 없는 게임", want: "관심 있어요", wanted: "기록했어요", unwant: "취소" },
  filters: {
    category: "카테고리",
    categories: "카테고리",
    clear: "지우기",
    duration: "플레이 시간",
    upToMinutes: (m) => `최대 ${m}분`,
    longest: "최대 플레이 시간",
    complexity: "난이도",
    complexityUpTo: (level, of) => `난이도 ${of}단계 중 ${level}까지`,
    complexityNames: ["가벼움", "약간 가벼움", "보통", "약간 무거움", "무거움"],
    age: "연령",
    players: "인원",
    playersSays: (n, orMore) => (orMore ? `${n}명 이상` : `${n}명`),
    filters: "필터",
    show: (games) => `${games} 보기`,
  },
  list: {
    count: (shown, total) => (shown === total ? `게임 ${total}개` : `게임 ${total}개 중 ${shown}개`),
    games: (n) => `게임 ${n}개`,
    filtersCount: (n) => `필터 ${n}개`,
    allGames: "모든 게임",
    results: "검색 결과",
    resultsFor: (text) => `“${text}” 검색 결과`,
    noMatch: "일치하는 게임이 없어요",
    noMatchHint: "다른 단어로 찾아보거나 필터를 초기화해 보세요.",
    reset: "필터 초기화",
  },
  sort: { label: "정렬", trending: "인기순", name: "A–Z", newest: "최신순" },
  games: { title: "게임", metaTitle: "무료 온라인 보드게임", metaDescription: "Play Board Games Online의 모든 보드게임과 카드게임. 지금 바로 할 수 있는 게임과 곧 나올 게임을 인원, 플레이 시간, 연령으로 찾아보세요." },
  shelves: {
    party: {
      heading: "파티 게임",
      title: "친구들과 온라인으로 즐기는 파티 게임",
      description: "여럿이 즐기는 가벼운 게임: 6명 이상, 1분이면 배우는 규칙, 첫 턴부터 터지는 웃음. 브라우저에서 무료로 즐기세요.",
    },
    coop: {
      heading: "협력 게임",
      title: "온라인으로 즐기는 협력 보드게임",
      description: "함께 이기고 함께 지는 게임: 모든 플레이어가 한 팀이 되어 게임에 맞서는 보드게임과 카드게임. 친구들과 브라우저에서 무료로 즐기세요.",
    },
    bluff: {
      heading: "블러핑과 정체 숨기기",
      title: "온라인으로 즐기는 블러핑·정체 숨기기 게임",
      description: "속이고, 의심하고, 정체를 밝혀내는 게임: 블러핑, 배신, 숨겨진 역할이 있어 상대를 읽는 것이 전부예요. 브라우저에서 무료로 즐기세요.",
    },
    expert: {
      heading: "전략 게임",
      title: "온라인으로 즐기는 전략 보드게임",
      description: "계획 세우기를 좋아하는 사람을 위한 깊이 있는 게임: 더 많은 선택, 더 많은 전략, 더 긴 저녁. 친구들과 브라우저에서 무료로 즐기세요.",
    },
    duo: {
      heading: "2인 게임",
      title: "온라인으로 즐기는 2인 보드게임",
      description: "둘이서 즐기는 보드게임과 카드게임: 먼저 대결용으로 만든 게임, 그다음 둘이서도 똑같이 재미있는 게임. 브라우저에서 무료로 즐기세요.",
    },
    quick: {
      heading: "빠르게 즐기는 게임",
      title: "온라인으로 빠르게 즐기는 보드게임",
      description: "20분 안에 끝나는 게임: 틈틈이 한 판, 아니면 연달아 세 판. 친구들과 브라우저에서 무료로 즐기세요.",
    },
    deduction: {
      heading: "추리 게임",
      title: "온라인으로 즐기는 추리 게임",
      description: "단서를 모으고, 가능성을 지우고, 번뜩 떠올리는 게임: 먼저 알아내는 사람이 이겨요. 브라우저에서 무료로 즐기세요.",
    },
    kids: {
      heading: "아이와 함께하는 게임",
      title: "아이와 온라인으로 즐기는 보드게임",
      description: "쉬운 규칙과 짧은 턴, 7세 이하부터 아이와 어른이 한 테이블에서 즐겨요. 브라우저에서 무료로 즐기세요.",
    },
    takethat: {
      heading: "견제 게임",
      title: "온라인으로 즐기는 견제 게임",
      description: "훔치고, 방해하고, 배신하는 게임: 최고의 한 수는 남의 한 수를 망치는 수예요. 친구들과 브라우저에서 무료로 즐기세요.",
    },
    tricks: {
      heading: "트릭테이킹 게임",
      title: "온라인으로 즐기는 트릭테이킹 카드게임",
      description: "무늬를 따르고, 으뜸패를 내고, 트릭을 따거나 피하는 카드게임의 대가족. 친구들과 브라우저에서 무료로 즐기세요.",
    },
    solo: {
      heading: "혼자 즐기는 게임",
      title: "온라인으로 혼자 즐기는 보드게임",
      description: "혼자서도 할 수 있는 보드게임과 카드게임, 함께할 사람이 없는 저녁에. 브라우저에서 무료로 즐기세요.",
    },
  },
  card: {
    soon: "출시 예정",
    beta: "베타",
    new: "신규",
    players: (min, max) => `${range(min, max)}명`,
    minutes: (m) => `${m}분`,
    ages: (age) => `${age}세 이상`,
  },
  scroll: { back: (row) => `${row} 이전으로 스크롤`, forward: (row) => `${row} 다음으로 스크롤` },
  categories: {
    alliances: "동맹",
    ambiance: "파티",
    asymmetrical: "비대칭",
    betrayal: "배신",
    collection: "수집",
    cooperation: "협력",
    deduction: "추리",
    discard: "버리기",
    draft: "드래프트",
    folds: "트릭테이킹",
    "hidden role": "정체 숨기기",
    majority: "영향력",
    management: "경영",
    memory: "기억",
    negotiation: "협상",
    "push your luck": "운 시험",
    "semi-cooperation": "반협력",
    plotting: "행동 계획",
    strategy: "전략",
    "take that": "견제",
    bluff: "블러핑",
  },
}

export const HUB_TEXTS: Record<SiteLocale, HubTexts> = { en, fr, es, de, zh, ja, ru, ar, bn, hi, pt, ko }

/** The name of a category of the games in a language, from its name in the Studio: the Studio's own where it has no translation yet. */
export function categoryName(name: string, locale: SiteLocale): string {
  return HUB_TEXTS[locale].categories[name.trim().toLowerCase()] ?? name
}
