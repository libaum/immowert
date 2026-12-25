"""Projektseite: Häuser, Wohnungen, Erbschaft, Verschieben. Start: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_projekt.py [Bildordner]"""
import json, os, sys, tempfile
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
HAUS = dict(typ="etw", wart="4.2", jahr="2026", bau="1995", wf="80", gf="800", brw="450", mz="125", mn="1.000", hf="1", kel="1", ges="0", dach="1", one=3)
ALT = {"art": "immobilienbewertung-sicherung", "projekte": [  # Sicherung aus Version 0.7.0, noch ohne Häuser
    {"name": "Lindenweg 7", "einheiten": [{"name": n, "s": HAUS, "erg": {"s": 200000}} for n in ("Wohnung 1", "Wohnung 2")], "f": {"stand": "ledig", "kinder": [{"id": "k1", "name": "Anna", "lebt": True}]}},
    {"name": "Musterstraße 1", "einheiten": [{"name": "Ganzes Haus", "s": {"typ": "zfh"}}]}]}

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page(viewport={"width": 1200, "height": 900})
    page.set_default_timeout(8000)
    errors, t = [], page.inner_text
    page.on("pageerror", lambda e: errors.append(str(e)))
    def bild(n):
        w = [x for x in ("undefined", "NaN", "[object", "null") if x in t("body")]; assert not w, (n, w)
        if bilder: page.screenshot(path=bilder / f"{n}.png", full_page=True)
    Path(f"{tmp}/alt.json").write_text(json.dumps(ALT))
    page.goto(URL + "#projekt"); page.wait_for_selector("#mp", state="visible")  # ohne Projekt zur Liste
    page.set_input_files("#pladen", f"{tmp}/alt.json"); page.wait_for_function("document.querySelectorAll('#projekte .pr').length===2")
    assert "1 Haus, 2 Einheiten" in t(".pz >> nth=0") and "noch ohne Wert" in t(".pz >> nth=1")

    # Projekt ohne offene Einheit: Häuser und Erbschaft nebeneinander, Neuladen bleibt stehen
    page.click(".pz >> nth=0"); assert t("#xname") == "Lindenweg 7" and t("#xhaus h2 >> nth=0") == "Lindenweg 7" and t("#fall") == "Nicht gespeichert"
    page.click("#xteile [data-h=erbschaft]"); assert "400.000 €" in t("#f-ergebnis") and t("#xname") == "Lindenweg 7"
    page.fill("#f-weiteres", "100.000"); page.reload(); assert page.input_value("#f-weiteres") == "100.000" and "500.000 €" in t("#f-ergebnis"); steuer = t("#f-gesamt")

    # Zweites Haus aus dem anderen Projekt holen, das leere Projekt verschwindet
    page.click(".pfad a:visible"); page.click(".pz >> nth=1"); assert "Details ansehen" in t("#xhaus") and "Ganzes Haus" not in t("#xhaus")
    page.click("text=Haus verwalten"); page.select_option("#hz0", label="Lindenweg 7"); page.click("[aria-label='Musterstraße 1 verschieben']")
    assert t("#xname") == "Lindenweg 7" and "2 Häuser, 3 Einheiten" in t("#xproj") and "ist entfernt" in t("#xtext")
    page.click("#xundo"); assert t("#xname") == "Musterstraße 1"; page.click("#v-p"); assert page.locator(".pz").count() == 2
    page.click(".pz >> nth=1"); page.click("text=Haus verwalten"); page.select_option("#hz0", label="Lindenweg 7"); page.click("[aria-label='Musterstraße 1 verschieben']")
    page.click("text=Projekt verwalten"); page.fill("#xn", "Familie Beispiel"); page.press("#xn", "Tab"); assert t("#xname") == "Familie Beispiel" and t("#xhaus h2 >> nth=0") == "Lindenweg 7"

    # Erbschaft kennt beide Häuser, führt zum fehlenden Wert und zurück
    page.click("#xteile [data-h=erbschaft]"); assert page.locator(".hz").count() == 3 and "Wohnung 1, Lindenweg 7" in t("#f-haeuser") and "Wert fehlt" in t("#f-haeuser") and t("#f-gesamt") == steuer; bild("erbschaft")
    page.click("[aria-label='Jetzt berechnen: Musterstraße 1']"); page.wait_for_selector("#mr", state="visible"); assert t("#fall") == "Musterstraße 1 · Familie Beispiel"
    for k, w in dict(jahr="2026", bau="1985", bgf="240", gf="500", brw="250").items(): page.fill(f"#{k}", w)
    wert = t("#big"); page.click("#fall a >> nth=0"); page.wait_for_selector("#md", state="visible"); assert t("#dname") == "Musterstraße 1" and t("#dwert") == wert and "Familie Beispiel" in t(".pfad:visible"); bild("details")
    page.click("#dpfad"); assert wert in t("#xhaus"); bild("projekt"); page.click("#xteile [data-h=erbschaft]"); assert wert in t("#f-ergebnis") and t("#f-gesamt") != steuer

    # Haus und Wohnung hinzufügen, umbenennen, einzelne Wohnung umziehen
    page.click("#xteile [data-h=projekt]"); page.click("text=Haus hinzufügen"); assert not page.is_visible("#dv") and not page.is_visible("#dn"); page.fill("#dh", "Lindenweg 7"); page.click("#dform .p")
    page.wait_for_selector("#mw", state="visible"); page.click("#fall a >> nth=1"); assert t("#xhaus h2 >> nth=2") == "Lindenweg 7 (2)"
    page.click("[aria-label='Wohnung zu Lindenweg 7 hinzufügen']"); assert page.is_visible("#dv") and not page.is_visible("#dh"); page.click("#dform .p"); page.wait_for_selector("#mr", state="visible")
    assert page.input_value("#bau") == "1995" and t("#fall").startswith("Wohnung 3, Lindenweg 7"); page.click("#fall a >> nth=0"); page.click("text=Einheit verwalten")
    page.fill("#dnn", "Dachgeschoss"); page.press("#dnn", "Tab"); assert t("#dname") == "Dachgeschoss"; page.click("text=Einheit verwalten"); page.select_option("#dz", label="Musterstraße 1 · Familie Beispiel"); page.click("#md button:text-is('Verschieben')")
    assert "Dachgeschoss" in t(".hs >> nth=1") and "Ganzes Haus" in t(".hs >> nth=1"), t("#xhaus")
    page.click(".hs >> nth=2 >> text=Haus verwalten"); page.click("[aria-label='Lindenweg 7 (2) löschen']"); assert page.locator(".hs").count() == 2; page.click("#xundo"); assert page.locator(".hs").count() == 3

    # Freie Eingaben in ein vorhandenes Haus speichern
    page.click("#fallzu") if page.is_visible("#fallzu") else None
    page.evaluate("location.hash='rechner'"); page.fill("#wf", "61"); page.click("#fallneu"); assert page.is_visible("#ds") and not page.is_visible("#dh")
    page.select_option("#ds", ""); assert page.is_visible("#dh"); page.select_option("#ds", label="Lindenweg 7"); page.fill("#de", "Hinterhaus"); page.click("#dform .p"); assert "Hinterhaus, Lindenweg 7 · Familie Beispiel" == t("#fall")
    page.click("#fall a >> nth=1"); assert "Hinterhaus" in t(".hs >> nth=0")
    # Projekt löschen und zurückholen, Projekt mit nur einem Namen anlegen
    page.click("text=Projekt verwalten"); page.click("#xhaus button:text-is('Projekt löschen')"); page.wait_for_selector("#mp", state="visible"); assert page.locator(".pz").count() == 0; page.click("#pundo"); assert page.locator(".pz").count() == 1
    page.click("#pneu"); page.fill("#dn", "Kleinfall"); page.click("#dform .p"); page.wait_for_selector("#mw", state="visible"); page.click("#v-p"); page.click(".pz >> nth=1"); assert t("#xhaus h2 >> nth=0") == "Kleinfall"
    page.click("#v-p"); page.click(".pz >> nth=0")
    for b in (320, 375, 700, 1000):
        page.set_viewport_size({"width": b, "height": 800})
        for h in ("faelle", "projekt", "erbschaft"):
            page.evaluate(f"location.hash='{h}'"); page.wait_for_timeout(60); assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (b, h)
            if b == 375: bild(h + "375")
    assert not errors, errors
print("Projekt OK")
