# Immobilienbewertung nach BewG

Rechner für das Sachwertverfahren (§§ 189–191 BewG), das Ertragswertverfahren (§§ 184–188) und das Vergleichswertverfahren (§ 183), Bescheidprüfer für das Sachwertverfahren. Welche Verfahren fertig sind und welche fehlen: `VERFAHREN.md`. Ziel: Windows-Programm, eventuell für Steuerberater. Oberfläche auf Deutsch.

Eine Codebasis für beide Systeme: Entwickelt, angezeigt und debuggt wird unter Linux im Browser, später verpackt Tauri dieselbe App für Linux und Windows. Der Windows-Build entsteht auf Windows oder über GitHub Actions und muss dort getestet werden, weil Tauri je System eine andere Browser-Engine nutzt.

## Stand
- Reines HTML/CSS/JS mit ES-Modulen, kein Build-Schritt. Braucht einen lokalen Server: `python3 -m http.server 8000 --bind 127.0.0.1 --directory app`, dann http://127.0.0.1:8000 (Doppelklick auf `app/index.html` geht nicht).
- Die Seite „Verschenken oder vererben“ ist vorerst ausgebaut. Sie steht vollständig in Commit f6b3e69, zurückholen: den Commit rückgängig machen, der sie entfernt. Gespeicherte Angaben (`y`) bleiben in den Fällen erhalten.
- Drei Reiter: „Bewerten“, „Bescheid prüfen“, „Fälle“. „Bewerten“ (`#bewerten`) fragt nach der Immobilie und öffnet das Verfahren nach § 182 BewG.
- Formular „Vergleichswert“ (`#vergleichswert`): Vergleichspreise oder Vergleichsfaktoren, Stichtage ab 2023.
- Formular „Sachwert“ (`#rechner`): Gebäudearten 1.01 bis 18.2, Stichtage ab 2023.
- Formular „Ertragswert“ (`#ertragswert`): Mietwohn-, gemischt genutzte und Geschäftsgrundstücke, Stichtage ab 2023.
- Reiter „Bescheid prüfen“: Zahlen eintippen oder aus Foto/PDF ablesen lassen (Texterkennung auf dem Gerät, ohne Internet), dann mit eigenen Angaben vergleichen (nur Sachwertverfahren).
- Reiter „Fälle“: Liste der Projekte. Ein Projekt ist eine Familie oder ein Mandant, darin Häuser, darin Einheiten. Projektseite mit den Reitern „Immobilien“ (`#projekt`) und „Erbschaft“ (`#erbschaft`), Details einer Einheit (`#einheit`), Vergleich, Summen, Verschieben, Sicherung als JSON. Prüfbericht als PDF im Reiter „Bescheid prüfen“.
- `node --test tests/*.test.mjs`: Rechenkerne und Prüfung, mit amtlichen Beispielen aus dem Ländererlass und einem erfundenen Bescheid.
- `tests/test_app.py`: Playwright-Test der Oberfläche.
- `tests/test_faelle.py`: Fälle, Details, Sicherung und PDF in der Oberfläche. `tests/test_daten.py`: Fälle überleben Neustart und Update.
- `tests/test_projekt.py`: Projektseite, Häuser, Verschieben, Übernahme alter Sicherungen.
- `tests/test_bescheid.py`: Vergleich des Bescheids mit eigenen Angaben.
- `tests/test_einstieg.py`: jede Immobilienart führt zum richtigen Verfahren.
- `tests/test_vergleich.py`: Vergleichswert in der Oberfläche, auch in Fällen und Erbschaft.
- `tests/test_scan.py`: Texterkennung mit erfundenen Bescheiden (digitales PDF, Scan, schiefes Foto).
- `tests/test_programm.py`: dasselbe im gebauten Programmfenster. Braucht den Build mit `selbsttest` (Befehl steht in der Datei), danach normal neu bauen.
- `tests/pruefe_tabellen.mjs`: vergleicht alle Tabellen mit den Originalen in `quellen/` (Herkunft in `quellen/README.md`).

## Aufbau
- `app/index.html`: Seite und CSS.
- `app/js/jahreswerte.json`: Werte, die sich jährlich ändern (Baupreisindex, Verbraucherpreisindex). Neues Jahr: beide BMF-Schreiben als PDF in `quellen/bmf/` ablegen, Zeile ergänzen, `node tests/pruefe_tabellen.mjs`.
- `app/js/tabellen.js`: `RHK` (Anlage 24), `IDX` (Baupreisindex), `gnd()` (Anlage 22), `WA`/`WB` (Anlage 25), `MOD` (verlängerte Restnutzungsdauer laut Ländererlass 2023), `GAR` (Garagen), `PARTS` (Bauteile, Wägungsanteile), `MODS` (Modernisierungspunkte), `gruppe()` (Wohngebäude oder übrige), `BWK`/`instAnteil()` (Anlage 23), `ZINS` (§ 188), `VPI`.
- `app/js/rechenkern.js`: `rechne()`, `nutzung()`, `wertzahl()`, `kosten()`. Reine Funktionen ohne Oberfläche.
- `app/js/ertragswert.js`: `ertragswert()`, `vervielfaeltiger()` (Anlage 21), `saetze()` (Anlage 23, indiziert), `zinssatz()`. Reine Funktionen.
- `app/js/einstieg.js`: Einstieg, Zuordnung von Immobilienart zu Verfahren (IDs mit `w-`).
- `app/js/vergleichswert.js`: `vergleichswert()` (§ 183), `datenalter()` (§ 177 Abs. 2), reine Funktionen. `app/js/vergleich.js`: Formular (IDs mit `g-`, gespeichert unter `v`).
- `app/js/niessbrauch.js`: `niessbrauch()` (Kapitalwert nach §§ 13–16), `app/js/niessbrauch-ui.js`: Abschnitt in der Detailansicht, gespeichert je Einheit unter `n`. `app/js/vervielfaeltiger.json`: BMF-Tabelle je Jahr, jeden Herbst ergänzen wie `jahreswerte.json`.
- `app/js/erbschaftsteuer.js` (Steuer für einen Erwerb) und `app/js/erbfolge.js` (Anteile nach BGB, Pflichtteil): reine Funktionen. Oberfläche: `erbschaftsteuer-ui.js` (Reiter „Schenkung“ in den Details, gespeichert unter `t`), `erbfolge-ui.js` (Erbschaft mit Familie und mehreren Häusern, unter `f` am Projekt, nicht an der Einheit; `f.haeuser` je Einheit-ID), `rechenweg.js` (Tabellen). `niessbrauch-ui.js` reicht Wert und Kapitalwert weiter.
- `app/js/zugewinn.js`: `zugewinn()` (§ 5 Abs. 1 ErbStG), reine Funktion, geprüft an den Beispielen des Ländererlasses vom 13.09.2021. `app/js/kaufkraft.json`: BMF-Tabelle, jeden Februar ein Jahr ergänzen.
- `app/js/format.js`: Zahlen lesen und formatieren.
- `app/js/abgleich.js`: `abgleich(b, c)` setzt jede eigene Angabe einzeln in die Rechnung des Bescheids ein und liefert die Auswirkung in Euro. Eigene Angaben: IDs mit `c-`, gespeichert unter `c`, sonst aus der Sachwertberechnung derselben Einheit. Das ist der Kern des Reiters, die Rechenprüfung steht nur zugeklappt darunter.
- `app/js/pruefung.js`: `pruefe(b)` bekommt Zahlen wie gedruckt (fehlend = null) und liefert je Zeile ok / ab / hi (stimmt, Abweichung, nachfragen).
- `app/js/app.js`: Reiter, Sachwertformular, Bescheidprüfung, Einlesen von Scans. `app/js/ertrag.js`: Ertragswertformular (IDs mit `e-`).
- Garagen zählen beim Baupreisindex zu den Gebäudearten 5.2 bis 18.2. Der Index kommt automatisch aus dem Jahr. Nur ohne amtlichen Wert fragt das Formular beide Indizes ab.
- Eurobeträge werden in jedem Schritt zugunsten des Steuerpflichtigen auf volle Euro gerundet (H B 177 ErbStH 2019): Werte mit `ab()`, Abzüge mit `auf()`.
- Vervielfältiger: vier Nachkommastellen für Stichtage ab 2025, davor zwei (§ 265 Abs. 16).

- `app/js/faelle.js`: Datenhaltung für Projekte und Einheiten (localStorage `faelle-v1`), ohne Oberfläche. Das Haus steht als Name (`haus`) an der Einheit, alte Fälle ohne Haus bekommen den Projektnamen. Heißt die einzige Einheit „Ganzes Haus“, zeigt die Oberfläche nur das Haus. Formulare speichern nur über `lies()`/`schreib()`: in die offene Einheit oder den freien Bereich. `app/js/faelle-ui.js`: Reiter, Details, Dialog.
- `app/js/bericht.js`: PDF mit pdf-lib, rechnet nichts. `app/js/sichern.js`: Speichern-Dialog im Programm (Rust-Befehl `speichern`), Download im Browser.
- `app/js/scan.js`: Text aus Fotos (Tesseract) und PDFs (Textebene, sonst Tesseract). `app/js/ablesen.js`: ordnet den Text den Feldern zu, reine Funktion, rechnet und korrigiert nichts.
- `app/lesen/`: Tesseract, deutsche Sprachdaten und PDF.js, Versionen in `app/lesen/README.md`.
- `app/schriften/`: Schriften lokal (OFL), damit die App ohne Internet läuft.
- `src-tauri/`: Programmhülle. `src/main.rs` öffnet das Fenster und schickt Weblinks an den Standardbrowser, `tauri.conf.json` packt nur `app/` ein.

## Webseite
- https://libaum.github.io/immowert/ zeigt den Ordner `app/`. Jeder Push auf `main` testet die Rechenkerne und stellt die Seite neu online (`.github/workflows/seite.yml`).
- Dieses Repository ist öffentlich. Commits nur mit der anonymen GitHub-Adresse, die in der lokalen Git-Konfiguration steht. Die Historie bis Version 0.7.0 liegt im privaten Repository `immobilienbewertung` und darf nicht hierher gepusht werden.

## Programm bauen
- Linux: `npm install`, dann `npx tauri build --bundles deb`. Ergebnis: `src-tauri/target/release/immobilienbewertung`. Rust kommt über mise.
- Entwickeln: weiter im Browser, oder `npx tauri dev` für das echte Fenster.
- Windows: GitHub Actions, `gh workflow run windows.yml` (testet das echte Fenster und legt das Installationsprogramm als Artefakt `Immobilienbewertung-Windows` ab). Läuft nur von Hand oder bei Tags `v*`, weil Windows-Minuten das Freikontingent schnell verbrauchen. Nicht signiert.

## Neue Version herausgeben
1. Version in `src-tauri/tauri.conf.json` und `src-tauri/Cargo.toml` erhöhen.
2. `gh workflow run windows.yml`. Der Lauf installiert die letzte Version, legt einen Fall an, installiert die neue darüber und prüft, dass der Fall noch da ist.
3. Installationsprogramm aus dem Artefakt weitergeben, es wird über die alte Version installiert.
- Nie ändern, sonst sind Fälle beim Anwender weg: `identifier` in `tauri.conf.json` (bestimmt den Datenordner) und den Speicherschlüssel `faelle-v1`. Ändert sich das Format, alte Daten in `sauber()` umwandeln.

## Regeln
- Texterkennung oder KI liest höchstens Zahlen ab. Gerechnet wird nur mit festen Formeln.
- Rechtswerte nie aus dem Gedächtnis ändern, immer mit Quelle prüfen (gesetze-im-internet.de, BMF-Schreiben). Neue Werte zuerst als Original in `quellen/` ablegen, dann `node tests/pruefe_tabellen.mjs`.
- Keine echten Bescheide, Namen oder Steuernummern ins Repository.

## Bekannte Grenzen
- Die Texterkennung kennt den Aufbau echter Bescheide noch nicht, getestet ist sie nur mit nachgestellten. Beschriftungen stehen in `FELDER` in `app/js/ablesen.js`.
- Lesefehler sehen wie Abweichungen aus, die App weist darauf hin.
- Besonders werthaltige Außenanlagen (§ 189 Abs. 4, Ländererlass Rz. 61) rechnet die App nicht mit.
- Lücken der einzelnen Verfahren stehen in `VERFAHREN.md`.
- Das JStG 2026 (BGBl. 2026 I Nr. 408) ist geprüft: Art. 18 ändert im ErbStG nur § 30 (Anzeige), Art. 19 im BewG nur die Landwirtschaft. Kein Einfluss auf die App.
- „Tiefgaragenplatz altert wie das Haus“ ist eine Annahme.
- Manche Bescheide runden die Brutto-Grundfläche auf volle m², die App rundet nicht.

## Nächste Schritte
1. Windows-Version auf einem normalen Windows-Rechner ausprobieren.
2. Bescheidprüfung für Ertragswerte.
3. Unbebaute Grundstücke.
4. Texterkennung an echten Bescheiden nachschärfen.
5. Erbbaurecht und Gebäude auf fremdem Grund.
