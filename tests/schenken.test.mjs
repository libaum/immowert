// Start: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {schenken, guenstig} from '../app/js/schenken.js';
import {lebensfaktor} from '../app/js/niessbrauch.js';

const E = {jahr: 2026, wert: 800000, nutzung: 'miete', verw: 'kind', zahl: 1, rest: 400000, ertrag: 30000, kosten: 0, geber: [{alter: 65, g: 'm'}]};
const s = o => ['erben', 'schenken', 'niess'].map(k => [o[k].jetzt, o[k].ab10, o[k].unter10]);

test('Ein Kind, vermietetes Haus, von Hand nachgerechnet', () => {
  const o = schenken(E);
  // Erben: 720.000 + 400.000 − 15.000 − 400.000 = 705.000, 19 %
  assert.deepEqual(s(o)[0], [0, 133950, 133950]);
  // Schenken: 720.000 − 400.000 = 320.000, Härteausgleich 33.000 + 10.000. Danach 385.000 unter dem Freibetrag, vor Ablauf 133.950 − 43.000
  assert.deepEqual(s(o)[1], [43000, 0, 90950]);
  // Nießbrauch: Kapitalwert zu 90 % abziehbar, da 10 % steuerfrei sind
  const kap = Math.round(30000 * lebensfaktor(2026, 65, 'm')), x = Math.floor((720000 - Math.round(kap * .9) - 400000) / 100) * 100;
  assert.equal(o.kapital[0].kapital, kap);
  assert.equal(o.niess.jetzt, x <= 0 ? 0 : x <= 75000 ? Math.floor(x * .07) : Math.floor(Math.min(x * .11, 5250 + (x - 75000) / 2)));
  assert.deepEqual([guenstig(o, 'summe10'), guenstig(o, 'summeUnter')], [['niess'], ['niess']]);
});
test('Zwei Eltern und zwei Kinder: jeder Freibetrag zählt', () => {
  const o = schenken({...E, wert: 1600000, nutzung: 'andere', rest: 0, zahl: 2, geber: [{alter: 60, g: 'm'}, {alter: 58, g: 'w'}]});
  assert.deepEqual([o.erben.ab10, o.schenken.summe10], [0, 0]); // 4 × 400.000
  const einer = schenken({...E, wert: 1600000, nutzung: 'andere', rest: 0, zahl: 2});
  assert.equal(einer.schenken.jetzt, 2 * 60000); // je 800.000 − 400.000 = 400.000 zu 15 %
  assert.notEqual(o.kapital[0].kapital, o.kapital[1].kapital);
});
test('Familienheim: Erben kann steuerfrei sein, Schenken nicht', () => {
  const o = schenken({...E, nutzung: 'heim', wohnflaeche: 180, rest: 0});
  assert.equal(o.erben.ab10, 0);
  assert.equal(o.schenken.jetzt, 60000);
  assert.deepEqual(guenstig(o, 'summe10').includes('erben'), true);
});
test('Vor Ablauf von zehn Jahren bringt reines Schenken gegenüber Erben nichts', () => {
  let r = 7; const z = n => (r = r * 48271 % 2147483647) / 2147483647 * n;
  for (let i = 0; i < 3000; i++) {
    const e = {...E, wert: 50000 + z(3e6), rest: 40000 + z(3e6), zahl: 1 + Math.floor(z(3)), verw: ['kind', 'enkel', 'neffe', 'andere'][Math.floor(z(4))], nutzung: z(2) < 1 ? 'miete' : 'andere'};
    const o = schenken(e), a = o.erben.ab10, b = o.schenken.summeUnter;
    assert.ok(Math.abs(a - b) <= Math.max(200, 110 * e.zahl) || o.schenken.unter10 >= .49 * (e.rest - 15000), JSON.stringify([e, a, b]));
    assert.ok(o.schenken.summe10 <= b && o.niess.jetzt <= o.schenken.jetzt);
  }
});
