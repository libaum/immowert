// Start: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {abgleich} from '../app/js/abgleich.js';
import {rechne} from '../app/js/rechenkern.js';
import {RHK, PARTS, IDX, gruppe} from '../app/js/tabellen.js';

// Erfundener Bescheid, erzeugt mit dem Rechenkern
const AUS = {code: '4.1', jahr: 2024, bau: 1978, wf: 70, gf: 900, brw: 300, mz: 140, mn: 1000, reg: 1, punkte: 0, st: [2, 3, 3, 2, 2, 2, 3, 3, 1]};
const kern = (a, wz = null) => rechne({...a, teile: true, idx: a.idx ?? IDX[a.jahr][gruppe(a.code)], wz, B: gruppe(a.code) > 0});
function bescheid(a, wz) {
  const o = kern(a, wz), b = {code: a.code, jahr: a.jahr, bau: a.bau, rnd: o.rnd, bgf: a.wf ? a.wf * 1.55 : a.bgf, rhk: o.rhk, idx: a.idx ?? IDX[a.jahr][gruppe(a.code)],
    reg: a.reg, gf: a.gf, brw: a.brw, mz: a.mz, mn: a.mn, vor: o.vor, wz: o.wz, wert: o.wert};
  if (a.wf) b.wf = a.wf;
  a.st.forEach((s, i) => { b[`t${i}r`] = RHK[a.code][s - 1]; });
  return b;
}
const B = bescheid(AUS), W = B.wert;
const st = (i, s) => PARTS.map((_, j) => j === i ? s : null);

test('Gleiche Angaben ergeben keine Abweichung', () => {
  const r = abgleich(B, {...AUS});
  assert.deepEqual([r.zeilen, r.neu, r.rest, r.ohne], [[], W, 0, []]);
  assert.equal(r.gleich.length, 17);
});
test('Jede einzelne Abweichung entspricht der vollen Rechnung mit dieser Angabe', () => {
  const faelle = [[{wf: 64}, 'wf'], [{bau: 1970}, 'bau'], [{gf: 850}, 'gf'], [{brw: 280}, 'brw'], [{mz: 120, mn: 1000}, 'mz', {mz: 120}], [{reg: .95}, 'reg'], [{punkte: 14}, 'rnd'], [{punkte: 18}, 'rnd'], [{code: '4.2'}, 'code'],
    [{st: st(2, 2)}, 't2', {st: AUS.st.map((s, i) => i === 2 ? 2 : s)}]];
  for (const [c, k, a = c] of faelle) {
    const r = abgleich(B, c), soll = kern({...AUS, ...a}).wert;
    assert.deepEqual([r.zeilen.map(z => z.k), r.zeilen[0].effekt, r.neu], [[k], soll - W, soll], k);
  }
});
test('Alle Abweichungen zusammen werden gemeinsam gerechnet', () => {
  const r = abgleich(B, {wf: 64, brw: 280, bau: 1970, st: st(2, 2)});
  assert.equal(r.neu, kern({...AUS, wf: 64, brw: 280, bau: 1970, st: AUS.st.map((s, i) => i === 2 ? 2 : s)}).wert);
  assert.equal(r.zeilen.length, 4);
});
test('Falscher Baupreisindex fällt ohne eigene Angaben auf', () => {
  const r = abgleich(bescheid({...AUS, idx: 183.3}), {});
  assert.deepEqual([r.zeilen.map(z => z.k), r.neu], [['idx'], W]);
  assert.ok(r.zeilen[0].effekt < 0);
});
test('Örtlicher Sachwertfaktor bleibt stehen, eigener ersetzt ihn', () => {
  const b = bescheid(AUS, 1.2);
  assert.equal(abgleich(b, {brw: 280}).neu, kern({...AUS, brw: 280}, 1.2).wert);
  assert.equal(abgleich(b, {wz: 1.1}).neu, kern(AUS, 1.1).wert);
});
test('Auf volle m² gerundete Brutto-Grundfläche gilt als gleich', () => {
  const {wf, ...b} = B;
  assert.deepEqual(abgleich({...b, bgf: 109}, {wf: 70}).gleich, ['wf']);
});
test('Unerklärte Restnutzungsdauer bleibt fest, Baujahr ist dann nicht berechenbar', () => {
  const r = abgleich({...B, rnd: 40}, {bau: 1970});
  assert.deepEqual([r.ohne, r.zeilen], [['bau'], []]);
  assert.deepEqual(abgleich({...B, rnd: 40}, {bau: 1970, punkte: 0}).ohne, []);
});
test('Falscher Endwert wird als Rest gezeigt, Rundung nicht', () => {
  assert.equal(abgleich({...B, wert: W + 10000}, {}).rest, 10000);
  assert.equal(abgleich({...B, wert: W + 10000}, {}).neu, W);
  assert.deepEqual([abgleich({...B, wert: W + 20}, {}).rest, abgleich({...B, wert: W + 20}, {}).neu], [0, W + 20]);
});
test('Fehlende Angaben und Sätze werden genannt', () => {
  assert.deepEqual(abgleich({}, {}).fehlt, ['code', 'jahr', 'bau', 'bgf', 'rhk', 'gf', 'brw']);
  const b = {...B}; delete b.t2r;
  assert.deepEqual(abgleich(b, {st: st(2, 2), code: '4.2'}).ohne, ['code', 't2']);
  assert.deepEqual(abgleich({...B, jahr: 2022}, {}).fehlt, ['jahr']);
});
test('Haus mit Brutto-Grundfläche', () => {
  const a = {...AUS, code: '1.01', wf: undefined, bgf: 240, mz: 1, mn: 1}, b = bescheid(a);
  assert.equal(abgleich(b, {bgf: 220, wf: 999}).neu, kern({...a, bgf: 220}).wert);
});
