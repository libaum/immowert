// Zugewinnausgleich mit den amtlichen Beispielen (Ländererlass 13.09.2021, H E 5.1 ErbStH). Start: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {zugewinn, kaufkraft} from '../app/js/zugewinn.js';
import {erbschaftsteuer} from '../app/js/erbschaftsteuer.js';
const z = (gewinnTot, gewinnEhe, steuerwert, x = {}) => zugewinn({jahr: 2021, heirat: 2021, erblasser: {anfang: steuerwert - gewinnTot}, ehe: {ende: gewinnEhe}, steuerwert, ...x});

test('Erlass Beispiel 1: Familienheim mit Schulden, 43.500 € steuerpflichtig', () => {
  const e = {jahr: 2021, anlass: 'erbfall', verw: 'ehe', anteil: 100, weiteres: 900000, rente: 300000, haeuser: [{name: 'Haus', wert: 600000, nutzung: 'selbst', flaeche: 100, schulden: 200000}]}, o = erbschaftsteuer(e);
  assert.equal(o.erwerb, 889700);
  const a = z(1200000, 200000, 1300000, {befreit: o.befreit, gekuerzt: 200000 - o.schulden});
  assert.equal(a.forderung, 500000); assert.equal(a.rest, 900000); assert.equal(a.steuerfrei, 346154);
  assert.equal(erbschaftsteuer({...e, zugewinn: a.steuerfrei}).pflichtig, 43500);
  const v = erbschaftsteuer({...e, haeuser: [{...e.haeuser[0], nutzung: 'andere'}], zugewinn: z(1200000, 200000, 1300000).steuerfrei}); assert.equal(v.pflichtig, 289700); }); // Beispiel 3
test('Erlass Beispiel 2: nur Befreiungen des Ehepartners kürzen, 406.000 €', () => assert.equal(z(2000000, 840000, 2000000, {befreit: 600000}).steuerfrei, 406000));
test('H E 5.1 (5): halber Unterschied, 750.000 €', () => { const o = zugewinn({jahr: 2018, heirat: 2018, erblasser: {anfang: 2500000}, ehe: {anfang: 150000, ende: 850000}, steuerwert: 4700000}); assert.equal(o.a.gewinn, 2200000); assert.equal(o.b.gewinn, 700000); assert.equal(o.steuerfrei, 750000); });
test('Marktwert über Steuerwert: höchstens der Anteil nach Steuerwerten', () => { const o = zugewinn({jahr: 2025, heirat: 2025, erblasser: {}, ehe: {ende: 0}, steuerwert: 600000, markt: 1000000}); assert.equal(o.forderung, 500000); assert.equal(o.steuerfrei, 300000); });
test('Kaufkraft, geerbtes Vermögen und Grenzen', () => {
  assert.equal(Math.round(kaufkraft(100000, 1995, 2025)), 171690); assert.equal(kaufkraft(100, 1950, 2030), 100 * 121.9 / 22);
  const o = zugewinn({jahr: 2025, heirat: 1995, erblasser: {anfang: 100000, erbe: 50000, erbeJahr: 2015}, ehe: {ende: 0}, steuerwert: 500000}); assert.equal(o.a.erbe, Math.round(50000 * 121.9 / 94.5)); assert.equal(o.a.gewinn, 500000 - 171690 - o.a.erbe);
  assert.equal(z(100000, 300000, 100000).steuerfrei, 0); assert.equal(zugewinn({jahr: 2025, heirat: 2025, erblasser: {}, ehe: {ende: 0}, steuerwert: -5}).steuerfrei, 0); });
