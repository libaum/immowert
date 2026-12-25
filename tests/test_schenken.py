"""Verschenken oder vererben. Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_schenken.py [Bildordner]"""
import os, subprocess, sys, tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=Path(__file__).resolve().parent.parent / "app"))
Thread(target=server.serve_forever, daemon=True).start()
bilder, URL = Path(sys.argv[1]) if len(sys.argv) > 1 else None, f"http://127.0.0.1:{server.server_port}/"

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page(viewport={"width": 1280, "height": 900})
    page.set_default_timeout(8000)
    errors, t = [], page.inner_text
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Direktsprünge vom Einstieg
    page.goto(URL)
    for name, m in (("Vergleichswert", "mv"), ("Sachwert", "mr"), ("Ertragswert", "me")):
        page.click("#v-w"); page.click(f".direkt a:text-is('{name}')"); page.wait_for_selector("#" + m, state="visible")
    page.click("#v-y"); page.wait_for_selector("#my", state="visible")
    assert "weniger" in t("#y-big") and "Beispielwerte" in t("#y-msg") and t("#y-erg").count("133.950 €") >= 3, t("#y-erg")
    page.click("#y-wege summary >> nth=2"); assert "Kapitalwert des Nießbrauchs" in t("#y-w-inhalt")
    if bilder: page.screenshot(path=bilder / "schenken.png", full_page=True)
    with page.expect_download() as d: page.click("#y-pdf")
    pdf = f"{bilder or tmp}/schenken.pdf"; d.value.save_as(pdf)
    text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    for s in ("Verschenken oder vererben?", "133.950", "43.000", "Kapitalwert", "§ 14 Abs. 2 BewG", "Seite 1 von"): assert s in text, s
    for b in (320, 375, 700, 860, 1000):
        page.set_viewport_size({"width": b, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.tabs button')].every(x=>x.scrollWidth<=x.clientWidth+1)"), b
        if bilder and b == 375: page.screenshot(path=bilder / "schenken375.png", full_page=True)
    page.set_viewport_size({"width": 1280, "height": 900})

    # Selbst bewohnt und Kind zieht ein: Vererben reicht
    page.fill("#y-rest", ""); page.select_option("#y-nutzung", "selbst"); page.check("#y-heim"); assert "Wohnfläche" in t("#y-msg")
    page.fill("#y-wohnflaeche", "150"); assert "§ 13 Abs. 1 Nr. 4c" in t("#y-hin") and "weniger" not in t("#y-big"), t("#y-big")
    page.select_option("#y-geber", "2"); assert not page.is_visible("#y-heim") and "zweiten Person" in t("#y-msg")
    page.fill("#y-alter2", "60"); page.select_option("#y-g2", "w"); assert "Hälfte" in t("#y-hin")
    page.fill("#y-alter1", "abc"); assert page.get_attribute("#y-alter1", "aria-invalid") == "true" and t("#y-big") == "– €" and page.is_disabled("#y-pdf")
    page.click("#y-clear"); page.click("#y-clear"); assert page.input_value("#y-alter2") == "60"

    # In einem Fall kommen Wert und Miete aus der Berechnung und bleiben nach dem Neuladen
    page.click("#v-p"); page.click("#pneu"); page.fill("#dn", "Haus"); page.fill("#de", "EG"); page.click("#dform .p")
    page.click("label:has(#w-miet)"); page.click("#w-weiter")
    for k, w in dict(jahr="2026", bau="1983", mieteW="86.400", wohnungen="10", wf="880", gf="1.000", brw="400").items(): page.fill(f"#e-{k}", w)
    wert = t("#e-big"); page.click("#v-y"); assert "Alter" in t("#y-msg") and page.get_attribute("#y-wert", "placeholder") + " €" == wert and page.get_attribute("#y-ertrag", "placeholder") == "86.400"
    page.fill("#y-alter1", "70"); page.select_option("#y-g1", "w"); gross = t("#y-big"); assert "weniger" in gross
    page.reload(); page.wait_for_function("document.getElementById('y-big').textContent.includes('weniger')"); assert t("#y-big") == gross
    x = t("body"); assert not [w for w in ("undefined", "NaN", "[object", "null") if w in x]
    assert not errors, errors
print("Verschenken OK")
