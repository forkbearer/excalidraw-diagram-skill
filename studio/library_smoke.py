"""Check the anonymous static site locally, on Cloudflare, or under GitHub Pages."""
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote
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
    distributed = json.loads((root / "examples/icons/distributed/catalog.json").read_text())
    assert len(distributed) == 60
    page.goto(base + "/?category=Distributed%20Systems")
    expect(page.locator("article:visible b")).to_have_text([entry["name"] for entry in distributed])
    page.get_by_label("Find icons").fill("replication")
    expect(page.locator("article:visible b")).to_have_text(["Replication", "Leaderless Replication"])
    page.get_by_role("button", name="Replication", exact=True).click()
    expect(page.locator("dialog h2")).to_have_text("Replication")
    with page.expect_download() as icon_download:
        page.locator("dialog a").click()
    assert icon_download.value.suggested_filename == "replication.excalidraw"
    page.get_by_role("button", name="Close").click()
    expect(page).to_have_url(re.compile(re.escape(base) + r"/\?category=Distributed(?:%20|\+)Systems$"))
    page.reload()
    page.get_by_label("Find icons").clear()
    expect(page.locator("article:visible")).to_have_count(len(distributed))
    page.get_by_role("button", name="AI & LLM", exact=True).click()
    expect(page.locator("article:visible b")).to_have_text(["LLM", "Embedding Model", "Vector Database", "Retriever", "Reranker", "Tokenizer", "AI Agent", "Tool Calling", "MCP Server", "MCP Client"])
    for item in items:
        if item["id"] in ("llm", "embedding-model", "vector-database", "retriever", "reranker", "tokenizer", "ai-agent", "tool-calling", "mcp-server", "mcp-client"):
            assert sum(e["type"] == "rectangle" and e["fillStyle"] == "hachure" for e in item["elements"]) == 1
    page.get_by_role("button", name="All", exact=True).click()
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
    install = page.get_by_role("link", name="Add to Excalidraw", exact=True)
    href = unquote(install.get_attribute("href"))
    prefix = "https://excalidraw.com/#addLibrary="
    assert href.startswith(prefix + "https://raw.githubusercontent.com/excalidraw/excalidraw-libraries/"), href
    for width in (320, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        expect(studio).to_be_in_viewport()
        expect(install).to_be_in_viewport()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if base.startswith("https://") and "--skip-external" not in sys.argv:
        submitted = page.request.get(href[len(prefix):]).json()["libraryItems"]
        assert len(submitted) == 14
        assert {i["name"] for i in submitted} <= {i["name"] for i in items}
        page.set_viewport_size({"width": 1280, "height": 900})
        confirmations = []

        def confirm_import(dialog):
            confirmations.append(dialog.message)
            if dialog.type == "confirm" and f"add {len(submitted)} shape" in dialog.message:
                dialog.accept()
            else:
                dialog.dismiss()

        page.context.on("dialog", confirm_import)
        with page.expect_popup() as popup:
            install.click()
        editor = popup.value
        editor.get_by_role("button", name="Library", exact=True).click()
        expect(editor.locator(".library-unit")).to_have_count(len(submitted), timeout=20000)
        assert len(confirmations) == 1
        editor.close()
        page.context.remove_listener("dialog", confirm_import)
        print("Imported", len(submitted), "items into Excalidraw")
        studio.click()
        expect(page).to_have_url(re.compile(r"^https://[a-z0-9-]+\.cloudflareaccess\.com/cdn-cgi/access/login/"))
        expect(page.get_by_role("button", name="Send login code")).to_be_visible()
    page.goto(base + "/")
    page.get_by_role("link", name="System Design Patterns").click()
    patterns = ["request-coalescing", "distributed-leases", "fencing-tokens",
                "circuit-breaker-pattern", "rate-limiting"]
    expect(page.locator("article svg")).to_have_count(len(patterns))
    page.get_by_label("Find patterns").fill("stale")
    expect(page.locator("article:visible b")).to_have_text(["Fencing tokens"])
    page.get_by_label("Find patterns").clear()
    for i, slug in enumerate(patterns):
        page.locator("article button").nth(i).click()
        expect(page).to_have_url(base + "/?section=patterns&pattern=" + slug)
        page.reload()
        expect(page.locator("dialog svg")).to_be_visible()
        page.get_by_role("button", name="Actual size").click()
        expect(page.get_by_role("button", name="Fit width")).to_be_visible()
        with page.expect_download() as download:
            page.locator("dialog a").click()
        filename = slug + ".excalidraw"
        assert download.value.suggested_filename == filename
        assert json.loads(download.value.path().read_text()) == json.loads((root / "examples" / filename).read_text())
        page.keyboard.press("Escape")
        expect(page).to_have_url(base + "/?section=patterns")
    page.set_viewport_size({"width": 320, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("Public library isolation, previews, filtering and downloads passed", base)
