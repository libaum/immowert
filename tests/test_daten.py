"""Bleiben gespeicherte Fälle erhalten, auch über ein Update hinweg? Braucht das Programm mit Selbsttest (siehe test_programm.py).
Start: python tests/test_daten.py PROGRAMM anlegen   (legt einen Fall an und beendet sofort)
       python tests/test_daten.py PROGRAMM pruefen   (neuer Start, Fall muss noch da sein)
Unter Linux vorher XDG_DATA_HOME auf einen Testordner setzen, sonst landet der Fall in den eigenen Daten."""
import json, os, subprocess, sys, tempfile
from pathlib import Path

PROG, MODUS = sys.argv[1], sys.argv[2]
if sys.platform != "win32" and "XDG_DATA_HOME" not in os.environ: sys.exit("XDG_DATA_HOME fehlt")
JS = """if (window === top) addEventListener('load', async () => { const $ = i => document.getElementById(i), w = ms => new Promise(r => setTimeout(r, ms)); let r; try { await w(500);
 if (MODUS === 'anlegen') { $('wf').value = '77'; $('wf').dispatchEvent(new Event('input', {bubbles: true})); $('fallneu').click(); $('dn').value = 'Updatetest'; $('de').value = 'Wohnung 1'; $('dform').requestSubmit(); await w(50); }
 r = {fall: $('fall').textContent, flaeche: $('wf').value, wert: $('big').textContent};
 } catch (e) { r = {fehler: String(e)}; } document.title = 'TEST:' + JSON.stringify(r); });"""
with tempfile.TemporaryDirectory() as t:
    f = Path(t) / "test.js"
    f.write_text(f"const MODUS={json.dumps(MODUS)};\n{JS}", encoding="utf-8")
    p = subprocess.run([PROG], env={**os.environ, "SELBSTTEST": str(f)}, capture_output=True, text=True, timeout=60)
r = json.loads(next((z for z in p.stdout.splitlines() if z.startswith("{")), "{}"))
gut = "Wohnung 1 · Updatetest" in r.get("fall", "") and r.get("flaeche") == "77" and "€" in r.get("wert", "") and "–" not in r["wert"]
print(MODUS, r, "in Ordnung" if gut else "FEHLER " + p.stderr[-500:])
sys.exit(not gut)
