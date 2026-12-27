export const LANGUAGES = [
  { id: "fr", title: "Français" },
  { id: "en", title: "English" },
  { id: "es", title: "Español" },
  { id: "de", title: "Deutsch" },
] as const

/**
 * Languages of the platform's content (the catalog), English (US) first: it is the default and the fallback of every text. English (UK) comes second and has a text only where the UK writes it
 * otherwise; every other text of it is the one of English (US). A regional form of a language has the id of the language and its region (`en-GB`).
 * `LANGUAGES` stays the four languages of the games until their Studios move to the same system.
 */
export const PLATFORM_LANGUAGES = [
  { id: "en", title: "English (US)" },
  { id: "en-GB", title: "English (UK)" },
  { id: "fr", title: "Français" },
  { id: "es", title: "Español" },
  { id: "de", title: "Deutsch" },
  { id: "zh", title: "中文 (简体)" },
  { id: "ja", title: "日本語" },
  { id: "ru", title: "Русский" },
  { id: "ar", title: "العربية" },
  { id: "bn", title: "বাংলা" },
  { id: "hi", title: "हिन्दी" },
  { id: "pt", title: "Português" },
  { id: "ko", title: "한국어" },
] as const

export const DEFAULT_PLATFORM_LANGUAGE = "en"

// Fonts offered in Admin › Visual and in the studio (single source, re-exported by @pbgo/core/lib/settings)
export const FONT_CHOICES = [
  "Inter",
  "Nunito",
  "Fredoka",
  "Baloo 2",
  "Poppins",
  "Outfit",
  "DM Sans",
  "Montserrat",
  "Space Grotesk",
  "Lilita One",
  "Bangers",
  "Bebas Neue",
  "Cinzel",
  "Playfair Display",
  "Alegreya",
  "Press Start 2P",
] as const

/**
 * Interface labels shared by every game, editable in Sanity (document "Texts", tab "Interface") and in Admin › Copy.
 * `fr` is the French text; the defaults of the other languages, English (the default language) first, are in `translations.ts`. Variables in braces: {code}, {name}, {count}, {max}.
 */
export const UI_TEXTS = [
  // Home
  { key: "codeLabel", group: "home", title: "Code field label", fr: "Code de la partie" },
  { key: "feedbackButton", group: "home", title: "Feedback: button", fr: "Envoyer un feedback" },
  { key: "feedbackTitle", group: "home", title: "Feedback: title", fr: "Votre feedback" },
  { key: "feedbackType", group: "home", title: "Feedback: type label", fr: "Type de retour" },
  { key: "feedbackTypeReview", group: "home", title: "Feedback: type Review", fr: "Envoyer un avis" },
  { key: "feedbackTypeBug", group: "home", title: "Feedback: type Bug", fr: "Signaler un bug" },
  { key: "feedbackTypeSuggestion", group: "home", title: "Feedback: type Suggestion", fr: "Suggestion d'amélioration" },
  { key: "feedbackTypeOther", group: "home", title: "Feedback: type Other", fr: "Autres" },
  { key: "feedbackPlaceholder", group: "home", title: "Feedback: message placeholder", fr: "Ce qui vous plaît, ce qui coince, une idée…" },
  { key: "feedbackEmail", group: "home", title: "Feedback: email placeholder", fr: "Votre e-mail (facultatif, pour vous répondre)" },
  { key: "feedbackNotifyFixed", group: "home", title: "Feedback: tell me when it's fixed", fr: "Prévenez-moi quand c'est corrigé" },
  { key: "feedbackScreenshotAdd", group: "home", title: "Feedback: add screenshot", fr: "Ajouter une capture d'écran" },
  { key: "feedbackScreenshotRemove", group: "home", title: "Feedback: remove screenshot", fr: "Retirer la capture" },
  { key: "feedbackSend", group: "home", title: "Feedback: send button", fr: "Envoyer" },
  { key: "feedbackThanks", group: "home", title: "Feedback: thanks", fr: "Merci, votre message est bien arrivé !" },
  { key: "homeLink", group: "home", title: "Logo link (screen readers)", fr: "Accueil" },
  { key: "pageNotFound", group: "home", title: "Page not found (404)", fr: "Cette page est introuvable." },
  // Invitation and lobby
  { key: "gameNotFound", group: "lobby", title: "Game not found", fr: "Cette partie est introuvable. Vérifiez le code {code} ou créez-en une nouvelle." },
  { key: "alreadyStarted", group: "lobby", title: "Game already started", fr: "Cette partie a déjà commencé." },
  { key: "backHome", group: "lobby", title: "Back home button", fr: "Retour à l'accueil" },
  { key: "you", group: "lobby", title: "Lobby: (you)", fr: "(vous)" },
  { key: "host", group: "lobby", title: "Lobby: host label", fr: "Hôte" },
  // In game
  { key: "yourTurn", group: "game", title: "Your turn", fr: "C'est votre tour" },
  { key: "turnOf", group: "game", title: "Turn of a player", fr: "Au tour de {name}" },
  { key: "yourTurnShort", group: "game", title: "History: your turn", fr: "Votre tour" },
  { key: "turnOfShort", group: "game", title: "History: turn of a player", fr: "Tour de {name}" },
  { key: "waiting", group: "game", title: "Waiting (no active player)", fr: "La partie se prépare…" },
  { key: "waitingFor", group: "game", title: "Waiting for several players", fr: "En attente de {names}" },
  { key: "roundOver", group: "game", title: "A round is over (the break before the next)", fr: "Manche {number} terminée" },
  { key: "unitOver", group: "game", title: "What a game calls a round is over, in the game's own word ({unit}: \"Hand 3\")", fr: "{unit} terminée" },
  { key: "gameOver", group: "game", title: "Game over (ticker)", fr: "Fin de la partie" },
  { key: "leave", group: "game", title: "Leave button", fr: "Quitter" },
  { key: "takeBack", group: "game", title: "Undo a move: button", fr: "Annuler" },
  { key: "tookBack", group: "game", title: "Undo a move: what the others read ({player})", fr: "{player} a repris son coup" },
  { key: "takeoverPrompt", group: "game", title: "Absent player: prompt", fr: "{name} ne répond plus ?" },
  { key: "takeoverButton", group: "game", title: "Absent player: button", fr: "Jouer à sa place" },
  { key: "replay", group: "game", title: "Replay button", fr: "Rejouer" },
  { key: "winnerTitle", group: "game", title: "Scoreboard: above the winner", fr: "Victoire de" },
  { key: "showScores", group: "game", title: "Scoreboard: show", fr: "Afficher le tableau des scores" },
  { key: "hideScores", group: "game", title: "Scoreboard: hide", fr: "Masquer le tableau des scores" },
  { key: "scoreboard", group: "game", title: "Scoreboard: name (screen readers)", fr: "Tableau des scores" },
  { key: "shareResult", group: "game", title: "Scoreboard: share", fr: "Partager le résultat" },
  { key: "desktopOnly", group: "game", title: "Desktop only message", fr: "Ce jeu se joue sur ordinateur : agrandissez la fenêtre ou revenez depuis un écran plus large." },
  { key: "fullscreenOffer", group: "game", title: "Phone: the button that puts the game full screen", fr: "Plein écran" },
  { key: "installAppHint", group: "game", title: "iPhone: how to play with no browser bar (add the site to the home screen)", fr: "Pour jouer en plein écran : touche Partager, puis « Sur l’écran d’accueil »." },
  { key: "fullscreenLater", group: "game", title: "Phone: closes the full screen offer", fr: "Plus tard" },
  { key: "creditsAdaptation", group: "home", title: "Footer: adaptation", fr: "Adaptation en ligne non officielle et gratuite de" },
  { key: "creditsBy", group: "home", title: "Footer: “a game by”", fr: "un jeu de" },
  { key: "creditsPublishedBy", group: "home", title: "Footer: “published by”", fr: "et édité par" },
  { key: "creditsRights", group: "home", title: "Footer: rights", fr: "Tous droits réservés à leurs auteurs." },
  { key: "creditsRightsPublisher", group: "home", title: "Footer: rights (with publisher)", fr: "Tous droits réservés à leurs auteurs et à l’éditeur." },
  { key: "developedBy", group: "home", title: "Footer: developed by", fr: "Développé par" },
  { key: "claims", group: "home", title: "Footer: claims", fr: "Pour toute réclamation :" },
  { key: "soundSettings", group: "home", title: "Sound menu: button", fr: "Réglages du son" },
  { key: "soundTitle", group: "home", title: "Sound menu: title", fr: "Son" },
  { key: "soundMusic", group: "home", title: "Sound menu: music", fr: "Musique" },
  { key: "soundAmbience", group: "home", title: "Sound menu: ambience", fr: "Ambiance" },
  { key: "soundEffects", group: "home", title: "Sound menu: effects", fr: "Effets sonores" },
  { key: "soundAlerts", group: "home", title: "Sound menu: alerts", fr: "Alertes" },
  { key: "soundReactions", group: "home", title: "Sound menu: reactions", fr: "Réactions" },
  { key: "soundTrack", group: "home", title: "Sound menu: music track", fr: "Morceau" },
  { key: "soundOn", group: "home", title: "Sound button: turn on", fr: "Activer le son" },
  { key: "soundOff", group: "home", title: "Sound button: turn off", fr: "Couper le son" },
  { key: "language", group: "home", title: "Language selector label", fr: "Langue" },
  { key: "menu", group: "home", title: "Settings menu: open", fr: "Menu" },
  { key: "closeMenu", group: "home", title: "Settings menu: close", fr: "Fermer le menu" },
  { key: "gameSettingsMenu", group: "home", title: "Menu: game settings entry", fr: "Configuration de la partie" },
  { key: "gameSettingsStandard", group: "home", title: "Game settings: default configuration", fr: "Partie standard" },
  { key: "gameSettingsNone", group: "home", title: "Game settings: nothing configurable", fr: "Cette partie n'a aucune option." },
  { key: "gameSettingsOn", group: "home", title: "Game settings: extension on", fr: "Activée" },
  { key: "gameSettingsOff", group: "home", title: "Game settings: extension off", fr: "Désactivée" },
  { key: "aidsMenu", group: "home", title: "Menu: the aids of the game (helpers), switched on or off for the player alone, in every game", fr: "Aides de jeu" },
  { key: "aidsHelp", group: "home", title: "Aids window: what the switches do", fr: "Pour toi seul, dans tous les jeux qui les ont. Les autres joueurs gardent les leurs." },
  { key: "aidCardPowers", group: "home", title: "Aid: what a card does, above the hand", fr: "Pouvoir des cartes" },
  { key: "aidCardPowersHelp", group: "home", title: "Aid: what a card does, above the hand (its line)", fr: "Ce que fait une carte, au-dessus de ta main, quand tu la regardes ou la choisis." },
  { key: "aidClueNotes", group: "home", title: "Aid: a player's cards keep what the others told them", fr: "Mémoire des indices" },
  { key: "aidClueNotesHelp", group: "home", title: "Aid: a player's cards keep what the others told them (its line)", fr: "Tes cartes gardent ce que les autres joueurs t'ont dit d'elles." },
  { key: "aidGuessHints", group: "home", title: "Aid: the cards that can no longer be right are greyed out when naming one", fr: "Choix impossibles grisés" },
  { key: "aidGuessHintsHelp", group: "home", title: "Aid: the cards that can no longer be right are greyed out when naming one (its line)", fr: "Quand tu nommes une carte, celles qui ne peuvent plus être la bonne sont grisées." },
  { key: "aidDiscard", group: "home", title: "Aid: Discard pile", fr: "Voir la défausse" },
  { key: "aidDiscardHelp", group: "home", title: "Aid: Discard pile (its line)", fr: "Les cartes de la défausse, dans une petite fenêtre au-dessus de la pile quand tu la survoles." },
  { key: "aidUnplayable", group: "home", title: "Aid: Unplayable cards", fr: "Cartes injouables" },
  { key: "aidUnplayableHelp", group: "home", title: "Aid: Unplayable cards (its line)", fr: "Les cartes de ta main qui ne peuvent pas être jouées maintenant sont grisées." },
  { key: "aidDiscardTitle", group: "home", title: "Aid: the title of the small window over the discard pile", fr: "Défausse" },
  { key: "aidTableOff", group: "home", title: "Aid: switched off by the table for everyone", fr: "Désactivée pour cette table" },
  { key: "cookiesMenu", group: "home", title: "Menu: cookies entry", fr: "Cookies" },
  { key: "cookiesBody", group: "home", title: "Cookies: text (blank line = new paragraph)", fr: "Ce jeu n'utilise aucun cookie publicitaire et ne te suit pas d'un site à l'autre.\n\nSeuls des traceurs nécessaires au fonctionnement sont utilisés : un cookie d'identité de joueur pour te reconnaître dans ta partie, un cookie de langue, et le stockage local de ton navigateur (pseudo, préférences de son).\n\nLes éventuelles mesures d'audience sont anonymes et n'utilisent pas de cookie." },
  { key: "legalMenu", group: "home", title: "Menu: legal entry", fr: "Mentions légales" },
  { key: "legalBody", group: "home", title: "Legal: text ({publisher}, {authors}, {contact}; blank line = new paragraph)", fr: "Éditeur : {publisher}\nAuteur : {authors}\nContact : {contact}\n\nHébergement : Vercel Inc. (vercel.com).\n\nLes noms, marques et univers des jeux de société cités appartiennent à leurs ayants droit. Ce site est une adaptation en ligne sans but d'usurpation." },
  { key: "chat", group: "game", title: "Chat: title", fr: "Chat" },
  { key: "chatPlaceholder", group: "game", title: "Chat: input placeholder", fr: "Écrire un message…" },
  { key: "chatSend", group: "game", title: "Chat: send button", fr: "Envoyer" },
  { key: "chatReactions", group: "game", title: "Chat: reactions button", fr: "Réactions" },
  { key: "reactionClap", group: "game", title: "Reaction: clap", fr: "Bravo" },
  { key: "reactionLaugh", group: "game", title: "Reaction: laugh", fr: "Haha" },
  { key: "reactionWow", group: "game", title: "Reaction: wow", fr: "Oh !" },
  { key: "reactionParty", group: "game", title: "Reaction: party", fr: "Fête" },
  { key: "reactionEvil", group: "game", title: "Reaction: evil laugh", fr: "Muahaha" },
  { key: "reactionSad", group: "game", title: "Reaction: sad", fr: "Snif" },
  { key: "reactionFire", group: "game", title: "Reaction: fire", fr: "Feu" },
  { key: "reactionLove", group: "game", title: "Reaction: love", fr: "Love" },
  { key: "chatEmpty", group: "game", title: "Chat: no message yet", fr: "Aucun message pour l’instant" },
  { key: "rules", group: "home", title: "Rules: title", fr: "Règles" },
  { key: "rulesTitle", group: "home", title: "Rules: button label", fr: "Règles du jeu" },
  { key: "rulesVideo", group: "home", title: "Rules: video tab", fr: "Vidéo" },
  { key: "rulesPdf", group: "home", title: "Rules: PDF link", fr: "Règles PDF ({lang})" },
  { key: "rulesVideoTitle", group: "home", title: "Rules: video title", fr: "Règles en vidéo" },
  { key: "gameParameters", group: "lobby", title: "Lobby: parameters section", fr: "Paramètres" },
  { key: "gameExtensions", group: "lobby", title: "Lobby: extensions section", fr: "Extensions" },
  { key: "resultAlt", group: "game", title: "Share: image description", fr: "Résultat de la partie" },
  { key: "copyImage", group: "game", title: "Share: copy image", fr: "Copier l'image" },
  { key: "shareKept", group: "game", title: "Share: how long the picture is kept", fr: "L'image, avec les pseudos, reste en ligne 30 jours" },
  { key: "download", group: "game", title: "Share: download", fr: "Télécharger" },
  { key: "imageCopied", group: "game", title: "Share: toast copied", fr: "Image copiée, il ne reste plus qu'à la coller" },
  { key: "imageError", group: "game", title: "Share: toast error", fr: "Impossible de générer l'image du résultat" },
  { key: "share", group: "game", title: "Share: share button", fr: "Partager" },
  { key: "copyFailed", group: "game", title: "Share: copy failed", fr: "Impossible de copier l'image" },
  { key: "shareFailed", group: "game", title: "Share: share failed", fr: "Impossible de partager l'image" },
  { key: "missionsWaiting", group: "game", title: "Vote for an absent player: waiting for the others", fr: "En attente des autres joueurs ({read}/{total})" },
  { key: "winsWith", group: "game", title: "Share: text", fr: "{names} remporte la partie avec {points} points !" },
  { key: "shareHeadline", group: "game", title: "Share: image headline under the winner's name ({points} = their score)", fr: "{points} points · Victoire" },
  { key: "defeatTitle", group: "game", title: "Scoreboard and announcement: a table that lost together", fr: "Défaite" },
  { key: "shareHeadlineDefeat", group: "game", title: "Share: image headline of a table that lost together ({points} = the table's score)", fr: "{points} points · Défaite" },
  { key: "lostWith", group: "game", title: "Share: text of a table that lost together ({names} = the players, {points} = the table's score)", fr: "{names} ont perdu la partie avec {points} points." },
  { key: "pointsShort", group: "game", title: "Scoreboard and share image: points of a player, abbreviated ({points} = their score)", fr: "{points} pts" },
  { key: "players", group: "game", title: "Players: title of the list at the top right, and name of the players strip (screen readers)", fr: "Joueurs" },
  { key: "me", group: "game", title: "Players: your own row, in place of your nickname", fr: "Moi" },
  { key: "playersReady", group: "game", title: "Players strip: seats that are done, when there are too many to list ({ready} of {total})", fr: "{ready}/{total} prêts" },
  { key: "seatDone", group: "game", title: "Players strip: this player is done", fr: "Prêt" },
  { key: "seatWaiting", group: "game", title: "Players strip: the game waits for this player", fr: "En attente" },
  { key: "seatAway", group: "game", title: "Players strip: this player has left the table for now", fr: "Absent" },
  { key: "history", group: "game", title: "Ticker: history toggle (small screens)", fr: "Historique" },
  { key: "addFriend", group: "game", title: "Players list: the card of a player, the button that asks them to be a friend", fr: "Ajouter en ami" },
  { key: "reportPlayer", group: "game", title: "Players list: the card of a player, the button that reports them", fr: "Signaler" },
  { key: "viewProfile", group: "game", title: "Players list: the card of a player, the button that leads to their profile (opens in another tab, so that the game is not left)", fr: "Voir le profil" },
  { key: "guest", group: "game", title: "Menu of the picture: what a visitor who is not signed in is called", fr: "Invité" },
  { key: "readyAskTitle", group: "game", title: "Start screen: the question to each player", fr: "Vous êtes là ?" },
  { key: "readyAskButton", group: "game", title: "Start screen: the button that says the player is there", fr: "Je suis là" },
  { key: "readySettingUp", group: "game", title: "Start screen: title once the player pressed, while their board loads", fr: "Préparation de la table" },
  { key: "readyWaitingTitle", group: "game", title: "Start screen: title while the others confirm", fr: "On attend les autres joueurs" },
  { key: "readyWaitingButton", group: "game", title: "Start screen: the button once pressed", fr: "On attend les autres" },
  { key: "readySubtitle", group: "game", title: "Start screen: the line under the title", fr: "La partie commence quand chaque joueur a confirmé." },
  { key: "readyCount", group: "game", title: "Start screen: under the bar ({ready} of {count})", fr: "{ready} joueurs prêts sur {count}" },
  { key: "loadingTable", group: "game", title: "Start screen: the table is loading", fr: "Chargement de la table" },
  { key: "loading", group: "game", title: "Start screen: name of the loading bar (screen readers)", fr: "Chargement" },
  { key: "leavingTable", group: "game", title: "Start screen: the player is leaving", fr: "Vous quittez la table" },
  { key: "boardStoppedTitle", group: "game", title: "Start screen: the board stopped on an error", fr: "Le plateau s'est arrêté" },
  { key: "boardStoppedText", group: "game", title: "Start screen: the board stopped, its line", fr: "Votre partie est intacte. Rechargez le plateau pour la reprendre." },
  { key: "reloadBoard", group: "game", title: "Start screen: draws the board again", fr: "Recharger le plateau" },
  { key: "notStartedTitle", group: "game", title: "Start screen: the ready check ended without a game", fr: "La partie n'a pas commencé" },
  { key: "notStartedNobody", group: "game", title: "Start screen: nobody was ready", fr: "Personne n'était prêt à temps. Retour au jeu dans un instant." },
  { key: "notStartedSome", group: "game", title: "Start screen: not everyone was ready", fr: "Tout le monde n'était pas prêt à temps. Retour à la table dans un instant." },
  { key: "backToGame", group: "game", title: "Start screen: back to the game's page", fr: "Retour au jeu" },
  { key: "backToTable", group: "game", title: "Start screen: back to the table's lobby", fr: "Retour à la table" },
  { key: "tableClosedTitle", group: "game", title: "Start screen: a table that is over", fr: "Cette partie est terminée" },
  { key: "tableClosedText", group: "game", title: "Start screen: a table that is over, its line", fr: "La table est fermée." },
  { key: "youName", group: "game", title: "Your own name in a sentence or after your name ('You won', 'You and Ben win')", fr: "Vous" },
  { key: "leaveGameTitle", group: "game", title: "Leave: title of the window during a game", fr: "Quitter cette partie ?" },
  { key: "leaveGameText", group: "game", title: "Leave: text of the window during a game", fr: "Les autres continuent sans vous et vous ne pourrez pas revenir dans cette partie. Vous pouvez en ouvrir ou en rejoindre une autre tout de suite." },
  { key: "leaveGameConfirm", group: "game", title: "Leave: button during a game", fr: "Quitter la partie" },
  { key: "leaveTableTitle", group: "game", title: "Leave: title of the window on the start screen", fr: "Quitter cette table ?" },
  { key: "leaveTableText", group: "game", title: "Leave: text of the window on the start screen", fr: "Le départ est annulé pour tout le monde et vous quittez la table." },
  { key: "leaveTableConfirm", group: "game", title: "Leave: button on the start screen", fr: "Quitter la table" },
  { key: "kickTitle", group: "game", title: "Start screen: title of the window where the host removes a player ({name})", fr: "Exclure {name} ?" },
  { key: "kickText", group: "game", title: "Start screen: text of that window", fr: "Les autres commencent sans ce joueur. S'il reste trop peu de monde, le départ est annulé." },
  { key: "kickConfirm", group: "game", title: "Start screen: the button that removes the player", fr: "Exclure" },
  { key: "kickedTitle", group: "game", title: "Start screen: the host removed you", fr: "Vous avez été exclu de la table" },
  { key: "kickedText", group: "game", title: "Start screen: the host removed you, its line", fr: "Retour au jeu dans un instant." },
  { key: "startCancelledTable", group: "game", title: "Start screen: a player cancelled, back to the table", fr: "Le départ a été annulé. Retour à la table dans un instant." },
  { key: "startCancelledGame", group: "game", title: "Start screen: a player cancelled and the table is gone", fr: "Le départ a été annulé. Retour au jeu dans un instant." },
  { key: "stay", group: "game", title: "Leave: the button that stays", fr: "Rester" },
  { key: "pauseGame", group: "game", title: "Pause: the row of the game's menu", fr: "Mettre en pause" },
  { key: "pausedTitle", group: "game", title: "Pause: title of the screen", fr: "Partie en pause" },
  { key: "pausedBy", group: "game", title: "Pause: who paused the game ({name})", fr: "{name} a mis la partie en pause." },
  { key: "pausedDeserted", group: "game", title: "Pause: the game stopped because everybody had gone", fr: "Tout le monde avait quitté la table." },
  { key: "pausedWaiting", group: "game", title: "Pause: some players are not back yet", fr: "Elle reprend quand les autres sont de retour." },
  { key: "resumeGame", group: "game", title: "Pause: the button that takes the game up again", fr: "Reprendre la partie" },
  { key: "resumeWithout", group: "game", title: "Pause: the same button while somebody is missing", fr: "Reprendre sans attendre" },
  { key: "atTable", group: "game", title: "Pause: a player who is back at the table", fr: "À la table" },
  { key: "away", group: "game", title: "Pause: a player who is not", fr: "Absent" },
  { key: "resumeLater", group: "game", title: "Pause: the button that goes back to the platform", fr: "Reprendre plus tard" },
  { key: "giveUpTitle", group: "game", title: "Pause: title of the window that gives the game up", fr: "Abandonner cette partie ?" },
  { key: "giveUpText", group: "game", title: "Pause: text of that window", fr: "Vous ne pourrez pas y revenir. Les autres peuvent la reprendre sans vous." },
  { key: "giveUpConfirm", group: "game", title: "Pause: the button that gives the game up", fr: "Abandonner" },
  { key: "somethingWrong", group: "game", title: "A request that failed with no message", fr: "Un problème est survenu." },
  { key: "cancel", group: "game", title: "Windows: the button that cancels", fr: "Annuler" },
  { key: "close", group: "game", title: "Windows: the button that closes", fr: "Fermer" },
  { key: "ratingQuestion", group: "game", title: "End of the game: the rating question", fr: "Cette partie vous a plu ?" },
  { key: "ratingComment", group: "game", title: "End of the game: the field for a word after the rating", fr: "Quelque chose à nous dire ?" },
  { key: "ratingLow", group: "game", title: "End of the game: the low end of the marks", fr: "Pas du tout" },
  { key: "ratingHigh", group: "game", title: "End of the game: the high end of the marks", fr: "J'ai adoré" },
  { key: "ratingThanks", group: "game", title: "End of the game: thanks for the rating", fr: "Merci !" },
  { key: "rematch", group: "game", title: "End of the game: the rematch button", fr: "Revanche" },
  { key: "rematchAsks", group: "game", title: "End of the game: a player asks for a rematch ({name})", fr: "{name} veut une revanche" },
  { key: "rematchNotEnough", group: "game", title: "End of the game: too few players left", fr: "Il ne reste plus assez de joueurs pour une autre partie." },
  { key: "rematchWaitingFor", group: "game", title: "End of the game: who the rematch waits for ({names})", fr: "On attend {names}." },
  { key: "rematchWantsOne", group: "game", title: "End of the game: one player wants a rematch ({names})", fr: "{names} veut une revanche." },
  { key: "rematchWantsMany", group: "game", title: "End of the game: several players want a rematch ({names})", fr: "{names} veulent une revanche." },
  { key: "leftTableOne", group: "game", title: "End of the game: one player left ({names})", fr: "{names} a quitté la table." },
  { key: "leftTableMany", group: "game", title: "End of the game: several players left ({names})", fr: "{names} ont quitté la table." },
  { key: "nameListLast", group: "game", title: "A list of names: the last one ({names} = the ones before, {last})", fr: "{names} et {last}" },
  { key: "victoryTitle", group: "game", title: "End of the game: title of a table that won together", fr: "Victoire" },
  { key: "youWon", group: "game", title: "End of the game: title of a winner", fr: "Vous avez gagné" },
  { key: "youLost", group: "game", title: "End of the game: title of a player who lost, at a table of two", fr: "Vous avez perdu" },
  { key: "drawTitle", group: "game", title: "End of the game: a draw", fr: "Égalité" },
  { key: "placeTitle", group: "game", title: "End of the game: the place of a player who lost ({place} = 2e, 3e…, written in the language)", fr: "{place} place" },
  { key: "firstOf", group: "game", title: "End of the game: the winner alone, at a table of more than two ({count} = the players)", fr: "Premier sur {count}" },
  { key: "winsOne", group: "game", title: "End of the game: one winner ({names})", fr: "{names} gagne" },
  { key: "winsMany", group: "game", title: "End of the game: several winners ({names})", fr: "{names} gagnent" },
  { key: "winsWithYou", group: "game", title: "End of the game: winners, you among them ({names})", fr: "{names} gagnez" },
  { key: "youWin", group: "game", title: "End of the game: you alone win", fr: "Vous gagnez" },
  { key: "wonOne", group: "game", title: "End of the game, history: one winner ({names})", fr: "{names} a gagné" },
  { key: "wonMany", group: "game", title: "End of the game, history: several winners ({names})", fr: "{names} ont gagné" },
  { key: "wonWithYou", group: "game", title: "End of the game, history: winners, you among them ({names})", fr: "{names} avez gagné" },
  { key: "withScore", group: "game", title: "End of the game: who won and their score ({line}, {score})", fr: "{line} avec {score}" },
  { key: "byMargin", group: "game", title: "End of the game: who won and by how much ({line}, {score})", fr: "{line} de {score}" },
  { key: "wonTogether", group: "game", title: "End of the game: a table that won together", fr: "Gagné ensemble" },
  { key: "lostTogether", group: "game", title: "End of the game: a table that lost together", fr: "Perdu ensemble" },
  { key: "pointShort", group: "game", title: "End of the game: one point ({points})", fr: "{points} pt" },
  { key: "turnsOne", group: "game", title: "End of the game, history: one turn ({count})", fr: "{count} tour" },
  { key: "turnsMany", group: "game", title: "End of the game, history: the number of turns ({count})", fr: "{count} tours" },
  { key: "rankedTag", group: "game", title: "End of the game: a ranked game whose points are not known yet", fr: "Classée" },
  { key: "rankedGame", group: "game", title: "End of the game: label of a ranked game", fr: "Partie classée" },
  { key: "rankPoints", group: "game", title: "End of the game: label of the rank points", fr: "Points de rang" },
  { key: "rankPointsOf", group: "game", title: "End of the game: the rank points of a player (screen readers, {points})", fr: "{points} points de rang" },
  { key: "rewards", group: "game", title: "End of the game: name of the rewards (screen readers)", fr: "Récompenses" },
  { key: "results", group: "game", title: "End of the game: the button that opens the result again", fr: "Résultats" },
  { key: "signInToSave", group: "game", title: "End of the game: what a guest is offered", fr: "Connectez-vous pour enregistrer votre progression" },
  { key: "signIn", group: "game", title: "End of the game: the login button", fr: "Connexion" },
  { key: "firstPlace", group: "game", title: "End of the game: the first place (screen readers)", fr: "Première place" },
  { key: "yourPlace", group: "game", title: "End of the game: your place (screen readers)", fr: "Votre place" },
  { key: "closeResult", group: "game", title: "End of the game: the button that closes the card", fr: "Fermer le résultat" },
  { key: "howItWent", group: "game", title: "End of the game: the history (screen readers)", fr: "Le déroulé de la partie" },
  { key: "winningScore", group: "game", title: "End of the game: the winning score (screen readers)", fr: "Score gagnant" },
  { key: "viewResult", group: "game", title: "End of the game: the result page", fr: "Résultat" },
  { key: "viewScores", group: "game", title: "End of the game: the scores page", fr: "Scores" },
  { key: "resultViews", group: "game", title: "End of the game: the pages of the card (screen readers)", fr: "Pages du résultat" },
  { key: "finalRanking", group: "game", title: "End of the game: the ranking (screen readers)", fr: "Classement final" },
  { key: "gameHistory", group: "game", title: "End of the game: the history (screen readers)", fr: "Historique de la partie" },
  { key: "winner", group: "game", title: "End of the game: the crown of a winner (screen readers)", fr: "Gagnant" },
  { key: "continue", group: "game", title: "End of the game: the button that goes on", fr: "Continuer" },
  { key: "otherPlaces", group: "game", title: "End of the game: the rows of the other places (screen readers)", fr: "Autres places" },
] as const

export type UiTextKey = (typeof UI_TEXTS)[number]["key"]
export const UI_TEXT_GROUPS = [
  { name: "home", title: "Home" },
  { name: "lobby", title: "Invitation & lobby" },
  { name: "game", title: "In game" },
] as const

/**
 * What a person did on a game of the platform's catalog: the credits of BoardGameGeek, in its words (an "editor" there edits the text,
 * the rules or the cards; the publisher of a game is a `publisher`). A person can have several on one game, and is a designer of one
 * game and an artist of another: the roles belong to the line of the game, not to the person. The Studio of the platform lists them
 * (`platform/apps/studio`), and the hub words its credit lines from the same list (`@pbgo/catalog`).
 */
export const CREATOR_ROLES = [
  { title: "Designer", value: "designer" },
  { title: "Solo designer", value: "soloDesigner" },
  { title: "Developer", value: "developer" },
  { title: "Artist", value: "artist" },
  { title: "Graphic designer", value: "graphicDesigner" },
  { title: "Editor", value: "editor" },
  { title: "Sculptor", value: "sculptor" },
  { title: "Writer", value: "writer" },
  { title: "Insert designer", value: "insertDesigner" },
] as const

export type CreatorRole = (typeof CREATOR_ROLES)[number]["value"]

/** The title of a role as the Studio and the hub show it; a value the list does not have (a role removed since) is shown as it is. */
export const roleTitle = (role: string): string => CREATOR_ROLES.find((entry) => entry.value === role)?.title ?? role

/**
 * The most pictures and clips a game's gallery holds after its cover (PLT-56): the page shows the cover first, then what the Studio puts in the
 * `gallery` of the game, pictures and short clips of a game being played. The limit of that field in the Studio and of what the hub reads.
 */
export const GALLERY_MAX = 5

/**
 * The most helpers a game offers in its lobby (PLT-56): the aids that a player may have while they play ("Show the score calculation"), a row and a switch each. The limit of the
 * `helpers` field of a game in the Studio and of what the hub reads.
 */
export const HELPERS_MAX = 8

/**
 * The longest description of a game or of an expansion of the platform's catalog, in characters and in each language: what the page of a
 * game says under its figures, and its start is what a search result says of it. The limit of the `description` field in the Studio
 * (`checkDescriptions` of the platform's rules).
 */
export const DESCRIPTION_MAX = 240

/**
 * The name of the type that a translated field of this kind has (`sanity-plugin-internationalized-array` makes it; `field-translations.ts` sets the
 * plugin up): `translatedType("string")` is `internationalizedArrayString`, the one of a custom kind named `description` is
 * `internationalizedArrayDescription`. The plugin writes the first letter in capitals, so a kind is one word, or camelCase. A row of the
 * array is of the same type followed by `Value` (`translatedRowType`).
 */
export const translatedType = (kind: string): string => `internationalizedArray${kind.charAt(0).toUpperCase()}${kind.slice(1)}`
export const translatedRowType = (kind: string): string => `${translatedType(kind)}Value`
