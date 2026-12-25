// Vergleicht die Tabellen in app/js/ mit den Originalen in quellen/. Start: node tests/pruefe_tabellen.mjs (braucht pdftotext)
import {VERHAELTNIS, SAETZE, VERSORGUNG, pauschale} from '../app/js/erbschaftsteuer.js';
import {TAFEL, zeitfaktor} from '../app/js/niessbrauch.js';
import {readFileSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {IDX, VPI, RHK, gnd, WA, WB, MOD, MODS, PARTS, BWK, ZINS, instAnteil} from '../app/js/tabellen.js';
import {vervielfaeltiger} from '../app/js/ertragswert.js';
import {KAUFKRAFT} from '../app/js/zugewinn.js';

const root = new URL('../', import.meta.url), lies = (p, z = 'utf8') => new TextDecoder(z).decode(readFileSync(new URL(p, root)));

const text = s => s.replace(/<br[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\s+/g, ' ').trim();
// Tabellenzeilen als Zellen, colspan wird aufgefüllt
const zeilen = html => [...html.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(r => [...r[0].matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/gi)]
  .flatMap(c => Array(+(c[1].match(/colspan="?(\d+)/i)?.[1] ?? 1)).fill(text(c[2]))));
const zahl = s => +s.replace(/EUR.*/, '').replace(/\s/g, '').replace(',', '.');

// Anlage 24: Regelherstellungskosten und Wägungsanteile
const a24 = zeilen(lies('quellen/bewg/anlage_24.html', 'windows-1252')), rhk = {};
for (const z of a24) if (/^\d+\.\d+$/.test(z[0]) && z.length === 7) rhk[z[0]] = z.slice(2).map(Number);
assert.equal(Object.keys(rhk).length, 91);
assert.deepEqual(RHK, rhk);
const wagung = a24.filter(z => z.length === 7 && /^\d+$/.test(z[6]) && /^[A-ZÄÖÜ]/.test(z[0])).slice(0, 9).map(z => +z[6]);
assert.deepEqual(PARTS.map(p => p[1]), wagung);
assert.equal(wagung.reduce((a, b) => a + b), 100);

// Anlage 25: Wertzahlen
const tab = [];
for (const z of zeilen(lies('quellen/bewg/anlage_25.html', 'windows-1252'))) {
  if (/^[\d ]+ EUR\/m/.test(z[0])) tab.push({b: z.map(zahl), v: [], w: []});
  else if (/^[\d ]+ EUR$/.test(z[0])) { tab.at(-1).v.push(zahl(z[0])); tab.at(-1).w.push(z.slice(1).map(zahl)); }
}
assert.equal(tab.length, 3);
assert.deepEqual(WA, {b: [...tab[0].b, ...tab[1].b], v: tab[0].v, w: tab[0].w.map((r, i) => [...r, ...tab[1].w[i]])});
assert.deepEqual(WB, tab[2]);

// Anlage 22: Gesamtnutzungsdauer, Zuordnung der Gebäudearten aus Anlage 24
const a22 = zeilen(lies('quellen/bewg/anlage_22.html', 'windows-1252'));
const ZU = [[/^([123]\.)/, 'Ein- und Zweifam'], [/^4\./, 'Mietwohn'], [/^5\.1$/, 'Gemischt genutzte'], [/^5\.[23]$/, 'Banken'], [/^6\./, 'Bürogeb'],
  [/^7\./, 'Gemeindezentren'], [/^8\./, 'Kindergärten'], [/^9\./, 'Wohnheime'], [/^10\./, 'Krankenhäuser'], [/^11\./, 'Beherbergung'], [/^12\./, 'Sport-'],
  [/^13\.2$/, 'Kauf-'], [/^13\./, 'Verbrauchermärkte'], [/^14\.1$/, 'Einzelgaragen'], [/^14\./, 'Tief-'], [/^15\./, 'Betriebs-'], [/^16\./, 'Lager-'], [/^17\./, 'Museen'], [/^18\./, 'Reithallen']];
for (const c of Object.keys(RHK)) {
  const name = ZU.find(z => z[0].test(c))[1], z = a22.find(z => z[0].startsWith(name));
  assert.equal(gnd(c), +z[1], `Gesamtnutzungsdauer ${c}`);
}

// BMF-Schreiben: Baupreisindizes und Verbraucherpreisindizes
const pdf = f => execFileSync('pdftotext', ['-layout', new URL(f, root).pathname, '-'], {encoding: 'utf8'});
const schreiben = art => readdirSync(new URL('quellen/bmf/', root)).filter(f => f.includes(art)).map(f => pdf('quellen/bmf/' + f));
const jahr = t => t.match(/Kalenderjahr\s+(\d{4})/)[1], idx = {}, vpi = {};
for (const t of schreiben('baupreisindizes')) idx[jahr(t)] = t.match(/^\s*(\d{3},\d)\s+(\d{3},\d)\s*$/m).slice(1).map(zahl);
assert.deepEqual(IDX, idx);
for (const t of schreiben('bewirtschaftungskosten')) {
  const wert = j => zahl(t.match(new RegExp(`Oktober ${j} \\(2020 = 100\\)\\s+(\\d+,\\d)`))[1]);
  vpi[jahr(t)] = [wert(2001), wert(jahr(t) - 1)];
}
const erlass = pdf('quellen/erlass/2023-03-20-AEBew-JStG-2022.pdf'), wert23 = j => zahl(erlass.match(new RegExp(`Verbraucherpreisindex Deutschland Oktober ${j} \\(2015 = 100\\)\\s+(\\d+,\\d)`))[1]);
vpi[2023] = [wert23(2001), wert23(2022)];
const ohne = Object.keys(VPI).filter(j => !vpi[j]);
for (const j in vpi) assert.deepEqual(VPI[j], vpi[j], `Verbraucherpreisindex ${j}`);

// Ländererlass: verlängerte Restnutzungsdauer und Punkte
const teile = erlass.split('Übliche Gesamtnutzungsdauer von ').slice(1);
assert.deepEqual(teile.map(t => String(parseInt(t))).sort(), Object.keys(MOD));
for (const t of teile) {
  const g = parseInt(t), z = [...t.matchAll(/≥\s*(\d+)\s+(\d+)\s+(\d+)/g)].map(m => m.slice(1).map(Number));
  assert.deepEqual(MOD[g][1].map((x, i) => [MOD[g][0] + 5 * i, x, MOD[g][2][i]]), z, `Restnutzungsdauer ${g}`);
}
const punkte = [...erlass.slice(erlass.indexOf('Dacherneuerung inklusive'), erlass.indexOf('14 bis 16 Punkte:')).matchAll(/ {5,}(\d)\s*$/gm)].map(m => +m[1]);
assert.equal(punkte.length, 8);
assert.deepEqual(MODS.map(m => m[1]).sort(), punkte.sort());

// Anlage 21: Vervielfältiger, jeder Tabellenwert gegen die Formel
let zins, anzahl = 0;
for (const z of zeilen(lies('quellen/bewg/anlage_21.html', 'windows-1252'))) {
  if (/%$/.test(z[0])) zins = z.map(x => zahl(x.replace('%', '')));
  else if (/^\d+$/.test(z[0])) z.slice(1).forEach((x, i) => { assert.equal(vervielfaeltiger(zins[i], +z[0], 2025), zahl(x), `Anlage 21: ${z[0]} Jahre, ${zins[i]} %`); anzahl++; });
}
assert.equal(anzahl, 1900);

// Anlage 23 und § 188: Bewirtschaftungskosten und Zinssätze
const a23 = zeilen(lies('quellen/bewg/anlage_23.html', 'windows-1252')).filter(z => /(Euro|Prozent)/.test(z.at(-1))).map(z => parseInt(z.at(-1)));
assert.deepEqual(a23, [BWK.verwWohnung, BWK.verwPlatz, BWK.instM2, BWK.instPlatz, BWK.ausfallWohnen, BWK.verwGewerbe, instAnteil('6.1'), instAnteil('13.1'), instAnteil('15.1'), 100, BWK.ausfallGewerbe]);
for (const c of Object.keys(RHK)) assert.equal(instAnteil(c), /^13\./.test(c) ? 50 : /^(15|16|18)\./.test(c) ? 30 : 100, c);
const p188 = text(lies('quellen/bewg/par_188.html', 'windows-1252').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)));
assert.deepEqual([...p188.matchAll(/(\d,\d) Prozent für/g)].map(m => zahl(m[1])), [ZINS.miet, ZINS.gemischt50, ZINS.gemischt100, ZINS.geschaeft]);

// § 14 Abs. 1 und Anlage 9a: Vervielfältiger für Nießbrauch und Wohnrecht
for (const j of Object.keys(TAFEL)) {
  const datei = readdirSync('quellen/bmf').find(f => f.endsWith(`lebenslaengliche-nutzung-${j}.pdf`));
  assert.ok(datei, `BMF-Schreiben zur lebenslänglichen Nutzung ${j} fehlt`);
  const t = execFileSync('pdftotext', ['-layout', 'quellen/bmf/' + datei, '-'], {encoding: 'utf8'});
  assert.match(t, new RegExp(`Bewertungsstichtage\\s+ab\\s+(dem\\s+)?1\\. Januar ${j}`));
  const z = [...t.matchAll(/^ *(\d{1,3}) +(\d+,\d\d) +(\d+,\d{3}) +(\d+,\d\d) +(\d+,\d{3})/gm)].map(m => m.slice(1).map(zahl));
  assert.deepEqual(z.map(x => x[0]), [...Array(101).keys()], `Alter ${j}`);
  assert.deepEqual(TAFEL[j], {m: z.map(x => x[2]), w: z.map(x => x[4])}, `Vervielfältiger ${j}`);
}
const a9a = zeilen(lies('quellen/bewg/anlage_9a.html', 'windows-1252')).filter(z => /^\d+$/.test(z[0]) && /^\d+,\d{3}$/.test(z[1]));
assert.equal(a9a.length, 101);
for (const [n, f] of a9a) assert.equal(zeitfaktor(+n), zahl(f), `Anlage 9a: ${n} Jahre`);

// ErbStG: Steuersätze (§ 19), Freibeträge (§ 16), Versorgungsfreibeträge (§ 17), Pauschale (§ 10)
const erb = n => text(lies(`quellen/erbstg/par_${n}.html`, 'windows-1252')), euro = s => +s.replace(/\D/g, '');
const p19 = zeilen(lies('quellen/erbstg/par_19.html', 'windows-1252')).filter(z => z.length === 4 && /^\d+$/.test(z[1])).map(z => z.slice(1).map(Number));
assert.deepEqual(SAETZE.map(z => z.slice(1)), p19);
assert.deepEqual(SAETZE.slice(0, -1).map(z => z[0]), zeilen(lies('quellen/erbstg/par_19.html', 'windows-1252')).filter(z => z.length === 4 && /^\d[\d ]+$/.test(z[0]) && /^\d+$/.test(z[1])).map(z => euro(z[0])));
const f16 = [...erb(16).split('(2)')[0].matchAll(/Höhe von (\d[\d ]+) Euro/g)].map(m => euro(m[1]));
assert.deepEqual(f16, ['ehe', 'kind', 'enkel', 'urenkel', 'geschwister', 'andere'].map(k => VERHAELTNIS[k][2]));
const f17 = [...erb(17).matchAll(/(\d[\d ]{4,}) Euro/g)].map(m => euro(m[1]));
assert.deepEqual(f17, [VERSORGUNG.ehe, ...VERSORGUNG.kind.map(z => z[1])]);
assert.equal(euro(erb(10).match(/insgesamt ein Betrag von ([\d ]+) Euro/)[1]), pauschale(2025));
assert.match(erb('13d'), /mit 90 Prozent ihres Werts/);

// Kaufkrafttabelle für den Zugewinnausgleich
const kk = [...readFileSync('quellen/bmf/2026-02-23-verbraucherpreisindex-zugewinn.txt', 'utf8').matchAll(/^(\d{4}) (\d+,\d)$/gm)].map(m => [m[1], zahl(m[2])]);
assert.equal(kk.length, 68); assert.deepEqual(KAUFKRAFT, Object.fromEntries(kk));

console.log('Alle Tabellen stimmen mit den Quellen überein');
if (ohne.length) console.log('Ohne Original in quellen/, nicht verglichen: Verbraucherpreisindex ' + ohne.join(', '));
