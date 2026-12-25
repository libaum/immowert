// Zuordnung erkannter Zeilen zu Feldern. Start: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {ablesen} from '../app/js/ablesen.js';

const seite = (...z) => [z.flatMap((t, i) => t.split(' ').map((w, j) => ({t: w, c: 95, x0: j * 100, x1: j * 100 + 90, y0: i * 30, y1: i * 30 + 20})))];
const lies = (...z) => ablesen(seite(...z)).werte;

test('Lesefehler in der Beschriftung stören nicht', () => assert.deepEqual(lies('Bruito-Grundfläche 109,00 m²', 'Regelhersteliungskosten 762 €'), {bgf: 109, rhk: 762}));
test('Paragrafen, Anlagen und Prozentsätze sind keine Werte', () => assert.deepEqual(lies('Gebäudesachwert (§ 190 BewG)', 'Wertzahl nach Anlage 25 BewG 1,5', 'Außenwände 23 % 720 € 166 €'), {wz: 1.5, t0r: 720, t0b: 166}));
test('30-Prozent-Zeile verändert die Gesamtnutzungsdauer nicht', () => assert.deepEqual(lies('Mindestens 30 % der Gesamtnutzungsdauer 24 Jahre'), {rndm: 24}));
test('Verstümmelte Zahlen bleiben leer, statt einen Teil zu übernehmen', () => {
  for (const t of ['1:5', '1;5', "1'5", '1,5O', 'l1,5']) assert.deepEqual(lies(`Wertzahl ${t}`), {}, t);
  assert.deepEqual(lies('Grundbesitzwert 153: 756 €', 'Außenwände 23 % 7Z0 € 166 €'), {});
  assert.deepEqual(lies('Grundstücksfläche 900m² x 300 €/m²', 'Wertzahl: 1,5', 'Baupreisindex 2024: 183,3'), {jahr: 2024, gf: 900, wz: 1.5, idx: 183.3});
});
test('Umgebrochene Zeile', () => assert.deepEqual(lies('Vorläufiger Sachwert', '102.504 €'), {vor: 102504}));
test('Fehlendes bleibt leer, nichts wird ausgerechnet', () => assert.deepEqual(lies('Grundstücksfläche 900 m²', 'Bodenrichtwert 300 €/m²', 'Bodenwert'), {gf: 900, brw: 300}));
test('Widerspruch und schlechte Lesbarkeit werden markiert', () => {
  assert.deepEqual(ablesen(seite('Bodenwert 37.800 €', 'Bodenwert 37.300 €')).unsicher, ['boden']);
  const s = seite('Bodenwert 37.800'); s[0][1].c = 40; assert.deepEqual(ablesen(s).unsicher, ['boden']);
});
test('Ertragswert-Bescheid wird erkannt', () => assert.equal(ablesen(seite('Ermittlung im Ertragswertverfahren')).verfahren, 'ertragswert'));
