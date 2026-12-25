"""Oberflächentest. Start: pip install playwright && playwright install chromium && python tests/test_app.py
Mit vorhandenem Browser: CHROMIUM=/usr/bin/chromium uv run --no-project --with playwright python tests/test_app.py"""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=Path(__file__).resolve().parent.parent / "app"))
Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as p:
    page = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")).new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"http://127.0.0.1:{server.server_port}/#rechner", wait_until="domcontentloaded")
    page.wait_for_function("document.querySelector('#big').textContent.includes('257')")
    assert page.inner_text("#big") == "257.258 €"

    # Garage hat ab dem ersten Jahr ohne amtlichen Wert ein eigenes Indexfeld
    page.click("label:has(#t-efh)")
    assert not page.is_visible("#idxg")
    # Baupreisindex kommt automatisch aus dem Jahr, Eingabe nur ohne amtlichen Wert
    for jahr, wert in (("2023", "164"), ("2024", "177,9"), ("2026", "189,1")):
        page.fill("#jahr", jahr)
        assert page.inner_text("#idxv") == wert and not page.is_visible("#idx"), jahr
    page.fill("#jahr", "2035")
    assert page.is_visible("#idx") and not page.is_visible("#idxv")
    page.fill("#idx", "200")
    assert page.is_visible("#idxg")
    assert "Baupreisindex der Garage" in page.inner_text("#msg"), page.inner_text("#msg")
    page.fill("#idxg", "210")
    assert "× 210 ÷ 100" in page.inner_text("#steps"), page.inner_text("#steps")
    page.select_option("#gart", "")
    assert not page.is_visible("#idxg")

    # Ein früher eingetippter Index darf bei einem Jahr mit amtlichem Wert nicht mitrechnen
    page.fill("#jahr", "2026")
    assert "× 189,1 ÷ 100" in page.inner_text("#steps"), page.inner_text("#steps")

    # Ertragswert: Beispiel aus dem Ländererlass Rz. 17 über das Formular
    page.evaluate("location.hash='ertragswert'"); page.wait_for_selector("#me", state="visible")
    assert page.is_visible("#me") and not page.is_visible("#mr")
    page.fill("#e-jahr", "2023")
    assert page.inner_text("#e-big") == "1.545.152 €", page.inner_text("#e-steps")
    page.fill("#e-jahr", "2035")
    assert "Verbraucherpreisindex" in page.inner_text("#e-msg")
    page.fill("#e-vpi", "150")
    assert page.inner_text("#e-msg") == ""
    page.click("#e-demo")
    for art in ("gemischt", "geschaeft", "miet"):
        page.click(f"label:has(#e-t-{art})")
        assert "Beispielwerte" in page.inner_text("#e-msg"), art
        assert not page.is_visible("#e-warn"), art
    page.fill("#e-mieteG", "50000")
    page.fill("#e-nf", "900")
    assert "50 % Gewerbe" in page.inner_text("#e-warn")
    page.click("#e-clear")
    assert "Es fehlt noch" in page.inner_text("#e-msg")
    page.reload()
    assert page.is_visible("#me")

    # Bescheidprüfung: das Beispiel weicht in drei Angaben von den eigenen ab
    page.click("#v-b")
    page.click("#bdemo")
    assert "€ zu hoch" in page.inner_text("#urteil") and page.locator("#abw tr").count() == 3
    page.click("#rechnung summary"); page.fill("#b-idx", "183,3")
    assert "ab" in page.get_attribute("#z-idx", "class").split() and "Baupreisindex" in page.inner_text("#abw")
    assert not errors, errors
print("Alle Tests bestanden")
