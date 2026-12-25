// Start: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {vergleichswert, datenalter} from '../app/js/vergleichswert.js';

test('Rz. 12: mehrere Vergleichspreise ergeben den Durchschnitt', () =>
  assert.equal(vergleichswert({art: 'preise', preise: [300000, 330000, 315001]}).wert, 315000));
test('Rz. 13: Wohnfläche mal Gebäudefaktor, Jahresmiete mal Ertragsfaktor', () => {
  assert.equal(vergleichswert({art: 'flaeche', menge: 80, faktor: 3200}).wert, 256000);
  assert.equal(vergleichswert({art: 'miete', menge: 9600, faktor: 24.5}).wert, 235200);
});
test('Rz. 14: Koeffizienten multiplizieren, feste Beträge kommen danach', () => {
  const o = vergleichswert({art: 'flaeche', menge: 80, faktor: 3200, koeff: [1.05, 0.98], zu: 15000, weg: 5000});
  assert.equal(o.angepasst, 263424);
  assert.equal(o.wert, 273424);
});
test('§ 183 Abs. 2 Satz 2: Bodenwert nur bei reinem Gebäudefaktor', () => {
  const e = {art: 'flaeche', menge: 100, faktor: 2000, gf: 800, brw: 450, anteil: 125 / 1000};
  assert.equal(vergleichswert(e).wert, 200000);
  assert.deepEqual([vergleichswert({...e, nurGeb: true}).boden, vergleichswert({...e, nurGeb: true}).wert], [45000, 245000]);
  assert.equal(vergleichswert({...e, art: 'preise', preise: [200000], nurGeb: true}).boden, 0);
});
test('Der Wert wird nie negativ, Rundung zugunsten des Steuerpflichtigen', () => {
  assert.equal(vergleichswert({art: 'preise', preise: [1000], weg: 5000}).wert, 0);
  const o = vergleichswert({art: 'flaeche', menge: 80.55, faktor: 3333, weg: 10.2});
  assert.deepEqual([o.basis, o.weg], [268473, 11]);
});
test('§ 177 Abs. 2: Alter der Daten', () =>
  assert.deepEqual([2020, 2022, 2023, 2024, 2026, 2027, null].map(d => datenalter(2026, d)), ['alt', 'alt', 'grenze', null, 'gleich', 'nach', null]));
