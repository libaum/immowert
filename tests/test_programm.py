"""Prüft das gebaute Programm im echten Fenster: Rechner, Schriften, Texterkennung, Sicherheitsregeln (CSP).
Vorher bauen: cd src-tauri && cargo build --release --features tauri/custom-protocol,selbsttest
Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_programm.py [Pfad zum Programm]"""
import base64, json, os, subprocess, sys, tempfile
from pathlib import Path

ORT = Path(__file__).resolve().parent
PROG = sys.argv[1] if len(sys.argv) > 1 else str(ORT.parent / "src-tauri/target/release/immobilienbewertung")
JS = """if (window === top) { const csp = [], fehler = [];
addEventListener('securitypolicyviolation', e => csp.push(e.violatedDirective + ' ' + e.blockedURI));
addEventListener('error', e => fehler.push(String(e.message))); addEventListener('unhandledrejection', e => fehler.push(String(e.reason)));
addEventListener('load', async () => { const $ = i => document.getElementById(i), r = {}; try {
 await new Promise(r => setTimeout(r, 500)); await document.fonts.ready;
 r.ort = location.origin; r.schriften = [...document.fonts].filter(f => f.status === 'loaded').length;
 r.sachwert = $('big').textContent; location.hash = 'ertragswert'; r.ertragswert = $('e-big').textContent; $('v-b').click(); r.lesen = {};
 window.requestAnimationFrame = () => 0; // wie bei verdecktem Fenster, das Lesen muss trotzdem laufen
 for (const [name, b] of Object.entries(DATEIEN)) { $('bleer').click(); const t = new DataTransfer(), t0 = Date.now();
  t.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], name, {type: name.endsWith('pdf') ? 'application/pdf' : 'image/jpeg'}));
  $('datei').files = t.files; $('datei').dispatchEvent(new Event('change'));
  while (!/abgelesen|zu erkennen|lässt sich/.test($('lage').textContent) && Date.now() - t0 < 40000) await new Promise(r => setTimeout(r, 100));
  const mark = k => /Schlecht lesbar/.test(($('z-' + k) || $('z-' + k.slice(0, 2))).textContent);
  r.lesen[name] = {falsch: Object.keys(SOLL).filter(k => $('b-' + k).value !== SOLL[k]).map(k => ({feld: k, gelesen: $('b-' + k).value, soll: SOLL[k], erkennbar: !$('b-' + k).value || mark(k)})), sek: (Date.now() - t0) / 1000, lage: $('lage').textContent}; }
 $('b-az').value = '12-E-34'; $('bpdf').click(); for (let i = 0; i < 100 && !$('blage').textContent; i++) await new Promise(r => setTimeout(r, 100)); r.bericht = $('blage').textContent;
 } catch (e) { fehler.push(String(e)); } document.title = 'TEST:' + JSON.stringify({...r, csp, fehler}); }); }"""

with tempfile.TemporaryDirectory() as t:
    t = Path(t)
    subprocess.run([sys.executable, str(ORT / "test_scan.py")], env={**os.environ, "NUR_DATEIEN": str(t)}, check=True)
    d = {n: base64.b64encode((t / n).read_bytes()).decode() for n in ("a-digital.pdf", "a-foto.jpg", "b-scan.pdf")}
    (t / "test.js").write_text(f"const DATEIEN={json.dumps(d)},SOLL={(t / 'soll.json').read_text()};\n{JS}", encoding="utf-8")
    if os.environ.get("AUFHEBEN"):
        import shutil
        shutil.copytree(t, os.environ["AUFHEBEN"], dirs_exist_ok=True)
    # Eigener Datenordner, damit gespeicherte Eingaben unberührt bleiben
    env = {**os.environ, "SELBSTTEST": str(t / "test.js"), "SELBSTTEST_ZIEL": str(t), "XDG_DATA_HOME": str(t / "daten"), "XDG_CACHE_HOME": str(t / "cache")}
    p = subprocess.run([PROG], env=env, capture_output=True, text=True, timeout=100)
    pdf = next((x.read_bytes() for x in t.glob("Prüfbericht*.pdf")), b"")
zeile = next((z for z in p.stdout.splitlines() if z.startswith("{")), None)
if not zeile: sys.exit("Kein Ergebnis\n" + p.stdout[-800:] + p.stderr[-800:])
r = json.loads(zeile)
print(json.dumps(r, ensure_ascii=False, indent=1))
# PDFs müssen fehlerfrei sein. Im schiefen, dunklen Foto sind höchstens zwei Lücken erlaubt, aber nie ein falscher Wert ohne Markierung.
lesen_ok = all(not x["falsch"] or n.endswith(".jpg") and len(x["falsch"]) <= 2 and all(f["erkennbar"] for f in x["falsch"]) for n, x in r["lesen"].items())
print("Prüfbericht:", len(pdf), "Bytes")
gut = pdf.startswith(b"%PDF") and r["bericht"].startswith("Gespeichert") and r["schriften"] == 3 and "€" in r["sachwert"] and "€" in r["ertragswert"] and not r["csp"] and not r["fehler"] and len(r["lesen"]) == 3 and lesen_ok
print("Programm in Ordnung" if gut else "FEHLER")
sys.exit(not gut)
