// Start: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {ertragswert, saetze, vervielfaeltiger, zinssatz} from '../app/js/ertragswert.js';
import {VPI} from '../app/js/tabellen.js';

const leer = {punkte: 0, abj: null, mieteW: 0, wohnungen: 0, wf: 0, platzW: 0, mieteG: 0, nf: 0, platzG: 0, frei: 0, zins: null, vpi: VPI[2023]};
const MFH = {...leer, art: 'miet', jahr: 2023, bau: 1983, mieteW: 86400, wohnungen: 10, wf: 900, platzW: 10, gf: 1000, brw: 400};
const nimm = (o, ...k) => k.map(x => o[x]);

test('Ländererlass Rz. 34: indizierte Sätze 2023', () =>
  assert.deepEqual(saetze(VPI[2023]), {verwWohnung: 344, verwPlatz: 45, instM2: 13.5, instPlatz: 102}));
test('Ländererlass Rz. 17: Mehrfamilienhaus', () =>
  assert.deepEqual(nimm(ertragswert(MFH), 'bwk', 'rein', 'verz', 'gre', 'rnd', 'v', 'geb', 'wert'), [18788, 67612, 14000, 53612, 40, 21.36, 1145152, 1545152]));
test('Ländererlass Rz. 38: Bewirtschaftungskosten mit Gewerbeeinheit', () => {
  const o = ertragswert({...MFH, mieteW: 67200, wf: 800, mieteG: 8400, nf: 100, platzG: 1});
  assert.deepEqual(nimm(o, 'verw', 'inst', 'ausfall', 'bwk'), [3440 + 450 + 252, 10800 + 1350 + 1122, 1344 + 336, 19094]);
});
test('Vervielfältiger: bis 2024 zwei, ab 2025 vier Nachkommastellen (§ 265 Abs. 16)', () => {
  assert.equal(vervielfaeltiger(3.5, 40, 2024), 21.36);
  assert.equal(vervielfaeltiger(3.5, 40, 2025), 21.3551);
  assert.equal(vervielfaeltiger(6, 26, 2023), 13); // Ländererlass Rz. 97
  assert.equal(vervielfaeltiger(0, 40, 2025), 40);
});
test('Zinssatz richtet sich nach Grundstücksart und Gewerbeanteil (§ 188 Abs. 2)', () => {
  assert.deepEqual([zinssatz('miet', .1), zinssatz('gemischt', .5), zinssatz('gemischt', .51), zinssatz('geschaeft', 1)], [3.5, 4.5, 5, 6]);
  assert.equal(ertragswert({...MFH, zins: 2.8}).zins, 2.8);
});
test('Mindestens der Bodenwert (§ 184 Abs. 3)', () => {
  const o = ertragswert({...MFH, mieteW: 10000});
  assert.deepEqual(nimm(o, 'gre', 'geb', 'wert'), [0, 0, 400000]);
});
test('Selbständig nutzbare Teilfläche wird nicht verzinst (§ 185 Abs. 2 Satz 3)', () => {
  const o = ertragswert({...MFH, frei: 400});
  assert.deepEqual(nimm(o, 'boden', 'verz'), [400000, 8400]);
});
test('Gewerbe: Nutzungsdauer und Instandhaltung nach Gebäudeart', () => {
  const o = ertragswert({...leer, art: 'geschaeft', code: '13.1', jahr: 2023, bau: 2010, mieteG: 100000, nf: 1000, gf: 2000, brw: 100});
  assert.deepEqual(nimm(o, 'G', 'rnd', 'zins', 'verw', 'inst', 'ausfall'), [30, 17, 6, 3000, 6750, 4000]);
});
