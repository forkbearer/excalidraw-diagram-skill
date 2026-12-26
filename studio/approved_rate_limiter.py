"""Verify the public catalog and Excalidraw boards without writing user data."""
import json
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:49732"
scene = Path(__file__).resolve().parents[1] / "examples/icons/rate-limiter.excalidraw"
expected = json.loads(scene.read_text())["elements"]

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror", errors.append)
    page.goto(base + "/")
    icons = page.locator(".home .grid button")
    expect(icons).to_have_count(14)
    icons.filter(has_text="Rate Limiter").click()
    for url in (None, "/?icon=rate-limiter"):
        if url:
            page.goto(base + url)
        expect(page.locator("h1")).to_have_text("Rate Limiter")
        expect(page.locator(".strip button")).to_have_count(3)
        expect(page.locator(".strip button").first).to_have_class("chosen")
        expect(page.locator(".badge.green")).to_have_text("Approved")
    page.get_by_text("Library", exact=True).first.click()
    with page.expect_download() as download:
        page.get_by_text("Export approved icons", exact=True).click()
    items = json.loads(download.value.path().read_text())["libraryItems"]
    assert len(items) == 14
    assert [i["elements"] for i in items if i["name"] == "Rate Limiter"] == [expected]
    history = page.request.get(base + "/history.json").json()["elements"]
    final = [e for e in history if e["id"].startswith("rl-final-")]
    assert len(final) == len(expected)
    assert any(e["id"] == "rl-caption" and e["text"] == "Rate Limiter" for e in history)
    for route in ("history.html", "comparison.html?phase2"):
        page.goto(base + "/" + route)
        page.locator(".excalidraw canvas").first.wait_for()
    assert not errors, errors
    browser.close()
    print("Approved V1, library export, history and comparison passed", base)
