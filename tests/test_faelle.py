"""Projekte, Detailansicht, Sicherung und PDF-Bericht in der Oberfläche (braucht pdftotext).
Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_faelle.py [Ordner für Bilder]"""
import json, os, subprocess, sys, tempfile, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=Path(__file__).resolve().parent.parent / "app"))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL, bilder = f"http://127.0.0.1:{server.server_port}/", sys.argv[1] if len(sys.argv) > 1 else None

# Erfundener Bescheid mit falschem Baupreisindex (183,3 statt 177,9)
BESCHEID = {"code": "4.1", "jahr": "2024", "bau": "1978", "gnd": "80", "alter": "46", "rndg": "34", "rndm": "24", "rhk": "762", "bgf": "109", "idx": "183,3",
            "hk": "152.245", "reg": "1,000", "hkr": "152.245", "f": "0,425", "geb": "64.704", "gf": "900", "brw": "300", "mz": "140", "mn": "1.000",
            "boden": "37.800", "vor": "102.504", "wz": "1,500", "wert": "153.756"}
for i, (r, b) in enumerate([(720, 166), (825, 124), (825, 91), (720, 79), (720, 79), (720, 36), (825, 74), (825, 74), (650, 39)]):
    BESCHEID[f"t{i}r"], BESCHEID[f"t{i}b"] = str(r), str(b)
ERTRAG = {"jahr": "2026", "bau": "1983", "mieteW": "86.400", "wohnungen": "10", "wf": "880", "gf": "1.000", "brw": "400"}

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1100, "height": 900})
    page.set_default_timeout(8000)
    fehler = []
    page.on("pageerror", lambda e: fehler.append(str(e)))
    _bild = lambda n: bilder and page.screenshot(path=f"{bilder}/{n}.png", full_page=True)
    def bild(n):  # auf jeder gezeigten Seite nach Textresten suchen
        for rest in ('null', 'undefined', 'NaN', '[object'): assert rest not in page.inner_text('body').split(), (n, rest)
        _bild(n)
    t, v = page.inner_text, page.input_value
    page.goto(URL + "#rechner")

    # Freie Eingaben sichern
    page.fill("#wf", "80")
    frei = t("#big")
    page.click("#fallneu")
    page.fill("#dn", "Haus Lindenweg <b>7</b>"); page.fill("#de", "Wohnung 1"); page.click("#dform .p")
    assert t("#fall") == "Wohnung 1 · Haus Lindenweg <b>7</b>" and t("#big") == frei

    # Weitere Einheit übernimmt Grundstück und Baujahr, nicht Fläche und Anteil
    page.click("#v-p"); page.click(".pz"); page.click("text=Wohnung hinzufügen"); page.fill("#de", "Wohnung 2"); page.click("#dform .p")
    page.wait_for_selector("#mr", state="visible")
    ist = [v(x) for x in ("#gf", "#bau", "#wf", "#mz")]
    assert ist == ["800", "1995", "", ""], ist
    assert "Es fehlt noch" in t("#msg")
    page.fill("#wf", "60"); page.fill("#mz", "90")
    zwei = t("#big")
    page.click("#v-b")
    assert not page.is_visible("#bdemo")  # Beispiel würde echte Zahlen überschreiben
    page.click("#rechnung summary")
    for k, x in BESCHEID.items(): page.fill(f"#b-{k}", x)
    page.fill("#b-az", "12 E 34")

    # Neustart: alles noch da, Einheiten bleiben getrennt
    page.reload()
    assert "Wohnung 2" in t("#fall") and "€ zu hoch" in t("#urteil") and v("#b-az") == "12 E 34"
    page.click("#v-p"); summe = t(".pz strong"); assert "1 Haus, 2 Einheiten" in t(".pz") and "1 Bescheid weicht ab" in t(".pz"); bild("faelle")
    page.click(".pz"); assert frei in t("#xhaus") and zwei in t("#xhaus") and "zusammen " + summe in t("#xproj")
    page.click("#xhaus .pr summary"); bild("projekt")
    page.click("[aria-label='Wohnung 1: Details']"); page.wait_for_selector("#md", state="visible")
    assert t("#dname") == "Wohnung 1" and t("#dwert") == frei and "80 m²" in t(".eck") and "Noch kein Bescheid" in t("#dinhalt")
    page.click("#dpfad"); page.click("[aria-label='Wohnung 2: Details']"); page.wait_for_function("document.getElementById('dname').textContent==='Wohnung 2'")
    assert t("#dwert") == zwei  and "Baupreisindex" in t("#dinhalt") and "Bodenwert" not in t("#dinhalt"); bild("details"); page.click("#dteile [data-t=w]"); assert "Bodenwert" in t("#dinhalt") and not page.is_visible(".eck"); page.click("#dteile [data-t=u]")

    # Prüfbericht
    with page.expect_download() as d: page.click("text=Prüfbericht als PDF")
    pdf = f"{bilder or tmp}/bericht.pdf"; d.value.save_as(pdf)
    text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    for s in ("Prüfbericht zum Grundbesitzwert", "12 E 34", "zu hoch", "1 weicht ab", "Abweichungen von den eigenen Angaben", "177,9", "183,3", "Rechenweg nach Gesetz", "§ 190 Abs. 3", "Einspruch", "Seite 1 von", "Außenwände"):
        assert s in text, s
    assert "?" not in text.replace("Stufen mit dem Zustand am Stichtag überein?", ""), [z for z in text.splitlines() if "?" in z]

    # Ertragswert in eigener Einheit
    page.click("#v-p"); page.click(".pz"); page.click("text=Wohnung hinzufügen"); page.select_option("#dv", ""); page.fill("#de", "Laden"); page.click("#dform .p")
    page.evaluate("location.hash='ertragswert'"); page.wait_for_selector("#me", state="visible"); assert v("#e-gf") == ""
    for k, x in ERTRAG.items(): page.fill(f"#e-{k}", x)
    page.click("#fall a >> nth=1"); page.click("[aria-label='Laden: Details']"); page.wait_for_selector("#md", state="visible")
    assert "Ertragswertverfahren" in t("#dproj") and "Jahresmiete" in t(".eck")

    # Nießbrauch: Abzug, Begrenzung nach § 16, bleibt nach Neustart erhalten
    page.click("#dteile [data-t=n]"); assert not page.is_visible("#n-innen") and not page.is_visible(".eck"); page.select_option("#n-recht", "niess")
    assert "Es fehlt noch: Jahresmiete, Alter" in t("#n-msg") and "86.400" in t("#n-h-ertrag")
    page.fill("#n-ertrag", "30.000"); page.fill("#n-wert", "372.000"); page.fill("#n-alter1", "100"); page.select_option("#n-g1", "m")
    assert "20.000 €" in t("#n-ergebnis") and "33.600 €" in t("#n-ergebnis") and "338.400 €" in t("#n-ergebnis"), t("#n-ergebnis")
    page.reload(); assert "338.400 €" in t("#n-ergebnis"); bild("niessbrauch")
    page.select_option("#n-zahl", "2"); assert "Alter der zweiten Person" in t("#n-msg")
    page.fill("#n-alter2", "70"); page.select_option("#n-g2", "w"); assert "Frau, 70 Jahre, höherer" in t("#n-ergebnis")
    page.select_option("#n-dauer", "zeit"); page.fill("#n-jahre", "10"); assert "7,745" in t("#n-ergebnis") and not page.is_visible("#n-alter1")
    page.fill("#n-jahre", "x"); assert "nur Zahlen" in t("#n-msg") and t("#n-ergebnis") == ""
    page.fill("#n-jahre", "10"); page.set_viewport_size({"width": 375, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"); bild("niessbrauch-mobil"); page.set_viewport_size({"width": 1100, "height": 900})

    # Steuer: übernimmt Wert und Nießbrauch, reagiert auf Änderungen, bleibt gespeichert
    page.select_option("#n-recht", ""); page.fill("#n-wert", "750.000"); page.click("#dteile [data-t=t]"); assert "Es fehlt noch: Verhältnis" in t("#t-msg")
    page.select_option("#t-verw", "kind"); page.select_option("#t-nutzung", "miete"); s = t("#t-ergebnis")
    assert "− 75.000 €" in s and "675.000 €" in s and "30.250 €" in s and "Schenkungsteuer" in s, s  # 275.000 × 11 %
    page.click("#dteile [data-t=n]"); page.select_option("#n-recht", "niess"); page.fill("#n-jahre", "x"); page.click("#dteile [data-t=t]"); assert "fehlen noch Angaben" in t("#t-msg") and t("#t-ergebnis") == ""
    page.click("#dteile [data-t=n]"); page.fill("#n-jahre", "10"); page.click("#dteile [data-t=t]"); s = t("#t-ergebnis"); assert "− 209.115 €" in s and "Ohne Nießbrauch wären es 30.250 €" in s, s  # 30.000 × 7,745 × 90 %
    page.reload(); assert t("#t-ergebnis") == s; bild("steuer")
    page.select_option("#t-nutzung", "selbst"); assert "nur für Ehepartner" in t("#t-ergebnis"); page.select_option("#t-verw", "ehe"); assert "100 % steuerfrei" in t("#t-ergebnis")
    page.fill("#t-anteil", "120"); assert "zwischen 0 und 100" in t("#t-msg"); page.fill("#t-anteil", "50"); assert "50 % von 750.000 €" in t("#t-ergebnis")
    page.set_viewport_size({"width": 375, "height": 800}); assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"); bild("steuer-mobil"); page.set_viewport_size({"width": 1100, "height": 900})

    # Erbfolge: Anteile und Steuer je Person, Enkel, Testament mit Pflichtteil
    page.click("#dpfad"); page.click("#xteile [data-h=erbschaft]"); page.wait_for_selector("#f-form", state="visible"); assert not page.is_visible("#xhaus"); assert "Familienstand" in t("#f-lage") and not page.is_visible("#f-innen") and "3 Einheiten" in t("#xproj")
    page.select_option("#f-stand", "zugewinn"); page.click("#f-kinder-neu"); page.keyboard.type("Anna <i>")
    page.click("#f-kinder-neu"); page.keyboard.type("Ben"); page.fill("#f-weiteres", "1.250.000"); s = t("#f-ergebnis")
    assert all(n in s for n in ("Wohnung 1", "Wohnung 2", "Laden")) and frei in s and zwei in s, s  # alle Einheiten des Projekts
    assert t("#f-gesamt") in s and "Nachlass" in t("#f-lage"); bild("haeuser")
    for n in ("Wohnung 1", "Wohnung 2"): page.click(f"[aria-label='{n} aus dem Nachlass nehmen']")
    s = t("#f-ergebnis"); assert "Wohnung" not in s
    assert "1/2 · 50 %" in s and "1/4 · 25 %" in s and "Anna <i>" in s and "2.000.000 €" in s and "1.000.000 €" in s, s
    # Zugewinnausgleich: 2.000.000 Nachlass, Ehepartner 400.000, halber Unterschied 800.000
    steuer = t("#f-gesamt"); assert "Zugewinnausgleich fehlt noch" in s; page.fill("#f-uend", "400.000"); assert "Jahr der Heirat" in t("#f-ergebnis") and t("#f-gesamt") == steuer
    page.fill("#f-heirat", "95"); assert "vierstellig" in t("#f-msg"); page.fill("#f-heirat", "1995"); s = t("#f-ergebnis"); assert "800.000 € steuerfrei" in s and t("#f-gesamt") != steuer, s
    page.click("#f-ergebnis button:has-text('Ehepartner')"); w = t(".weg"); assert "So entsteht der Zugewinnausgleich" in w and "− 800.000 €" in w and "1.600.000" not in w, w
    page.fill("#f-aanf", "100.000"); assert "− 171.690 €" in t(".weg"); page.fill("#f-markt", "2.500.000"); assert "Satz 5" in t(".weg"); page.reload(); assert v("#f-heirat") == "1995" and v("#f-markt") == "2.500.000"
    page.click("#f-ergebnis button:has-text('Ehepartner')"); bild("zugewinn")
    page.select_option("#f-stand", "trennung"); assert not page.is_visible("#f-zugewinn") and "Zugewinnausgleich" not in t("#f-ergebnis"); page.select_option("#f-stand", "zugewinn")
    for k in ("uend", "heirat", "aanf", "markt"): page.fill(f"#f-{k}", "")
    assert t("#f-gesamt") == steuer; page.click("#f-ergebnis button:has-text('Ehepartner')")
    page.click("#f-ergebnis button:has-text('Anna')"); w = t(".weg"); assert "Rechenweg: Anna <i>" in w and "− 400.000 €" in w and "10.582 €" in w, w
    page.fill("#f-kinder-k1-FrühereSchenkungen", "400.000"); w = t(".weg"); assert "+ 400.000 €" in w and "74.430 €" in w, w  # (500.000 − 3.750 Pauschale), abgerundet 496.200 × 15 %
    page.fill("#f-kinder-k1-FrühereSchenkungen", ""); page.select_option("[id^=f-h-nutzung]", "k1"); assert "Wohnfläche" in t("#f-msg")
    page.fill("[id^=f-h-wohnflaeche]", "250"); w = t(".weg"); assert "80 % steuerfrei" in w and "− 150.000 €" in w, w
    page.select_option("[id^=f-h-nutzung]", "ehe"); page.click("#f-ergebnis button:has-text('Ehepartner')"); w = t(".weg"); assert "100 % steuerfrei" in w and "256.000 €" in w, w
    bild("rechenweg"); page.click("#f-ergebnis button:has-text('Ehepartner')"); assert t(".weg") == ""; page.select_option("[id^=f-h-nutzung]", "andere")
    page.select_option("[id^=f-h-besitz]", "haelfte"); s = t("#f-ergebnis")  # Nachlass 375.000 + 1.250.000
    assert "50 % von 750.000 €" in s and "1.625.000 €" in s and "812.500 €" in s and "Ehepartner 75 %, Anna <i> 12,5 %, Ben 12,5 %" in s, s
    page.select_option("[id^=f-h-besitz]", "anteil"); assert "Anteil der verstorbenen Person" in t("#f-msg"); page.fill("[id^=f-h-eigen]", "30"); assert "30 % von 750.000 €" in t("#f-ergebnis")
    page.select_option("[id^=f-h-besitz]", "haelfte"); page.evaluate("scrollTo(0,0)"); bild("haelfte"); page.select_option("#f-haus-neu", label="Wohnung 1"); s = t("#f-ergebnis"); assert frei in s and "Laden danach" in s, s
    page.select_option("#f-haus-neu", label="Wohnung 2"); page.locator("[id^=f-h-schulden]").nth(1).fill("10.000"); assert "− 10.000 €" in t("#f-ergebnis")
    page.reload(); assert "− 10.000 €" in t("#f-ergebnis") and page.locator(".hz").count() == 3  # Auswahl übersteht den Neustart
    for n in ("Wohnung 1", "Wohnung 2"): page.click(f"[aria-label='{n} aus dem Nachlass nehmen']")
    page.select_option("[id^=f-h-besitz]", "allein"); assert "2.000.000 €" in t("#f-ergebnis")
    page.select_option("#f-kinder-k2-Status", "0"); page.fill("#f-kinder-k2-EigeneKinder", "2"); s = t("#f-ergebnis")
    assert "Kind 2 von Ben" in s and "1/8 · 12,5 %" in s and not page.is_visible("#f-zweite"), s
    bild("erbfolge")
    page.select_option("#f-regel", "testament"); page.fill("#f-a-ehe", "60"); assert "zusammen 60 %" in t("#f-msg")
    page.fill("#f-a-andere", "40"); s = t("#f-ergebnis"); assert "Unter dem Pflichtteil: Anna" in s and "250.000 €" in s and "Laut Testament" in s, s
    page.reload(); assert t("#f-ergebnis") == s and v("#f-a-ehe") == "60"; bild("testament")
    page.set_viewport_size({"width": 375, "height": 800}); assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"); bild("erbfolge-mobil"); page.set_viewport_size({"width": 1100, "height": 900})
    page.select_option("#f-regel", "gesetz"); page.click("[aria-label='Ben entfernen']"); page.click("[aria-label='Anna <i> entfernen']")
    page.select_option("#f-eltern", "1"); page.click("#f-geschwister-neu"); s = t("#f-ergebnis"); assert "3/4 · 75 %" in s and "Bruder oder Schwester" in s, s
    page.select_option("#f-stand", "ledig"); page.select_option("#f-eltern", "0"); page.click("[aria-label='Geschwister 1 entfernen']"); assert "entferntere Verwandte" in t("#f-msg")

    # Löschen, Rückgängig, Sicherung hin und zurück
    page.click("[aria-label='Berechnung ansehen: Laden']"); page.wait_for_selector("#md", state="visible"); page.click("#fallzu"); page.wait_for_selector("#xhaus", state="visible")  # Schließen führt zum Projekt
    page.click("[aria-label='Laden: Details']"); page.click("text=Einheit verwalten"); page.click("[aria-label='Laden löschen']"); assert t("#fall") == "Nicht gespeichert" and "Laden" not in t("#xhaus")
    page.click("#xundo"); assert "Laden" in t("#fall") and "Laden" in t("#xhaus"); page.click("#v-p")
    with page.expect_download() as d: page.click("#psichern")
    d.value.save_as(f"{tmp}/s.json"); E = json.loads(Path(f"{tmp}/s.json").read_text())["projekte"][0]["einheiten"]; assert len(E) == 3 and E[2]["n"]["jahre"] == "10" and E[2]["t"]["anteil"] == "50"
    page.set_input_files("#pladen", f"{tmp}/s.json"); page.wait_for_function("document.querySelectorAll('#projekte .pr').length===2")
    Path(f"{tmp}/x.json").write_text("{}"); page.set_input_files("#pladen", f"{tmp}/x.json"); page.wait_for_function("/keine Sicherung/.test(document.getElementById('ptext').textContent)")

    # Schließen führt zurück zum freien Rechnen mit Beispielwerten
    page.click("#fallzu"); page.evaluate("location.hash='rechner'"); page.wait_for_selector("#mr", state="visible"); assert t("#big") == "257.258 €"
    page.set_viewport_size({"width": 375, "height": 800})
    for h in ("faelle", "rechner", "bescheid"):
        page.goto(URL + "#" + h); assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), h
    page.goto(URL + "#faelle"); bild("mobil")
    assert not fehler, fehler
print("Alle Tests bestanden")
