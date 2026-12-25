// Gesetzliche Erbfolge nach BGB (Texte in quellen/bgb/). Start: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {erbfolge, pflichtteile, wert} from '../app/js/erbfolge.js';
const P = (n, x = {}) => Array.from({length: n}, (_, i) => ({id: 'k' + i, name: 'P' + i, lebt: true, kinder: 0, ...x}));
const f = x => ({stand: 'ledig', kinder: [], eltern: 0, geschwister: [], ...x});
const q = x => (erbfolge(f(x)) || []).map(p => p.quote.join('/')).join(' ');

test('Ehepartner und Kinder je Güterstand, §§ 1931, 1371', () => {
  assert.equal(q({stand: 'zugewinn', kinder: P(2)}), '1/2 1/4 1/4'); assert.equal(q({stand: 'zugewinn', kinder: P(3)}), '1/2 1/6 1/6 1/6');
  assert.equal(q({stand: 'trennung', kinder: P(1)}), '1/2 1/2'); assert.equal(q({stand: 'trennung', kinder: P(2)}), '1/3 1/3 1/3'); assert.equal(q({stand: 'trennung', kinder: P(3)}), '1/4 1/4 1/4 1/4');
  assert.equal(q({stand: 'gemeinschaft', kinder: P(1)}), '1/4 3/4'); assert.equal(q({kinder: P(2)}), '1/2 1/2'); });
test('Enkel treten an die Stelle eines verstorbenen Kindes, § 1924 Abs. 3', () => {
  const k = [...P(1), {id: 'x', name: 'Anna', lebt: false, kinder: 2}, {id: 'y', name: 'Ben', lebt: false, kinder: 0}];
  assert.equal(q({kinder: k}), '1/2 1/4 1/4'); assert.equal(q({stand: 'trennung', kinder: k}), '1/3 1/3 1/6 1/6');
  assert.equal(erbfolge(f({kinder: k}))[1].name, 'Kind 1 von Anna'); });
test('Eltern und Geschwister, § 1925', () => {
  assert.equal(q({eltern: 2, geschwister: P(2)}), '1/2 1/2'); assert.equal(q({eltern: 1, geschwister: P(2)}), '1/2 1/4 1/4'); assert.equal(q({eltern: 1}), '1/1');
  assert.equal(q({geschwister: P(3)}), '1/3 1/3 1/3'); assert.equal(q({stand: 'zugewinn', eltern: 2}), '3/4 1/8 1/8'); assert.equal(q({stand: 'trennung', eltern: 1, geschwister: P(1)}), '1/2 1/4 1/4');
  assert.equal(q({kinder: P(1), eltern: 2, geschwister: P(2)}), '1/1'); });
test('Ehepartner allein, niemand', () => { assert.equal(q({stand: 'zugewinn'}), '1/1'); assert.equal(erbfolge(f({})), null); });
test('Alle Anteile ergeben zusammen genau eins', () => {
  for (const stand of ['ledig', 'zugewinn', 'trennung', 'gemeinschaft']) for (let k = 0; k < 5; k++) for (let t = 0; t < 4; t++) for (let e = 0; e < 3; e++) for (let g = 0; g < 4; g++) {
    const l = erbfolge(f({stand, kinder: [...P(k), {id: 't', name: 'T', lebt: false, kinder: t}], eltern: e, geschwister: P(g)}));
    if (l) assert.ok(Math.abs(l.reduce((a, p) => a + wert(p.quote), 0) - 1) < 1e-12, JSON.stringify({stand, k, t, e, g})); else assert.ok(stand === 'ledig' && !k && !t && !e && !g); } });
test('Pflichtteil, § 2303 und § 1371 Abs. 2', () => {
  const x = f({stand: 'zugewinn', kinder: P(1)});
  assert.deepEqual(pflichtteile(x, true), {ehe: [1, 4], k0: [1, 4]}); assert.deepEqual(pflichtteile(x, false), {ehe: [1, 8], k0: [3, 8]});
  assert.deepEqual(pflichtteile(f({geschwister: P(2)}), true), {}); });
