"""Opt-in hosted test. Creates a private Rate Limiter draft snapshot."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect

URL = "https://forkbearer-icon-foundry.samareddyofficial.workers.dev"
KEY = (Path.home() / ".config/icon-foundry/access-key").read_text().strip()


def click(label):
    page.get_by_role("button", name=label, exact=True).click()


def connect():
    p = browser.new_page()
    p.set_default_timeout(30000)
    p.on("pageerror", errors.append)
    p.goto(URL)
    p.locator('input[type="password"]').fill(KEY)
    p.get_by_role("button", name="Sign in", exact=True).click()
    p.get_by_text("Cloud workspace", exact=True).click()
    p.get_by_text("Saved snapshots", exact=False).wait_for()
    return p


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    api = pw.request.new_context(base_url=URL)
    for path in ("app.js", "history.html", "history.json", "refs.json", "example.json",
                 "catalog.json", "comparison.html", "api/projects", "api/config"):
        assert api.get("/" + path).status == 401, path
    assert api.post("/session", form={"key": "incorrect"}, headers={"Origin": URL}).status == 401
    assert api.post("/api/design", data={"name": "Rate Limiter"}).status == 401
    page = connect()
    click("Close")
    click("New icon")
    page.locator("form input").first.fill("Rate Limiter")
    page.locator("form textarea").fill("Limit bursts of API requests per client.")
    page.locator("form input").last.fill("Requests, tokens and time windows")
    click("Find references")
    with page.expect_response("**/api/research") as research:
        click("Research online")
    sources = research.value.json()["sources"]
    print("Live sources", [s["title"] for s in sources], flush=True)
    assert any(s.get("provider") for s in sources)
    click("Define philosophy")
    with page.expect_response("**/api/design", timeout=160000) as response:
        click("Generate 3 AI sketches")
    result = response.value.json()
    assert len(result.get("designs", [])) == 3, result
    assert {v["mark"] for v in result["designs"]} == {"aperture", "reservoir", "window"}
    print(result["model"], [v["mark"] for v in result["designs"]], flush=True)
    expect(page.locator(".strip button")).to_have_count(4)
    click("Compare all")
    page.locator(".excalidraw canvas").first.wait_for()
    click("Back to studio")
    click("Check sizes and compare")
    expect(page.locator(".checks img")).to_have_count(12)
    click("Close")
    click("Edit in Excalidraw")
    page.locator(".excalidraw canvas").first.wait_for()
    click("Save iteration")
    click("Output")
    with page.expect_response("**/api/projects") as save:
        click("Save cloud snapshot")
    assert save.value.status == 201, save.value.text()[:100]
    saved = save.value.json()
    assert not saved["approved"]
    print("Snapshot", saved["id"], flush=True)
    assert api.get("/api/projects/" + saved["id"]).status == 401
    page = connect()
    page.locator(".cloud .option").filter(has_text="Rate Limiter").first.click()
    expect(page.locator(".strip button")).to_have_count(5)
    click("Output")
    for i, ext in enumerate(["excalidraw", "excalidrawlib", "svg", "png"]):
        with page.expect_download() as download:
            page.locator(".panel .menu button").nth(i).click()
        assert download.value.suggested_filename.endswith("." + ext)
        assert download.value.path().stat().st_size > 100
    page.goto(URL + "/history.html")
    page.locator(".excalidraw canvas").first.wait_for()
    page.goto(URL)
    click("Cloud workspace")
    click("Sign out")
    page.get_by_role("button", name="Sign in").wait_for()
    assert page.request.get(URL + "/api/projects").status == 401
    assert not errors, errors
    print("Restored in a second context and exported all four formats")
    browser.close()
