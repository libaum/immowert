"""Bescheid mit eigenen Angaben vergleichen. Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_bescheid.py [Bildordner]"""
import os, sys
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
euro = lambda s: int("".join(c for c in s if c.isdigit()))

with sync_playwright() as p:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page(viewport={"width": 1280, "height": 900})
    page.set_default_timeout(8000)
    errors, t = [], page.inner_text
    page.on("pageerror", lambda e: errors.append(str(e)))
    bild = lambda n: bilder and page.screenshot(path=bilder / f"{n}.png", full_page=True)
    page.goto(URL + "#bescheid"); page.wait_for_selector("#mb", state="visible")
    assert t("#urteil") == "Noch kein Bescheid" and not page.is_visible("#achtung"); bild("bescheid-leer")

    # Beispiel: drei eigene Angaben, größte Auswirkung zuerst
    page.click("#bdemo"); bild("bescheid")
    werte = [euro(x) for x in page.locator("#abw td:nth-child(2)").all_inner_texts()]
    assert len(werte) == 3 and werte == sorted(werte, reverse=True) and "zu hoch" in t("#urteil"), t("#abw")
    assert "64 bei dir" in t("#abw") and "Senkt den Wert" in t("#z-wf") and not page.is_visible("#c-bgf")
    for b in (320, 375, 700, 860, 1000):
        page.set_viewport_size({"width": b, "height": 800}); assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), b
        if b == 375: bild("bescheid375")
    page.set_viewport_size({"width": 1280, "height": 900})
    hoch = euro(t("#urteil"))

    # Gleiche Angabe verschwindet aus der Liste, höhere warnt, falsche Eingabe rechnet nicht mit
    page.fill("#c-wf", "70"); assert page.locator("#abw tr").count() == 2 and t("#z-wf .st") == "Gleich" and euro(t("#urteil")) < hoch
    page.fill("#c-wf", "95"); assert page.is_visible("#achtung") and "zu niedrig" in t("#urteil")
    page.fill("#c-wf", "abc"); assert page.get_attribute("#c-wf", "aria-invalid") == "true" and page.locator("#abw tr").count() == 2
    page.fill("#c-wf", "64"); page.reload(); page.wait_for_selector("#mb", state="visible"); assert euro(t("#urteil")) == hoch
    page.click("#bleer"); assert t("#urteil") == "Noch kein Bescheid" and page.input_value("#c-wf") == ""

    # In einem Fall kommen die Angaben aus „Bewerten“
    page.click("#v-p"); page.click("#pneu"); page.fill("#dn", "Haus"); page.fill("#de", "EG"); page.click("#dform .p")
    page.click("label:has(#w-etw)"); page.click("label:has(#w-nein)"); page.click("#w-weiter")
    for k, w in dict(jahr="2024", bau="1978", wf="64", gf="900", brw="300", mz="140", mn="1.000").items(): page.fill(f"#{k}", w)
    page.click("#v-b")
    for k, w in dict(code="4.2", jahr="2024", bau="1978", wf="70", bgf="109", gf="900", brw="300", mz="140", mn="1.000", rhk="859").items(): page.fill(f"#b-{k}", w)
    assert "Bewerten" in t("#chin") and "zu hoch" in t("#urteil") and "Wohnfläche" in t("#abw"), t("#urteil") + t("#utext")
    assert page.get_attribute("#c-wf", "placeholder") == "64" and t("#z-gf .st") == "Gleich"
    page.fill("#c-wf", "70"); assert "Keine Abweichung" in t("#urteil"), t("#abw")
    page.fill("#c-wf", ""); page.fill("#b-jahr", "2025"); assert "Stichtag 2024" in t("#chin") and "Jetzt deine Angaben" in t("#urteil"); page.fill("#b-jahr", "2024")
    page.click("#v-p"); assert "weicht ab" in t("#projekte"); page.click(".pz"); assert "zu hoch" in t("#xhaus")

    # Vergleichswert wird gegenübergestellt
    page.click("#v-b"); page.fill("#b-wert", "200.000"); page.evaluate("location.hash='vergleichswert'"); page.wait_for_selector("#mv", state="visible")
    for k, w in dict(jahr="2024", wf="64", fakw="2.500").items(): page.fill(f"#g-{k}", w)
    page.click("#v-b"); assert "40.000 € weniger" in t("#vhin") and "Endwert passt nicht" in t("#abw") and page.get_attribute("#c-bau", "placeholder") == "1978"; bild("bescheid-fall")
    page.reload(); page.wait_for_function("document.getElementById('vhin').textContent.includes('40.000')")
    page.click("#v-p"); page.click(".pz"); page.click("#xhaus .lk"); page.click("#dteile [data-t=u]"); assert "eigene Angabe 64" in t("#dinhalt")
    for h in ("faelle", "einheit", "bescheid"):
        page.evaluate(f"location.hash='{h}'"); x = t("body"); assert not [w for w in ("undefined", "NaN", "[object", "null") if w in x], h
    assert not errors, errors
print("Bescheid OK")
