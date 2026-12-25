# immowert

Rechner für den Grundbesitzwert von Immobilien nach dem Bewertungsgesetz, etwa für Erbschaft oder Schenkung.

**Ausprobieren:** https://libaum.github.io/immowert/

- Vergleichswert, Sachwert und Ertragswert mit vollständigem Rechenweg, Stichtage ab 2023
- Sachwert-Bescheid des Finanzamts mit eigenen Angaben vergleichen und sehen, was jede Abweichung in Euro ausmacht, auch aus Foto oder PDF
- Fälle je Familie speichern, mit allen Häusern und Wohnungen und der Erbschaft dazu
- Nießbrauch, Erbfolge und Erbschaftsteuer als Überschlag

Alle Eingaben bleiben im Browser auf dem eigenen Gerät. Auch die Texterkennung läuft dort.

Die Berechnung ersetzt weder den Bescheid des Finanzamts noch eine Steuerberatung.

## Entwickeln

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory app
```

```bash
node --test tests/*.test.mjs
```

Aufbau und Regeln stehen in `CLAUDE.md`, der Stand der Verfahren in `VERFAHREN.md`, die Rechtsquellen in `quellen/`.
