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
    page.get_by_role("button", name="Library", exact=True).click()
    icons = page.locator(".grid button")
    expect(icons).to_have_count(84)
    icons.filter(has_text="Rate Limiter").click()
    for url in (None, "/?icon=rate-limiter"):
        if url:
            page.goto(base + url)
        expect(page.locator("h1")).to_have_text("Rate Limiter")
        expect(page.locator(".strip button")).to_have_count(3)
        expect(page.locator(".strip button").first).to_have_class("chosen")
        expect(page.get_by_text("Library version", exact=False).first).to_be_visible()
    page.get_by_text("Library", exact=True).first.click()
    with page.expect_download() as download:
        page.get_by_text("Export approved icons", exact=True).click()
    items = json.loads(download.value.path().read_text())["libraryItems"]
    assert len(items) == 84
    assert [i["elements"] for i in items if i["name"] == "Rate Limiter"] == [expected]
    history = page.request.get(base + "/history.json").json()["elements"]
    final = [e for e in history if e["id"].startswith("rl-final-")]
    assert len(final) == len(expected)
    assert any(e["id"] == "rl-caption" and e["text"] == "Rate Limiter" for e in history)
    for slug, name, chosen in (
        ("llm", "LLM", 0),
        ("embedding-model", "Embedding Model", 0),
        ("vector-database", "Vector Database", 0),
        ("retriever", "Retriever", 1),
        ("reranker", "Reranker", 0),
        ("tokenizer", "Tokenizer", 1),
        ("ai-agent", "AI Agent", 0),
        ("tool-calling", "Tool Calling", 0),
        ("mcp-server", "MCP Server", 2),
        ("mcp-client", "MCP Client", 0),
    ):
        drawing = json.loads(scene.with_name(slug + ".excalidraw").read_text())["elements"]
        assert [i["elements"] for i in items if i["name"] == name] == [drawing]
        assert sum(e["id"].startswith(slug + "-final-") for e in history) == len(drawing)
        assert any(e["id"] == slug + "-caption" and e["text"] == name for e in history)
        page.goto(base + "/?icon=" + slug)
        expect(page.locator("h1")).to_have_text(name)
        expect(page.locator(".strip button")).to_have_count(3)
        expect(page.locator(".strip button").nth(chosen)).to_have_class("chosen")
        expect(page.get_by_text("Library version", exact=False).first).to_be_visible()
    for route in ("history.html", "comparison.html?phase2"):
        page.goto(base + "/" + route)
        page.locator(".excalidraw canvas").first.wait_for()
    assert not errors, errors
    browser.close()
    print("Approved V1, library export, history and comparison passed", base)
