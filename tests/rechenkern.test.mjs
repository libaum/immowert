// Start: node --test tests/rechenkern.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {rechne, wertzahl, nutzung} from '../app/js/rechenkern.js';
import {pruefe} from '../app/js/pruefung.js';

const basis = {jahr: 2023, punkte: 0, reg: 1, mz: 1, mn: 1, teile: false, idx2: 166.9};
const nimm = (o, ...k) => k.map(x => o[x]);

test('Ländererlass Rz. 44: Einfamilienhaus mit Garage (ohne Außenanlagen)', () => {
  const o = rechne({...basis, code: '1.01', one: 3, bau: 2009, bgf: 220, idx: 164, gart: 'massiv', gm: 23, gb: 2011, gf: 700, brw: 200});
  assert.deepEqual(nimm(o, 'hk', 'f', 'geb', 'gar', 'boden'), [301268, .825, 248546, 14893, 140000]);
  assert.equal(wertzahl(432368, 200), 1.097);
});
test('Ländererlass Rz. 97: Verbrauchermarkt', () => {
  const o = rechne({...basis, code: '13.1', one: 4, bau: 2015, bgf: 775, idx: 166.9, abj: 2049, gf: 1000, brw: 200, B: true});
  assert.deepEqual(nimm(o, 'hk', 'f', 'geb', 'vor', 'wz', 'wert'), [1125323, .733, 824861, 1024861, .82, 840386]);
});
test('Ländererlass Rz. 64: Wertzahl mit Kreuzinterpolation', () => assert.equal(wertzahl(70000, 400), 1.653));
test('Garage rechnet mit eigenem Baupreisindex', () => {
  const e = {...basis, code: '1.01', one: 3, bau: 2023, bgf: 100, idx: 200, gart: 'massiv', gm: 20, gf: 100, brw: 100};
  assert.equal(rechne({...e, idx2: 210}).gar, 20370);
  assert.equal(rechne({...e, idx2: 210}).geb, rechne({...e, idx2: 200}).geb);
});
test('Mindestrestnutzungsdauer 30 %', () => assert.equal(nutzung(2023, 1960, 0).rnd, 24));

// Frei erfunden, aufgebaut wie ein Bescheid des Finanzamts
const BESCHEID = {code: '4.2', jahr: 2024, bau: 1974, gnd: 80, alter: 50, rndg: 30, rndm: 24, rnd: 30, rhk: 709, bgf: 124, idx: 177.9, hk: 156402, reg: 1, hkr: 156402};
[[665, 153], [765, 115], [665, 73], [765, 84], [665, 73], [665, 33], [765, 69], [765, 69], [665, 40]].forEach(([r, b], i) => { BESCHEID[`t${i}r`] = r; BESCHEID[`t${i}b`] = b; });
test('Richtiger Bescheid stimmt in allen Zeilen', () => {
  for (const [k, z] of Object.entries(pruefe(BESCHEID).o)) assert.equal(z.st, 'ok', k);
});
test('Falscher Baupreisindex fällt auf', () => assert.equal(pruefe({...BESCHEID, idx: 183.3}).o.idx.st, 'ab'));
