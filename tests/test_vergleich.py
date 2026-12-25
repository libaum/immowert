"""Vergleichswert in der Oberfläche. Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_vergleich.py [Bildordner]"""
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
bilder = Path(sys.argv[1]) if len(sys.argv) > 1 else None

with sync_playwright() as p:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    t = page.inner_text
    page.goto(f"http://127.0.0.1:{server.server_port}/"); page.click("label:has(#w-etw)"); page.click("label:has(#w-ja)"); page.click("#w-weiter")
    page.wait_for_selector("#mv", state="visible")
    assert t("#g-big") == "278.424 €" and "Beispielwerte" in t("#g-msg"), t("#g-big")
    if bilder:
        page.screenshot(path=bilder / "vergleich.png", full_page=True)
        for b in (375, 760, 1000):
            page.set_viewport_size({"width": b, "height": 800}); page.screenshot(path=bilder / f"vergleich{b}.png")
        page.set_viewport_size({"width": 1280, "height": 900})
    for b in (320, 375, 700, 860, 1000, 1280):
        page.set_viewport_size({"width": b, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"Seite zu breit bei {b}"
        assert page.evaluate("[...document.querySelectorAll('.tabs button')].every(x=>x.scrollWidth<=x.clientWidth+1)"), f"Reiter abgeschnitten bei {b}"

    # Eigener Fall: Faktor je m², Wert erscheint in Fällen und Details
    page.evaluate("location.hash='faelle'"); page.click("#pneu"); page.fill("#dn", "Testhaus"); page.fill("#de", "Wohnung"); page.click("#dform button[type=submit]")
    page.click("#mw label:has(#w-etw)"); page.click("label:has(#w-ja)"); page.click("#w-weiter"); page.click("label:has(#g-t-flaeche)")
    page.fill("#g-jahr", "2026"); page.fill("#g-wf", "80"); assert "Vergleichsfaktor" in t("#g-msg")
    page.fill("#g-fakw", "3.200"); assert t("#g-big") == "256.000 €"
    page.fill("#g-dat", "2022"); assert "über drei Jahre" in t("#g-warn")
    page.fill("#g-dat", "2027"); assert "jünger als der Stichtag" in t("#g-warn")
    page.fill("#g-dat", "2025"); assert not page.is_visible("#g-warn")
    page.fill("#g-k1", "105"); assert "Koeffizienten" in t("#g-msg"); page.fill("#g-k1", "")
    page.check("#g-nurGeb"); assert "Grundstücksfläche" in t("#g-msg")
    for k, w in (("gf", "800"), ("brw", "450"), ("mz", "125"), ("mn", "1.000")): page.fill(f"#g-{k}", w)
    assert t("#g-big") == "301.000 €" and "125/1.000" in t("#g-steps")
    page.uncheck("#g-nurGeb"); assert t("#g-big") == "256.000 €"  # ausgeblendete Felder rechnen nicht mit
    page.click("#v-p"); page.click(".pz"); assert "256.000 €" in t("#xhaus") and "Vergleichswert" in t("#xhaus"), t("#xhaus")
    page.click("#xhaus .lk"); page.click("#dteile [data-t=u]")
    assert t("#dwert") == "256.000 €" and "Vergleichswertverfahren" in t("#dproj") and "3.200 €" in t("#dinhalt"), t("#dinhalt")
    if bilder: page.screenshot(path=bilder / "vergleich-details.png", full_page=True)
    page.click("#dbear"); assert page.evaluate("location.hash") == "#vergleichswert"

    # Neu laden auf einer anderen Seite darf den gespeicherten Wert nicht löschen
    for h in ("faelle", "bewerten"):
        page.evaluate(f"location.hash='{h}'"); page.reload(); page.click("#v-p")
        assert "256.000 €" in t("#projekte"), t("#projekte")
    page.click(".pz"); page.click("#xhaus button:text-is('Bearbeiten')"); page.wait_for_selector("#mv", state="visible")

    # Vergleichspreise: Durchschnitt, ein Preis warnt, neu laden behält alles
    page.click("label:has(#g-t-preise)"); page.fill("#g-p1", "300.000"); assert "angreifbar" in t("#g-mittel")
    page.fill("#g-p2", "330.000"); page.fill("#g-p4", "315.001"); assert t("#g-big") == "315.000 €"
    page.reload(); page.wait_for_function("document.querySelector('#g-big').textContent.includes('315')")
    page.click("#v-p"); page.click(".pz"); page.click("#xteile [data-h=erbschaft]"); page.select_option('#f-stand', index=1)
    assert "315.000" in t("#mx"), "Vergleichswert fehlt in der Erbschaft"
    for h in ("faelle", "einheit", "vergleichswert", "erbschaft"):
        page.evaluate(f"location.hash='{h}'"); x = t("body")
        assert not [w for w in ("undefined", "NaN", "[object", "null") if w in x], h
    assert not errors, errors
print("Vergleichswert OK")
