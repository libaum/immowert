// Nießbrauch, §§ 13 bis 16 BewG. Tabellen prüft pruefe_tabellen.mjs. Start: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {niessbrauch, lebensfaktor, zeitfaktor, berichtigung} from '../app/js/niessbrauch.js';
const e = {jahr: 2026, wert: 372000, ertrag: 15000, kosten: 3000, dauer: 'leben', personen: [{alter: 100, g: 'm'}]};

test('Jahreswert mal Vervielfältiger', () => { const o = niessbrauch(e); assert.equal(o.jahreswert, 12000); assert.equal(o.faktor, 1.680); assert.equal(o.kapital, 20160); assert.equal(o.rest, 351840); });
test('§ 16: Jahreswert höchstens Wert ÷ 18,6', () => { const o = niessbrauch({...e, ertrag: 50000}); assert.ok(o.begrenzt); assert.ok(Math.abs(o.jahreswert - 20000) < 1e-9); assert.equal(o.kapital, 33600); });
test('§ 14 Abs. 3: mehrere Berechtigte', () => {
  const p = [{alter: 75, g: 'm'}, {alter: 70, g: 'w'}], m = lebensfaktor(2026, 75, 'm'), w = lebensfaktor(2026, 70, 'w');
  assert.ok(w > m); assert.equal(niessbrauch({...e, personen: p, ende: 'zuletzt'}).faktor, w); assert.equal(niessbrauch({...e, personen: p, ende: 'zuerst'}).faktor, m); });
test('§ 13 Abs. 1: befristet, auch zusammen mit Lebenszeit', () => {
  assert.equal(niessbrauch({...e, dauer: 'zeit', jahre: 10}).faktor, 7.745); assert.equal(niessbrauch({...e, dauer: 'beides', jahre: 10}).faktor, 1.680);
  assert.equal(niessbrauch({...e, dauer: 'beides', jahre: 1}).faktor, 0.974); assert.equal(zeitfaktor(150), 18.6); });
test('Kosten über dem Ertrag ergeben null, nie einen negativen Abzug', () => assert.equal(niessbrauch({...e, kosten: 20000}).kapital, 0));
test('Der Abzug bleibt immer unter dem Wert', () => { for (let a = 0; a <= 100; a++) for (const g of 'mw') assert.ok(niessbrauch({...e, ertrag: 1e9, personen: [{alter: a, g}]}).rest > 0); });
test('§ 14 Abs. 2: Grenzen der Berichtigung', () => assert.deepEqual([30, 31, 50, 60, 65, 70, 75, 80, 85, 90, 91].map(berichtigung), [10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1]));
