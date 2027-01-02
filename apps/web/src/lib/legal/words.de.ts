import { privacyDoc, termsDoc, type Units } from "./build"

// The legal pages in German, word for word the English ones (`privacy.en.tsx`, `terms.en.tsx`), addressing the reader as "Sie"

const units: Units = { days: (n) => `${n} ${n === 1 ? "Tag" : "Tage"}`, months: (n) => `${n} ${n === 1 ? "Monat" : "Monate"}` }

export const PRIVACY_DE = privacyDoc(
  "de",
  {
    title: "Datenschutzerklärung",
    description: "Welche personenbezogenen Daten {site} erhebt, warum, wer sie sieht, wie lange sie gespeichert werden und was Sie tun können.",
    intro:
      "Diese Erklärung beschreibt, welche personenbezogenen Daten {site} erhebt, wenn Sie die Website nutzen, warum, wer sie sieht, wie lange wir sie speichern und was Sie tun können. Was die Website auf Ihrem Gerät speichert, steht unter [[cookies|Cookies]].",
    whoWeAre: {
      title: "Wer wir sind",
      text: "{site} wird von {publisher} betrieben, der entscheidet, warum und wie die hier beschriebenen Daten verwendet werden. Für Fragen oder Anliegen zu Ihren Daten schreiben Sie an [[mail]].",
    },
    collect: {
      title: "Welche Daten wir erheben",
      visit: ["Wenn Sie die Website besuchen", "Wie bei jeder Website erhalten unsere Server Ihre IP-Adresse, Ihren Browser und die angeforderte Seite, um sie Ihnen zu senden und Missbrauch zu verhindern."],
      play: [
        "Wenn Sie spielen",
        "Der Name und das Bild, unter denen Sie spielen, die Tische, an denen Sie sitzen, und was dort geschieht (Züge, Punkte, Ergebnisse), sowie ein Cookie, das Sie an Ihrem Tisch wiedererkennt. Der Chat geht an die Spieler an Ihrem Tisch und wird nicht gespeichert. Wenn Sie das Bild einer beendeten Partie in einem sozialen Netzwerk teilen, wird das Bild mit den Namen am Tisch auf einer Seite aufbewahrt, die jeder mit dem Link sehen kann.",
      ],
      search: [
        "Wenn Sie ein Spiel suchen",
        "Die Wörter, die Sie in die Suche eingeben, pro Tag gezählt, ohne Ihren Namen, Ihr Konto oder Ihre IP-Adresse, um die nächsten Spiele auszuwählen (unser berechtigtes Interesse). Wenn Sie angeben, dass Sie ein Spiel interessiert, das wir noch nicht haben, speichern wir dieses Spiel mit Ihrem Konto oder, als Gast, mit einem zufälligen Code Ihres Geräts.",
      ],
      account: {
        sub: "Wenn Sie ein Konto haben",
        items: [
          "**Anmeldung.** Ihre E-Mail-Adresse oder das, was Google, Discord oder Steam mit uns teilen (eine Kennung, Ihr Name und Ihr Bild). Ihr Passwort sehen wir nie.",
          "**Ihr Profil.** Ihr Benutzername, Ihr Bild und Ihr Level sowie das, was Sie hinzufügen möchten. Es ist öffentlich; Sie können es auf Ihre Freunde beschränken und Ihre Aktivität ausblenden.",
          "**Ihre Spiele.** Ihre Ergebnisse, Ränge und Zahlen in jedem Spiel sowie die Spiele, die Sie zu Ihren Favoriten hinzufügen.",
          "**Ihre Einstellungen.** Ihre Vorlieben und, falls Sie sie angeben, Ihr Land und Ihr Geburtsdatum. Ihr Geburtsdatum wird nur für Spiele mit Altersgrenze abgefragt und anderen Spielern nie angezeigt. Wir speichern auch, welche Fassung unserer Bedingungen Sie wann akzeptiert haben.",
          "**Freunde und Nachrichten.** Ihre Freunde, Ihre Gruppen und Ihre Nachrichten. Nur Sie und Ihr Freund sehen eine Nachricht, aber Nachrichten sind nicht Ende-zu-Ende-verschlüsselt.",
          "**Sicherheit.** Ihre Sitzungen und ein Protokoll Ihrer Anmeldungen, mit Ihrer IP-Adresse.",
          "**Online-Status.** Wann Sie zuletzt gesehen wurden, um Ihren Freunden zu zeigen, dass Sie da sind.",
        ],
      },
      emails: ["E-Mails", "Was Ihr Konto braucht, Änderungen unserer Bedingungen und, nur mit Ihrer Zustimmung, der Newsletter oder die Nachricht, dass ein Spiel, auf das Sie warten, erschienen ist."],
      feedback: ["Feedback", "Was Sie über die Feedback-Schaltfläche oder eine Umfrage senden: Ihre Nachricht und, falls Sie sie hinzufügen, Ihre E-Mail-Adresse und ein Screenshot."],
      stats: {
        sub: "Statistiken",
        on: "Wie die Website genutzt wird: Seiten, Klicks, Fehler und was an den Tischen geschieht. Was Sie von einem Besuch zum nächsten wiedererkennt, nur mit Ihrer Zustimmung. Siehe [[cookies|Cookies]].",
        off: "Die Spielbretter zählen Besuche ohne Cookie und ohne eine Kennung zu speichern.",
      },
    },
    why: {
      title: "Wie wir Ihre Daten verwenden",
      intro: "Das Gesetz verlangt für jede Verwendung personenbezogener Daten einen Grund. Unsere sind:",
      service: "**Die Erbringung des Dienstes**: Sie an einen Tisch setzen, Sie anmelden, Ihre Einstellungen, Ihre Spiele und Ihren Rang speichern und Ihr Alter prüfen, wenn ein Spiel es verlangt.",
      interest:
        "**Unser berechtigtes Interesse** an einer sicheren, funktionierenden Website: Anfragen begrenzen, Missbrauch verhindern, technische Protokolle, Feedback, zählen, was an den Tischen geschieht, um die Spiele zu verbessern, und ein gelöschtes Konto {n} lang aufbewahren, falls Sie es sich anders überlegen. Sie können dem widersprechen.",
      consentWithStats:
        "**Ihre Einwilligung** für die Statistik-Kennung und Sitzungsaufzeichnungen, den Newsletter, die E-Mail zu einem Spiel, das Sie angefragt haben, und das Land oder die Region, die Sie angeben. Sie können sie jederzeit widerrufen.",
      consent: "**Ihre Einwilligung** für den Newsletter, die E-Mail zu einem Spiel, das Sie angefragt haben, und das Land oder die Region, die Sie angeben. Sie können sie jederzeit widerrufen.",
      outro: "Die Daten eines Kontos sind nötig, um eines zu haben, und Ihr Geburtsdatum nur, um ein Spiel zu spielen, das danach fragt. Wir treffen keine automatisierte Entscheidung mit rechtlicher oder ähnlicher Wirkung für Sie.",
    },
    who: {
      title: "Wer Ihre Daten sieht",
      items: [
        "**Die Spieler an Ihrem Tisch** sehen Ihren Namen, Ihr Bild und Ihre Chat-Nachrichten.",
        "**Jeder Besucher** kann Ihr öffentliches Profil sehen, einen öffentlichen Tisch, der auf Spieler wartet, mit den Namen und Bildern der Anwesenden, und die besten Spieler jedes Spiels.",
        "**Ihre Freunde** sehen, ob Sie online sind und welches Spiel Sie spielen, nie einen Tisch oder dessen Code. **Die Mitglieder Ihrer Gruppe** sehen dasselbe sowie Ihren Namen und Ihr Bild. Jemand, den Sie blockieren, sieht nichts von Ihnen.",
        "**Die Person, die die Website betreibt,** kann die Datenbank und das Feedback lesen.",
      ],
      processors: "Einige Unternehmen helfen uns beim Betrieb der Website und verarbeiten Daten nach unseren Anweisungen. Die Anmeldeanbieter handeln in eigener Verantwortung, nach ihren eigenen Richtlinien.",
      head: ["Dienst", "Was er tut", "Wo"],
      rows: [
        ["Hostet die Website und betreibt ihre Server", "Paris"],
        ["Datenbank, Anmeldung und Live-Aktualisierung der Tische", "Paris"],
        ["Versendet die E-Mails der Website und den Newsletter", "Vereinigte Staaten"],
        ["Benachrichtigt die Person, die die Website betreibt, über ein neues Konto (Name, E-Mail-Adresse, Seite, von der aus es erstellt wurde) und eine beginnende Partie", "Vereinigte Staaten"],
        ["Statistiken", "Europäische Union"],
        ["Bewahrt einige Videos von Partien ohne jeden Namen auf", "Vereinigte Staaten"],
        ["Speichert die Texte, Bilder und Videos der Spiele", "Weltweites Netz"],
        ["Findet die Städte des Profils anhand der Buchstaben, die unser Server sendet", "Zypern"],
        ["Findet Spiele in der Suche anhand der Wörter, die unser Server sendet", "Vereinigte Staaten"],
        ["Anmeldung und verknüpfte Konten, nur wenn Sie sie nutzen", "Eigene"],
      ],
      providers: "Google, Discord, Steam (Valve), Twitch",
      noSale: "Wir verkaufen Ihre Daten nicht. Wir geben sie nur an Behörden weiter, wenn das Gesetz es verlangt.",
    },
    cookies: {
      title: "Cookies",
      intro:
        "Mit „Cookies“ meinen wir Cookies und ähnliche Speicher Ihres Browsers. Beim Aufruf wird nichts gespeichert, erst wenn Sie etwas tun, das es braucht. Keine Werbung und kein websiteübergreifendes Tracking.",
      needSub: "Was die Website braucht",
      needText: "Sie sorgen dafür, dass die Website funktioniert, und brauchen daher keine Einwilligung.",
      head: ["Wofür", "Dauer"],
      rows: [
        ["Sie an Ihrem Tisch wiedererkennen", "30 Tage"],
        ["Sie angemeldet halten", "Solange Sie angemeldet bleiben"],
        ["Eine Anmeldung mit Steam oder die Prüfung einer E-Mail-Adresse abschließen", "10 Minuten"],
        ["Ihre Antwort auf den Cookie-Hinweis speichern", "13 Monate"],
        ["Ihre Tischsuche behalten", "Bis Sie den Tab schließen"],
        ["Den Tisch, den Sie eröffnen oder dem Sie beitreten, während der Anmeldung behalten, oder Ihre Wahl, als Gast fortzufahren", "Bis Sie den Tab schließen"],
        ["Sich die Spiele merken, die Sie interessieren", "Bis Sie die Daten Ihres Browsers löschen"],
      ],
      choicesSub: "Ihre Auswahl auf diesem Gerät",
      choicesText: "Sie merken sich Ihre Vorlieben (Ihre Sprache, Ihren Namen und Ihr Bild als Gast, Ihre Anzeigeeinstellungen, Ihren Ton, die geschlossenen Hinweise) ein Jahr lang oder bis Sie Ihre Browserdaten löschen.",
      statsSub: "Statistiken",
      statsOn:
        "Was auch immer Sie wählen: Wir zählen Besuche und was an den Tischen geschieht, ohne etwas auf Ihrem Gerät, das Sie wiedererkennt. Nur mit Ihrer Zustimmung speichern wir eine Kennung auf Ihrem Gerät und zeichnen einige Besuche auf, wobei Ihre Eingaben verdeckt werden. Wenn Sie ablehnen, wird nichts gespeichert. Wenn Sie zugestimmt haben und angemeldet sind, wird diese Kennung mit Ihrem Konto verknüpft, damit wir eine Neuerung für Sie vor allen anderen freischalten können.",
      statsOff: "Die Spielbretter zählen Besuche anonym, ohne Cookie.",
      change: "Sie können Ihre Antwort jederzeit über [[consent|diesen Link]] ändern.",
      browser: "Sie können Cookies auch in den Einstellungen Ihres Browsers löschen.",
    },
    security: {
      title: "Sicherheit",
      text: "Die Verbindung zur Website ist verschlüsselt. Ihr Browser kann die Datenbank nicht lesen: Das können nur unsere Server. Passwörter werden verschlüsselt gespeichert, Screenshots in einem privaten Bereich, und der Chat wird überhaupt nicht gespeichert.",
    },
    howLong: {
      title: "Wie lange wir sie aufbewahren",
      head: ["Daten", "Aufbewahrung"],
      account: ["Ihr Konto und alles darin", "Bis Sie es löschen, danach {n}, falls Sie es sich anders überlegen"],
      table: ["Ein Tisch", "Bis sein letzter Spieler geht, höchstens {n}"],
      chat: ["Der Chat", "Nicht gespeichert"],
      unranked: ["Nicht gewertete Spiele", "{n}, danach bleiben nur Ihre Gesamtwerte"],
      messages: "Nachrichten",
      shares: "Geteilte Spielbilder",
      requests: "Unbeantwortete Freundschaftsanfragen",
      invitations: "Einladungen",
      groups: ["Gruppen", "Höchstens {n} ohne Aktivität"],
      presence: "Wann Sie zuletzt online waren",
      searches: "Die gesuchten Wörter und die Spiele, die Sie interessieren",
      feedback: ["Feedback und Screenshots", "{n}"],
      stats: ["Statistiken", "12 Monate; Sitzungsaufzeichnungen 30 Tage. Einige Videos von Partien, ohne jeden Namen, können als Erinnerung an die Geschichte der Website länger aufbewahrt werden."],
      signupNotice: "Die Benachrichtigung, die wir erhalten, wenn Sie ein Konto erstellen",
      sessions: ["Sitzungen", "Bis Sie sich abmelden"],
    },
    deleting: {
      title: "Ihr Konto löschen",
      text: "Sie löschen Ihr Konto selbst in Ihren Einstellungen. Es wird sofort geschlossen, und wir senden Ihnen per E-Mail einen Link, mit dem Sie es {n} lang wieder öffnen können. Danach wird es mit allem, was es enthält, gelöscht, und Ihre früheren Spiele zeigen Ihren Namen und Ihr Bild nicht mehr.",
      rest: "Statistiken, die Aufzeichnung gesendeter E-Mails und technische Protokolle bleiben für ihre eigene Dauer erhalten. Schreiben Sie uns, wenn Sie möchten, dass sie früher gelöscht werden.",
    },
    children: {
      title: "Kinder",
      text: "Die Website richtet sich an Personen ab 13 Jahren. Wenn Sie glauben, dass ein Kind unter 13 Jahren uns Daten gegeben hat, schreiben Sie an [[mail]], und wir löschen sie.",
    },
    rights: {
      title: "Ihre Rechte",
      text: "Sie können verlangen, die Daten zu sehen, die wir über Sie haben, sie zu berichtigen, zu löschen, ihre Verwendung einzuschränken oder sie in einem wiederverwendbaren Format zu erhalten, und Sie können dem widersprechen, was wir auf Grundlage unseres berechtigten Interesses tun.",
      consent: "Ihre Einwilligung zu Statistiken können Sie jederzeit über [[consent|diesen Link]] widerrufen.",
      how: "Schreiben Sie an [[mail]], von der Adresse Ihres Kontos, falls Sie eines haben (für ein Steam-Konto senden Sie den Link zu Ihrem Steam-Profil). Wir antworten innerhalb eines Monats. Als Gast sind Sie nur ein zufälliger Code: Wir können Ihre Daten nur finden, wenn Sie uns den Link des Tisches und den verwendeten Spitznamen geben.",
      complain: "Wenn Sie meinen, dass wir Ihre Rechte nicht achten, können Sie sich bei der [[cnil|CNIL]], der französischen Datenschutzbehörde, oder bei der Behörde Ihres Landes beschweren.",
    },
    transfers: {
      title: "Übermittlungen außerhalb der EU",
      withStats:
        "Unsere Server und unsere Datenbank befinden sich in Frankreich, und die Cloud von PostHog liegt in der EU. Mehrere der oben genannten Unternehmen haben jedoch ihren Sitz oder eine Muttergesellschaft in den Vereinigten Staaten, Loops speichert dort seine Aufzeichnungen, und die Bilder der Spiele und der Spieler kommen von Servern weltweit. Diese Übermittlungen sind durch die Standardvertragsklauseln der Europäischen Kommission oder das EU-US Data Privacy Framework abgesichert.",
      text: "Unsere Server und unsere Datenbank befinden sich in Frankreich. Mehrere der oben genannten Unternehmen haben jedoch ihren Sitz oder eine Muttergesellschaft in den Vereinigten Staaten, Loops speichert dort seine Aufzeichnungen, und die Bilder der Spiele und der Spieler kommen von Servern weltweit. Diese Übermittlungen sind durch die Standardvertragsklauseln der Europäischen Kommission oder das EU-US Data Privacy Framework abgesichert.",
    },
    changes: {
      title: "Änderungen dieser Erklärung",
      text: "Wir aktualisieren diese Erklärung, wenn die Website ändert, was sie mit Ihren Daten tut. Wenn eine Änderung Sie betrifft, sagen wir es auf der Website, bevor sie gilt.",
    },
    contact: { title: "Kontakt", text: "Bei Fragen zu dieser Erklärung oder zu Ihren Daten schreiben Sie an [[mail]]. Wir antworten innerhalb eines Monats." },
  },
  units,
  "2027-01-02",
)

export const TERMS_DE = termsDoc(
  "de",
  {
    title: "Nutzungsbedingungen",
    description: "Die Regeln für die Nutzung von {site}, als Gast oder mit einem Konto.",
    intro:
      "Diese Bedingungen sind die Regeln für die Nutzung von {site}, als Gast oder mit einem Konto. Mit der Nutzung der Website akzeptieren Sie sie; andernfalls nutzen Sie sie bitte nicht. Wie wir mit Ihren Daten umgehen, steht in der [[privacy|Datenschutzerklärung]].",
    service: {
      title: "Der Dienst",
      text: "{site} ist eine kostenlose Website, auf der Sie in Ihrem Browser Online-Umsetzungen von Brett- und Kartenspielen spielen, mit Freunden oder anderen Spielern. Sie wird von {publisher} betrieben. Kontakt: [[mail]].",
      changes: "Einige Spiele und Funktionen sind als demnächst verfügbar gekennzeichnet. Wir können Spiele und Funktionen jederzeit ändern, hinzufügen oder entfernen oder die Website einstellen.",
    },
    who: {
      title: "Wer sie nutzen kann",
      age: "Sie müssen mindestens 13 Jahre alt sein, um die Website zu nutzen.",
      older:
        "Einige Spiele und Erweiterungen sind für ein höheres Alter bestimmt und sagen das auf ihrer Seite. Um sie zu spielen, müssen Sie angemeldet sein und Ihr Geburtsdatum angeben. Sie geben es einmal an, und es kann nicht geändert werden (schreiben Sie an [[mail]], wenn es falsch ist). Wir vertrauen Ihrer Angabe, also geben Sie Ihr echtes Geburtsdatum an.",
    },
    accounts: {
      title: "Konten",
      text: "Zum Spielen brauchen Sie kein Konto: Ein Gast wählt einen Spitznamen. Ein Konto wird mit Google, Discord, Steam oder einer E-Mail-Adresse und einem Passwort erstellt. Sie sind für das verantwortlich, was unter Ihrem Konto geschieht: Schützen Sie Ihren Zugang und sagen Sie uns Bescheid, wenn jemand anderes es nutzt.",
      names:
        "Ihr Name und Ihr Bild sind an Ihrem Tisch zu sehen, Ihr Profil für jeden Besucher. Verwenden Sie nicht den Namen einer anderen Person und keinen Namen, kein Bild und keine Bio, die beleidigend, hasserfüllt oder rechtswidrig sind. Wir können einen Spitznamen ändern, eine Bio leeren oder ein Bild ablehnen, das gegen diese Regel verstößt.",
      mail: "Hat Ihr Konto eine E-Mail-Adresse, schreiben wir Ihnen dorthin, was Ihr Konto betrifft: Anmeldung, Sicherheit, Schließung des Kontos und Änderungen dieser Bedingungen. Unsere Neuigkeiten sind davon getrennt: Sie erhalten sie nur, wenn Sie zustimmen, und können sie jederzeit abbestellen.",
    },
    fair: {
      title: "Faires Spiel",
      intro: "Spielen Sie in gutem Glauben und mit Respekt. Sie dürfen nicht:",
      items: [
        "andere Spieler belästigen, bedrohen oder beleidigen oder hasserfüllte, sexuelle, gewalttätige oder rechtswidrige Inhalte in einem Namen, einer Bio, dem Chat, einer Nachricht oder einem Feedback veröffentlichen;",
        "betrügen, mit Skripten, Bots oder einem absichtlich ausgenutzten Fehler;",
        "versuchen, zu sehen, was vor Ihnen verborgen ist, die Grenzen der Website umgehen, sie stören oder überlasten oder auf Konten, Tische oder Daten zugreifen, die nicht Ihnen gehören;",
        "sich als jemand anderes ausgeben oder im Namen der Website sprechen;",
        "ein Geburtsdatum angeben, das nicht Ihres ist;",
        "Daten der Website massenhaft sammeln.",
      ],
      outro:
        "Wenn sich jemand schlecht verhält, verlassen Sie den Tisch oder blockieren Sie die Person und sagen Sie uns unter [[mail]] Bescheid. Wenn Sie gegen diese Regeln oder das Gesetz verstoßen, können wir Sie verwarnen, von einem Tisch entfernen, Ihren Zugang sperren oder Ihr Konto löschen.",
    },
    games: {
      title: "Die Spiele",
      text: "Die Spiele auf der Website sind inoffizielle, kostenlose Online-Umsetzungen von Spielen ihrer Autorinnen, Autoren und Verlage. Ihre Namen, Marken, Regeln, Illustrationen und Welten gehören ihren Inhabern. {site} ist nicht mit ihnen verbunden und wird nicht von ihnen unterstützt.",
      rights: "Wenn Sie Rechte an einem Spiel oder einem Bild der Website haben und möchten, dass wir etwas ändern oder entfernen, schreiben Sie an [[mail]]. Wir prüfen Ihre Anfrage und antworten Ihnen.",
    },
    ownership: {
      title: "Was wem gehört",
      site: "Die Website, ihr Design, ihr Code und ihre Texte gehören {owner} oder denen, die ihre Nutzung erlaubt haben. Sie erhalten ein persönliches, kostenloses Recht, die Website so zu nutzen, wie diese Bedingungen es sagen, nicht aber, sie oder ihre Spiele zu kopieren, zu verkaufen oder neu zu veröffentlichen.",
      yours:
        "Was Sie schreiben (ein Name, eine Bio, eine Nachricht, ein Feedback), bleibt Ihres. Indem Sie es senden, erlauben Sie uns, es den Personen zu zeigen, für die es bestimmt ist, und ein Feedback zur Verbesserung der Website zu nutzen, ohne Sie zu bezahlen.",
      cities: "Die Städte des Profils werden mit [[geoapify|Geoapify]] gefunden, aus Daten der [[osm|© OpenStreetMap-Mitwirkenden]], verfügbar unter der Open Database License.",
    },
    price: {
      title: "Preis",
      text: "Die Website ist kostenlos. Es kann nichts gekauft werden, und es wird nichts berechnet. Bevor ein kostenpflichtiges Angebot startet, werden sein Preis, seine Abrechnung und seine Kündigung veröffentlicht und diese Bedingungen aktualisiert.",
    },
    responsibility: {
      title: "Haftung",
      text: "Wir tun unser Bestes, damit die Website läuft, können aber nicht versprechen, dass sie immer verfügbar oder fehlerfrei ist, und ein laufendes Spiel kann verloren gehen. Die Website wird so bereitgestellt, wie sie ist. Soweit gesetzlich zulässig, haften wir nicht für indirekte Schäden oder für das, was andere Spieler sagen oder tun.",
      rights: "Nichts davon schränkt die Rechte ein, die Ihnen das Gesetz gibt, insbesondere als Verbraucher, oder unsere Haftung, wo das Gesetz keine Beschränkung erlaubt.",
    },
    leaving: {
      title: "Kündigung",
      text: "Sie können die Nutzung der Website jederzeit beenden und Ihr Konto in Ihren Einstellungen löschen. Es wird sofort geschlossen, und Sie haben {n} Zeit, es mit dem Link, den wir Ihnen per E-Mail senden, wieder zu öffnen. Wenn Sie das nicht können, schreiben Sie an [[mail]]. Wir können Ihren Zugang sperren oder beenden, wenn Sie gegen diese Bedingungen oder das Gesetz verstoßen oder wenn wir den Dienst einstellen, und wenn möglich sagen wir Ihnen, warum.",
    },
    changes: {
      title: "Änderungen dieser Bedingungen",
      text: "Wir können diese Bedingungen aktualisieren, wenn sich die Website weiterentwickelt. Wenn eine Änderung Sie betrifft, sagen wir es auf der Website, bevor sie gilt. Wenn Sie ein Konto haben, sagen wir es Ihnen auch per E-Mail, sofern wir Ihre Adresse haben, und bitten Sie, die neuen Bedingungen zu akzeptieren, um es weiter zu nutzen. Ohne Konto akzeptieren Sie sie, wenn Sie die Website danach weiter nutzen.",
    },
    contact: { title: "Kontakt", text: "Bei Fragen zu diesen Bedingungen schreiben Sie an [[mail]]." },
  },
  units,
  "2026-12-28",
)
