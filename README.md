# MusicNoteTeacher

Eine lokale, intuitive Webanwendung zum Lernen und Trainieren von Musiknoten. Das Frontend benötigt keine Packages, keinen Build-Schritt, kein Konto und keine externen Webdienste.

> **Transparenzhinweis:** Dieses Projekt ist AI-generiert und für persönliche Übungszwecke gedacht. Die Nutzungsrechte am Code regelt die MIT-Lizenz; Rechte Dritter bleiben unberührt.

## Lernbereiche

- **Noten:** interaktives Klavier, Violin- und Bassschlüssel, Hilfslinien, Versetzungszeichen und deutsches oder internationales Notensystem
- **Intervalle:** alle Intervalle von der Prime bis zur Oktave, melodisch und harmonisch
- **Akkorde:** Dur, Moll, vermindert, erweitert, sus2, sus4 sowie häufige Septakkorde; Hörtraining und akkordgenaues Bauen auf dem Klavier
- **Rhythmus:** Notenwerte und Pausen in 4/4 mit bewährten Notenzeichen und SVG-Fallbacks für halbe/ganze Noten und Pausen, einstellbares Metronom von 40 bis 200 BPM, mitlaufende Schlag- und „und“-Anzeige sowie Rhythmus-Hörtraining
- **Lernbibliothek:** kompakte Referenz zu Notensystem, Intervallen, Akkordformeln und Notenwerten

Jede Trainingsrunde umfasst zehn Fragen mit direktem Feedback und einer kurzen Erklärung. Aufklappbare Lernkarten fassen vor jeder Runde die notwendigen Grundlagen, Merksätze und Fachbegriffe zusammen. Tagesziel, Trefferquote, Übungsserie und Modulergebnisse werden ausschließlich im `localStorage` des Browsers gespeichert. Klänge werden mit der Web Audio API erzeugt; es werden keine Audiodateien geladen.

## Adaptives Lernen

Die Fragenauswahl verwendet einen vollständigen Katalog an Lernkarten statt unabhängiger Zufallswürfe:

- Neue sowie fehleranfällige und fällige Karten haben ein höheres Auswahlgewicht.
- Die unmittelbar vorherige Karte wird innerhalb einer Runde nicht wiederholt; die letzten sechs Karten werden zusätzlich abgeschwächt.
- Richtige Antworten erhöhen die Leitner-Stufe und damit den Wiederholungsabstand: 2 Minuten, 10 Minuten, 1 Stunde, 24 Stunden und zuletzt 3 Tage.
- Fehler setzen die Stufe zurück und machen die Karte zeitnah wieder fällig.
- Lernhistorie und bestehende Fortschritte bleiben lokal erhalten und werden beim Laden validiert.

## Schnellstart

Voraussetzung ist [Node.js](https://nodejs.org/) in Version 18 oder neuer. Eine Installation von Projektabhängigkeiten ist nicht nötig.

```bash
npm start
```

Danach ist die App unter [http://127.0.0.1:3000](http://127.0.0.1:3000) erreichbar. Der mitgelieferte Server bindet standardmäßig nur an Loopback. Ein anderer lokaler Port kann bei Bedarf gesetzt werden:

```bash
PORT=8080 npm start
```

## Selbst hosten

Der Ordner `public/` enthält die komplette Anwendung. Er kann unverändert von einem beliebigen statischen Webserver ausgeliefert werden. Es sind weder serverseitiger Code noch eine Datenbank oder ein Build-Prozess erforderlich. Die Navigation verwendet Hash-Routen, daher sind keine zusätzlichen Rewrite-Regeln nötig.

Für den mitgelieferten schlanken Node-Server:

```bash
node server.mjs
```

## GitHub Pages

Die Anwendung bleibt in `public/` und verwendet relative Pfade. Dadurch funktioniert sie sowohl unter einer Projekt-URL als auch unter einer eigenen Domain.

Der Workflow `.github/workflows/pages.yml` veröffentlicht diesen Ordner manuell. Beide Jobs laufen nur, wenn die Actions-Variable `PAGES_DEPLOYMENT_ENABLED` auf `true` gesetzt ist. Ein automatischer Push-Trigger ist nicht eingerichtet.

### Veröffentlichung

1. Öffne in GitHub **Settings → Pages** und wähle unter **Build and deployment → Source** die Option **GitHub Actions**.
2. Lege unter **Settings → Secrets and variables → Actions → Variables** die Variable `PAGES_DEPLOYMENT_ENABLED` mit dem Wert `true` an.
3. Starte **Deploy GitHub Pages** unter **Actions** manuell.

Ein lokaler Build-Schritt ist nicht erforderlich. Die Datei `public/.nojekyll` deaktiviert Jekyll.

### Custom Domain

Für die Produktivseite ist `notes.viseron.de` vorgesehen. Die Domain wird unter **Settings → Pages → Custom domain** in GitHub gespeichert. Da die Seite über einen custom GitHub Actions Workflow veröffentlicht wird, ist keine `CNAME`-Datei erforderlich; eine vorhandene Datei wird von GitHub ignoriert.

Die Reihenfolge ist wichtig: Speichere die Domain zuerst in GitHub und erstelle danach den DNS-Eintrag bei Cloudflare:

| Typ | Name | Ziel | Proxy-Status |
| --- | --- | --- | --- |
| CNAME | `notes` | `herrviseron.github.io` | **DNS only** (graue Wolke) |

Der Cloudflare-Proxy sollte für GitHub Pages deaktiviert bleiben, damit Domain-Prüfung und HTTPS-Zertifikatserstellung direkt über GitHub erfolgen können. Nach erfolgreicher Einrichtung kann **Enforce HTTPS** aktiviert werden. Falls CAA-Einträge vorhanden sind, muss `letsencrypt.org` erlaubt sein.

## Tests und Prüfungen

```bash
npm test
npm run check
```

Die Tests verwenden ausschließlich die integrierten Node.js-Testwerkzeuge. Sie decken Musiktheorie, adaptive Fragengenerierung, Wiederholungsabstände, Lerninhalte, Notensystem- und Klavierdarstellung, Fortschrittspeicherung, Anwendungsinteraktionen sowie den HTTP-Server ab.

## Bedienung

- Klaviertasten lassen sich mit Maus, Touch oder Tastatur aktivieren.
- In Trainingsrunden wählen die Tasten **1–4** eine Antwort; **Enter** öffnet die nächste Frage.
- Das Lautsprecher-Symbol schaltet alle Töne stumm.
- In den Einstellungen lassen sich Notennamen, Tagesziel, Farbschema und Ton ändern sowie Lernfortschritte zurücksetzen.
- Das Layout passt sich an Desktop, Tablet und Smartphone an. Breite Klaviaturen lassen sich auf kleinen Displays horizontal verschieben.

## Projektstruktur

```text
public/               Statische Web-App und GitHub-Pages-Quelle
  .nojekyll           Deaktiviert Jekyll für GitHub Pages
  index.html          Anwendungsgerüst und Transparenzhinweis
  styles.css          Responsives Layout
  js/app.js           Navigation, Lernmodi und Interaktion
  js/audio.js         Synthetik und Rhythmus-Wiedergabe
  js/content.js       Lernkarten und antwortbezogene Erklärungen
  js/learning.js      Adaptiver Lernkarten-Katalog und Auswahl
  js/music.js         Musiktheorie und Fragengenerierung
  js/piano.js         Klaviaturdarstellung
  js/rhythm-view.js   Rhythmussymbole, SVG-Fallbacks und Zählanzeige
  js/staff.js         Notensystem als skalierbares HTML/CSS
  js/storage.js       Lokale Einstellungen und Fortschritte
.github/workflows/
  pages.yml           Deployment-Workflow für GitHub Pages
server.mjs            Optionaler statischer Server ohne Dependencies
tests/                Automatisierte Tests
```

## Datenschutz und Kosten

Die Anwendung lädt keine externen Schriften, Skripte, Bilder oder Audiodateien. Es gibt kein Tracking, keine Analyse und keine Konto- oder Cloud-Anbindung. Der Betrieb verursacht außer den eigenen Hosting- und Gerätekosten keine externen Dienstkosten.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE).
