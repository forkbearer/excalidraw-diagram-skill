"""Check the anonymous static site locally or on workers.dev."""
import json
from pathlib import Path
import re
import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:49744"
root = Path(__file__).resolve().parents[1]
guide = (root / "references/icon-design.md").read_text()
approved = set(re.findall(r"^\| \[.*?\]\(\.\./examples/icons/([\w-]+)\.excalidraw\)", guide, re.M))
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror", errors.append)
    page.goto(base + "/")
    expect(page.locator("article svg")).to_have_count(len(approved))
    for path in ("history.html", "comparison.html", "app.js", "example.json", "history.json",
                 "refs.json", "catalog.json", "api/projects", "api/design", "api/config"):
        assert page.request.get(base + "/" + path).status == 404, path
    with page.expect_download() as download:
        page.get_by_text("Download library", exact=False).click()
    items = json.loads(download.value.path().read_text())["libraryItems"]
    assert {i["id"] for i in items} == approved and len(items) == len(approved)
    for item in items:
        filename = item["id"] + ".excalidraw"
        expected = json.loads((root / "examples/icons" / filename).read_text())["elements"]
        assert page.request.get(base + "/" + filename).json()["elements"] == item["elements"] == expected
    page.get_by_label("Find icons").fill("rate limiter")
    expect(page.locator("article:visible")).to_have_count(1)
    page.get_by_role("button", name="Storage").click()
    expect(page.locator("article:visible")).to_have_count(0)
    page.get_by_role("button", name="All", exact=True).click()
    page.locator("article:visible button").click()
    page.reload()
    expect(page.locator("dialog h2")).to_have_text("Rate Limiter")
    with page.expect_download() as download:
        page.locator("dialog a").click()
    assert download.value.suggested_filename == "rate-limiter.excalidraw"
    studio = page.get_by_role("link", name="Studio", exact=True)
    page.get_by_role("button", name="Close").click()
    expect(studio).to_have_attribute("href", "https://forkbearer-icon-foundry.samareddyofficial.workers.dev/")
    for width in (320, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        expect(studio).to_be_in_viewport()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if base.startswith("https://"):
        studio.click()
        expect(page).to_have_url(re.compile(r"^https://[a-z0-9-]+\.cloudflareaccess\.com/cdn-cgi/access/login/"))
        expect(page.get_by_role("button", name="Send login code")).to_be_visible()
    assert not errors, errors
    browser.close()
    print("Public library isolation, previews, filtering and downloads passed", base)
