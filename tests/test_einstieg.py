"""Einstieg: jede Immobilienart führt zum richtigen Verfahren. Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_einstieg.py [Bildordner]"""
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
# Art, Antwort, Seite, dort ausgewählt, Fundstelle im Grund (§ 182 BewG)
WEGE = [("etw", "ja", "vergleichswert", None, "Abs. 2"), ("etw", "nein", "rechner", "t-etw", "Abs. 4 Nr. 1"), ("haus", "ja", "vergleichswert", None, "Abs. 2"),
        ("haus", "nein", "rechner", "t-efh", "Abs. 4 Nr. 1"), ("teil", "ja", "vergleichswert", None, "Abs. 2"), ("teil", "nein", "rechner", "t-son", "Abs. 4 Nr. 1"),
        ("miet", None, "ertragswert", "e-t-miet", "Abs. 3 Nr. 1"), ("gemischt", "ja", "ertragswert", "e-t-gemischt", "Abs. 3 Nr. 2"), ("gemischt", "nein", "rechner", "t-son", "Abs. 4 Nr. 2"),
        ("geschaeft", "ja", "ertragswert", "e-t-geschaeft", "Abs. 3 Nr. 2"), ("geschaeft", "nein", "rechner", "t-son", "Abs. 4 Nr. 2"), ("sonst", None, "rechner", "t-son", "Abs. 4 Nr. 3")]

with sync_playwright() as p:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page(viewport={"width": 1280, "height": 900})
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    assert page.is_visible("#mw") and not page.is_visible("#w-frage") and not page.is_visible("#w-ziel")
    vor = None
    for art, antwort, seite, feld, grund in WEGE:
        page.click("#v-w"); page.click(f"label:has(#w-{art})")
        if antwort:
            assert art == vor or not page.is_visible("#w-ziel"), art  # alte Antwort darf nicht stehen bleiben
            page.click(f"label:has(#w-{antwort})")
        vor = art
        assert grund in page.inner_text("#w-grund"), (art, antwort, page.inner_text("#w-grund"))
        page.click("#w-weiter"); page.wait_for_function(f"location.hash==='#{seite}'")
        assert not feld or page.is_checked("#" + feld), (art, antwort, feld)
        assert page.get_attribute("#v-w", "aria-pressed") == "true" and page.locator("main:visible").count() == 1
    page.click("#v-w"); page.click("#mw label:has(input[value=leer])")
    assert page.is_visible("text=Fläche mal Bodenrichtwert") and not page.is_visible("#w-ziel")

    # Genauere Hausart bleibt stehen
    page.evaluate("location.hash='rechner'"); page.click("label:has(#t-rmh)"); page.click(".zur a:visible"); page.click("label:has(#w-haus)"); page.click("label:has(#w-nein)"); page.click("#w-weiter")
    assert page.is_checked("#t-rmh")

    # Neuer leerer Fall beginnt beim Einstieg, „Bearbeiten“ ebenso, solange nichts eingetragen ist
    page.click("#v-p"); page.click("#pneu"); page.fill("#dn", "Haus"); page.fill("#de", "EG"); page.click("#dform .p")
    page.wait_for_function("location.hash==='#bewerten'"); assert "EG" in page.inner_text("#w-text")
    page.click("#v-p"); page.click(".pz"); page.click("#xhaus button:text-is('Berechnen')"); page.wait_for_function("location.hash==='#bewerten'")
    page.click("label:has(#w-miet)"); page.click("#w-weiter"); page.fill("#e-jahr", "2026")
    page.click("#v-p"); page.click(".pz"); page.click("#xhaus button:text-is('Berechnen')"); page.wait_for_function("location.hash==='#ertragswert'")

    page.click("#v-w"); page.click("label:has(#w-etw)"); page.click("label:has(#w-nein)")
    if bilder: page.screenshot(path=bilder / "einstieg.png", full_page=True)
    for b in (320, 375, 700, 860, 1000):
        page.set_viewport_size({"width": b, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.tabs button')].every(x=>x.scrollWidth<=x.clientWidth+1)"), b
        if bilder and b == 375: page.screenshot(path=bilder / "einstieg375.png", full_page=True)
    # Direktsprünge zu den Verfahren
    for name, m in (("Vergleichswert", "mv"), ("Sachwert", "mr"), ("Ertragswert", "me")):
        page.click("#v-w"); page.click(f".direkt a:text-is('{name}')"); page.wait_for_selector("#" + m, state="visible")
    page.goto(page.url.split("#")[0] + "#schenken"); page.reload(); page.wait_for_selector("#mw", state="visible"); assert page.locator("#v-y").count() == 0  # ausgebaute Seite führt zum Einstieg
    assert not errors, errors
print("Einstieg OK")
