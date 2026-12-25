"""Texterkennung mit nachgestellten, frei erfundenen Bescheiden: digitales PDF, gescanntes PDF, schiefes Foto.
Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_scan.py"""
import base64, os, sys, tempfile, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=Path(__file__).resolve().parent.parent / "app"))
threading.Thread(target=server.serve_forever, daemon=True).start()

TEILE = [("Außenwände", 23, "720", "166"), ("Dach", 15, "825", "124"), ("Fenster und Außentüren", 11, "825", "91"),
         ("Innenwände und -türen", 11, "720", "79"), ("Deckenkonstruktion und Treppen", 11, "720", "79"), ("Fußböden", 5, "720", "36"),
         ("Sanitäreinrichtungen", 9, "825", "74"), ("Heizung", 9, "825", "74"), ("Sonstige technische Ausstattung", 6, "650", "39")]
SOLL = {"code": "4.1", "jahr": "2024", "bau": "1978", "gnd": "80", "alter": "46", "rndg": "34", "rndm": "24", "rhk": "762", "bgf": "109",
        "idx": "183,3", "hk": "152.245", "reg": "1,000", "hkr": "152.245", "f": "0,425", "geb": "64.704", "gf": "900", "brw": "300",
        "mz": "140", "mn": "1.000", "boden": "37.800", "vor": "102.504", "wz": "1,500", "wert": "153.756"}
for i, t in enumerate(TEILE):
    SOLL[f"t{i}r"], SOLL[f"t{i}b"] = t[2], t[3]

CSS = "<style>body{font:15px Arial;margin:50px;width:700px;background:#fff}td{padding:3px 6px}td:last-child{text-align:right}table{width:100%}</style>"
def tab(z): return "<table>" + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in z) + "</table>"
A = CSS + "<h2>Berechnung des Grundbesitzwerts im Sachwertverfahren (§§ 189 bis 191 BewG)</h2>" + tab([
    ("Bewertungsstichtag", "15.03.2024"), ("Gebäudeart nach Anlage 24 BewG", "4.1"), ("Jahr der Bezugsfertigkeit", "1978"),
    ("Wirtschaftliche Gesamtnutzungsdauer", "80 Jahre"), ("Alter des Gebäudes am Bewertungsstichtag", "46 Jahre"),
    ("Restnutzungsdauer", "34 Jahre"), ("Mindestens 30 % der Gesamtnutzungsdauer", "24 Jahre")]) + tab(
    [("Bauteil", "Wägungsanteil", "€/m²", "Betrag")] + [(n, f"{p} %", f"{r} €", f"{b} €") for n, p, r, b in TEILE]) + tab([
    ("Regelherstellungskosten je m² Brutto-Grundfläche", "762 €"), ("Brutto-Grundfläche", "109,00 m²"), ("Baupreisindex 2024 (2010 = 100)", "183,3"),
    ("Durchschnittliche Herstellungskosten", "152.245 €"), ("Regionalfaktor", "1,0"), ("Regionalisierte Herstellungskosten", "152.245 €"),
    ("Alterswertminderungsfaktor", "0,425"), ("Gebäudesachwert", "64.704 €"), ("Grundstücksfläche", "900 m²"), ("Bodenrichtwert", "300,00 €/m²"),
    ("Miteigentumsanteil", "140/1.000"), ("Bodenwert", "37.800 €"), ("Vorläufiger Sachwert", "102.504 €"),
    ("Wertzahl nach Anlage 25 BewG", "1,5"), ("Grundbesitzwert", "153.756 €")])
B = CSS + "<style>body{font-family:'Times New Roman',serif;font-size:16px}</style><h3>Anlage zum Bescheid: Ermittlung des Gebäudesachwerts, § 190 BewG</h3>" + tab([
    ("Stichtag: 15.03.2024", "Gebäudeart: 4.1"), ("Baujahr: 1978", "Gesamtnutzungsdauer: 80 Jahre"), ("Alter: 46 Jahre", "Restnutzungsdauer: 34 Jahre")]) + \
    "<p>Mindest-Restnutzungsdauer (30 v. H. der Gesamtnutzungsdauer): 24 Jahre</p>" + tab([(f"{n} ({p} %)", r, b) for n, p, r, b in TEILE]) + \
    "<p>Summe Regelherstellungskosten: 762 €/m²</p><p>Brutto-Grundfläche: 109 m²</p><p>Baupreisindex für 2024: 183,3 %</p>" \
    "<p>Regelherstellungskosten x Brutto-Grundfläche x Baupreisindex / 100<br>= durchschnittliche Herstellungskosten: 152.245 €</p>" \
    "<p>x Regionalfaktor: 1,000</p><p>= regionalisierte Herstellungskosten: 152.245 €</p>" \
    "<p>Alterswertminderungsfaktor (Restnutzungsdauer / Gesamtnutzungsdauer): 0,425</p><p>Gebäudesachwert: 64.704 €</p>" \
    "<p>Grundstücksfläche 900 m², Bodenrichtwert 300 €/m², Miteigentumsanteil 140 / 1.000</p><p>Bodenwert: 37.800 €</p>" \
    "<p>Vorläufiger Sachwert: 102.504 €</p><p>Sachwertfaktor: 1,500</p><p>Festgestellter Grundbesitzwert: 153.756 €</p>"

# Foto nachstellen: leicht gedreht, grauer Verlauf, Rauschen, JPEG
FOTO = """async ([src, grad]) => {const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');
x.fillStyle='#ddd';x.fillRect(0,0,c.width,c.height);x.translate(c.width/2,c.height/2);x.rotate(grad*Math.PI/180);x.drawImage(i,-c.width/2,-c.height/2);x.setTransform(1,0,0,1,0,0);
const g=x.createLinearGradient(0,0,c.width,c.height);g.addColorStop(0,'rgba(0,0,0,.02)');g.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);
const d=x.getImageData(0,0,c.width,c.height);let s=7;for(let k=0;k<d.data.length;k+=4){s=(s*16807)%2147483647;const n=(s%41)-20;for(let q=0;q<3;q++)d.data[k+q]+=n}x.putImageData(d,0,0);return c.toDataURL('image/jpeg',.8).split(',')[1]}"""

nur = sys.argv[1:]
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    maler, fehler = browser.new_page(device_scale_factor=2.5, viewport={"width": 800, "height": 1100}), []
    dateien = {}
    for name, html in (("a", A), ("b", B)):
        maler.set_content(html)
        dateien[f"{name}-digital"] = f"{tmp}/{name}.pdf"
        maler.pdf(path=dateien[f"{name}-digital"], format="A4", scale=.8)
        png = "data:image/png;base64," + base64.b64encode(maler.screenshot(full_page=True)).decode()
        jpg = maler.evaluate(FOTO, [png, .8 if name == "a" else -1.2])
        dateien[f"{name}-foto"] = f"{tmp}/{name}.jpg"
        Path(dateien[f"{name}-foto"]).write_bytes(base64.b64decode(jpg))
        maler.set_content(f"<img style='width:100%' src='{png}'>")
        dateien[f"{name}-scan"] = f"{tmp}/{name}-scan.pdf"
        maler.pdf(path=dateien[f"{name}-scan"], format="A4")

    if os.environ.get("NUR_DATEIEN"):  # für test_programm.py
        import json, shutil
        ziel = Path(os.environ["NUR_DATEIEN"])
        for fall, datei in dateien.items(): shutil.copy(datei, ziel / (fall + Path(datei).suffix))
        (ziel / "soll.json").write_text(json.dumps(SOLL))
        sys.exit()
    seiten = []
    for fall, datei in dateien.items():
        if nur and fall not in nur: continue
        page = browser.new_context().new_page()
        extern = []
        page.on("request", lambda r, e=extern: e.append(r.url) if not r.url.startswith((f"http://127.0.0.1:{server.server_port}/", "blob:", "data:")) else None)
        page.on("pageerror", lambda e, f=fall: fehler.append(f"{f}: {e}"))
        page.goto(f"http://127.0.0.1:{server.server_port}/#bescheid")
        page.set_input_files("#datei", datei)
        seiten.append((fall, page, extern))
    for fall, page, extern in seiten:
        page.wait_for_function("/abgelesen|zu erkennen|lässt sich/.test(document.getElementById('lage').textContent)", timeout=50000)
        ist = {k: page.input_value(f"#b-{k}") for k in SOLL}
        falsch = {k: (ist[k], SOLL[k], "markiert" if "Schlecht lesbar" in page.inner_text(f"#z-{k[:2] if k[0] == 't' else k}" if k not in ("rhk",) else "#z-rhk") else "UNMARKIERT") for k in SOLL if ist[k] != SOLL[k]}
        print(fall, f"{len(SOLL) - len(falsch)}/{len(SOLL)}", page.inner_text("#lage")[:60], falsch or "")
        if falsch: fehler.append(f"{fall}: {falsch}")
        if extern: fehler.append(f"{fall}: Internetzugriff {extern}")
    browser.close()
print("Alle Bescheide richtig abgelesen" if not fehler else f"FEHLER: {len(fehler)}\n" + "\n".join(fehler)[:1500])
sys.exit(bool(fehler))
