# Quellen der Rechtswerte

Abgerufen am 25.12.2026. `node tests/pruefe_tabellen.mjs` vergleicht die Tabellen in `app/js/tabellen.js` und `app/js/jahreswerte.json` mit diesen Dateien.

| Datei | Inhalt | Herkunft |
|---|---|---|
| `bewg/par_189.html`, `par_190.html`, `par_191.html` | §§ 189 bis 191 BewG | https://www.gesetze-im-internet.de/bewg/ |
| `bewg/par_177.html`, `par_179.html`, `par_182.html`, `par_183.html`, `par_198.html` | Allgemeine Regeln, Bodenwert, Wahl des Verfahrens, Vergleichswert, niedrigerer Wert | https://www.gesetze-im-internet.de/bewg/ |
| `bewg/par_184.html` bis `par_188.html`, `par_265.html` | §§ 184 bis 188, § 265 BewG (ab wann welche Fassung gilt) | https://www.gesetze-im-internet.de/bewg/ |
| `bewg/anlage_21.html` | Vervielfältiger | https://www.gesetze-im-internet.de/bewg/anlage_21.html |
| `bewg/anlage_23.html` | Bewirtschaftungskosten | https://www.gesetze-im-internet.de/bewg/anlage_23.html |
| `bewg/anlage_22.html` | Gesamtnutzungsdauer | https://www.gesetze-im-internet.de/bewg/anlage_22.html |
| `bewg/anlage_24.html` | Regelherstellungskosten, Wägungsanteile | https://www.gesetze-im-internet.de/bewg/anlage_24.html |
| `bewg/anlage_25.html` | Wertzahlen | https://www.gesetze-im-internet.de/bewg/anlage_25.html |
| `bewg/par_13.html` bis `par_16.html`, `anlage_9a.html` | Kapitalwert von Nutzungen, feste Laufzeit | https://www.gesetze-im-internet.de/bewg/ |
| `ao/` | §§ 355, 367 AO: Einspruchsfrist, Änderung zum Nachteil | https://www.gesetze-im-internet.de/ao_1977/ |
| `erbstg/` | §§ des ErbStG zu Befreiungen, Freibeträgen, Steuersätzen | https://www.gesetze-im-internet.de/erbstg_1974/ |
| `bgb/` | Gesetzliche Erbfolge, Zugewinn im Todesfall, Pflichtteil | https://www.gesetze-im-internet.de/bgb/ |
| `bmf/*lebenslaengliche-nutzung*.pdf` | BMF-Schreiben Vervielfältiger zu § 14 BewG, 2023 bis 2027 | 2027: bundesfinanzministerium.de, 2023 bis 2026: Kopien bei steuerschroeder.de |
| `bmf/*bewirtschaftungskosten*.pdf` | BMF-Schreiben Verbraucherpreisindex 2024 und 2025 | Kopien bei steuerschroeder.de |
| `bmf/*baupreisindizes*.pdf` | BMF-Schreiben Baupreisindizes 2023 bis 2026 | Bayerisches Landesamt für Steuern, lfst.bayern.de, Haus und Grund |
| `bmf/2026-02-23-verbraucherpreisindex-zugewinn.txt` | Kaufkrafttabelle für den Zugewinnausgleich 1958 bis 2025, BStBl 2026 I S. 297. Mit H E 5.1 (2) des amtlichen Handbuchs 2020 abgeglichen | Text aus datenbank.nwb.de |
| `erlass/2021-09-13-zugewinnausgleich.txt` | Gleich lautende Ländererlasse vom 13.09.2021 zu § 5 Abs. 1 ErbStG, mit Beispielen | Text aus datenbank.nwb.de |
| `erlass/2023-03-20-AEBew-JStG-2022.pdf` | Gleich lautende Ländererlasse vom 20.03.2023, BStBl 2023 I S. 738 | bundesfinanzministerium.de |

- Verbraucherpreisindex 2023: steht im Erlass (Rz. 34). Für 2026 (123,0) fehlt das Original, Wert aus https://datenbank.nwb.de/Dokument/1086467/.
- Beispiele und Grenzwerte in `tests/erbschaftsteuer.test.mjs`: H E 14.1 und H E 19 ErbStH 2019, https://ao.bundesfinanzministerium.de/erbsth/2020/. Pauschale von 10.300 € vor 2025 ebenda, § 10.
- Rundungsregel: H B 177 ErbStH 2019, https://ao.bundesfinanzministerium.de/erbsth/2020/ (§ 177 BewG).
- Die HTML-Dateien zeigen den Stand am Abruftag. Bei Gesetzesänderungen neu laden, nicht von Hand ändern.
