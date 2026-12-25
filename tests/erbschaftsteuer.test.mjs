// Erbschaft- und Schenkungsteuer, mit amtlichen Beispielen aus den ErbStH 2019. Start: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {erbschaftsteuer, tarif, klasse, befreiung} from '../app/js/erbschaftsteuer.js';
const e = {jahr: 2026, anlass: 'schenkung', verw: 'kind', wert: 750000, anteil: 100, nutzung: 'andere'};

test('H E 19: Grenzwerte des Härteausgleichs', () => {
  const G = [[75000, 82600, 87400, null], [300000, 334200, 359900, null], [600000, 677400, 749900, null], [6e6, 6888800, 6749900, 10799900], [13e6, 15260800, 14857100, null], [26e6, 29899900, 28437400, null]];
  for (const [g, ...m] of G) m.forEach((x, i) => { if (x) { assert.ok(tarif(x, i + 1).haerte, `${x}`); assert.ok(!tarif(x + 100, i + 1).haerte, `${x + 100}`); } else assert.ok(!tarif(g + 100, i + 1).haerte); });
  assert.equal(tarif(75000, 1).steuer, 5250); assert.equal(tarif(75100, 1).steuer, 5300); });
test('H E 14.1: Vorerwerbe, Mindeststeuer greift', () => {
  const o = erbschaftsteuer({...e, jahr: 2018, verw: 'ehe', wert: 800000, vor: 150000});
  assert.equal(o.brutto, 67500); assert.equal(erbschaftsteuer({...e, verw: 'ehe', wert: 800000}).steuer, 33000); assert.ok(o.steuer >= 33000); });
test('Vorerwerb verbraucht den Freibetrag', () => { const o = erbschaftsteuer({...e, wert: 400000, vor: 400000}); assert.equal(o.vorsteuer, 0); assert.equal(o.pflichtig, 400000); assert.equal(o.steuer, 60000); });
test('§ 14 Abs. 3: höchstens die Hälfte des Erwerbs', () => { const o = erbschaftsteuer({...e, verw: 'andere', wert: 100000, vor: 6000000}); assert.equal(o.grenze, 'max'); assert.equal(o.steuer, 50000); });
test('§ 13d und § 10 Abs. 6a: vermietet, Nießbrauch nur zu 90 % abziehbar', () => {
  const o = erbschaftsteuer({...e, nutzung: 'miete', last: 226920}); assert.equal(o.befreit, 75000); assert.equal(o.last, 204228); assert.equal(o.erwerb, 470772); assert.equal(o.pflichtig, 70700); assert.equal(o.steuer, 4949); });
test('Familienheim', () => {
  const f = x => befreiung({anlass: 'erbfall', verw: 'kind', nutzung: 'selbst', wohnflaeche: 250, ...x});
  assert.equal(f(), .8); assert.equal(f({wohnflaeche: 150}), 1); assert.equal(f({anlass: 'schenkung'}), 0); assert.equal(f({verw: 'enkel'}), 0);
  assert.equal(f({verw: 'ehe'}), 1); assert.equal(f({verw: 'ehe', anlass: 'schenkung'}), 1);
  const o = erbschaftsteuer({...e, anlass: 'erbfall', nutzung: 'selbst', wohnflaeche: 150, schulden: 100000}); assert.equal(o.schulden, 0); assert.equal(o.steuer, 0); });
test('Erbfall: Pauschale nach Jahr, Versorgungsfreibetrag nach Alter und Rente', () => {
  const o = x => erbschaftsteuer({...e, anlass: 'erbfall', ...x});
  assert.equal(o({jahr: 2024}).pausch, 10300); assert.equal(o().pausch, 15000); assert.equal(o({anteil: 50}).pausch, 7500); assert.equal(erbschaftsteuer(e).pausch, 0);
  assert.deepEqual([4, 5, 10, 15, 20, 26, 27, null].map(alter => o({alter}).vers), [52000, 41000, 30700, 20500, 10300, 10300, 0, 0]);
  assert.equal(o({verw: 'ehe', rente: 200000}).vers, 56000); assert.equal(o({verw: 'ehe', rente: 300000}).vers, 0); assert.equal(erbschaftsteuer({...e, alter: 3}).vers, 0); });
test('Eltern: Steuerklasse hängt vom Anlass ab', () => { assert.deepEqual(klasse('eltern', 'erbfall'), [1, 100000]); assert.deepEqual(klasse('eltern', 'schenkung'), [2, 20000]); });
test('Schulden über dem Wert, Kleinbetrag', () => { assert.equal(erbschaftsteuer({...e, schulden: 9e5, vor: 9e5}).steuer, 0); const o = erbschaftsteuer({...e, wert: 400700}); assert.ok(o.klein); assert.equal(o.steuer, 0); });
test('Mehrere Häuser: ein Freibetrag, Befreiung und Schulden je Haus', () => {
  const h = [{wert: 400000, nutzung: 'miete', schulden: 100000}, {wert: 400000, nutzung: 'andere'}], o = erbschaftsteuer({...e, haeuser: h});
  assert.equal(o.haus, 800000); assert.equal(o.befreit, 40000); assert.equal(o.schulden, 90000); assert.equal(o.erwerb, 670000); assert.equal(o.pflichtig, 270000); assert.equal(o.steuer, 29700);
  const eins = {wert: 750000, nutzung: 'miete', last: 226920}; assert.equal(erbschaftsteuer({...e, haeuser: [eins]}).steuer, erbschaftsteuer({...e, ...eins}).steuer); });
