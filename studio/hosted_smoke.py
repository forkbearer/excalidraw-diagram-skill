"""Opt-in hosted test. Creates a private Rate Limiter draft snapshot."""
from pathlib import Path
import json
import re
import sys
from playwright.sync_api import sync_playwright, expect
from browser_helpers import compare

URL = "https://forkbearer-icon-foundry.samareddyofficial.workers.dev"
ACCESS = "--access" in sys.argv
KEY = None if ACCESS else (Path.home() / ".config/icon-foundry/access-key").read_text().strip()


def click(label):
    page.get_by_role("button", name=label, exact=True).click()


def connect():
    p = browser.new_page()
    p.set_default_timeout(30000)
    p.on("pageerror", errors.append)
    p.goto(URL)
    if ACCESS:
        print("Complete email sign-in in the test browser.", flush=True)
        p.get_by_role("heading", name="Projects", exact=True).wait_for(timeout=300000)
    else:
        p.locator('input[type="password"]').fill(KEY)
        p.get_by_role("button", name="Sign in", exact=True).click()
    p.get_by_text("Project tools", exact=True).click()
    p.get_by_role("button", name="Cloud workspace", exact=True).click()
    p.get_by_text("Saved snapshots", exact=False).wait_for()
    return p


with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=not ACCESS)
    errors = []
    api = pw.request.new_context(base_url=URL)
    def denied(path, post=False):
        response = api.fetch(path, method="POST" if post else "GET", max_redirects=0)
        if ACCESS:
            assert response.status in (302, 303, 403), (path, response.status)
            if response.status != 403:
                from urllib.parse import urlsplit
                assert urlsplit(response.headers["location"]).hostname.endswith(".cloudflareaccess.com")
        else:
            assert response.status == 401, path

    for path in ("app.js", "history.html", "history.json", "refs.json", "example.json",
                 "catalog.json", "comparison.html", "api/projects", "api/config"):
        denied("/" + path)
    if not ACCESS:
        assert api.post("/session", form={"key": "incorrect"}, headers={"Origin": URL}).status == 401
    denied("/api/design", post=True)
    page = connect()
    click("Close")
    click("New icon")
    page.locator("form input").first.fill("Rate Limiter")
    page.locator("form textarea").fill("Limit bursts of API requests per client.")
    page.locator("form input").last.fill("Requests, tokens and time windows")
    page.get_by_role("dialog").get_by_role("button", name=re.compile("Create project|Find references")).click()
    with page.expect_response("**/api/research") as research:
        click("Research online")
    sources = research.value.json()["sources"]
    print("Live sources", [s["title"] for s in sources], flush=True)
    assert any(s.get("provider") for s in sources)
    page.get_by_role("tab", name="Versions", exact=True).click()
    click("New iteration")
    with page.expect_response("**/api/design", timeout=160000) as response:
        click("Generate 3 AI sketches")
    result = response.value.json()
    assert len(result.get("designs", [])) == 3, result
    assert {v["mark"] for v in result["designs"]} == {"aperture", "reservoir", "window"}
    print(result["model"], [v["mark"] for v in result["designs"]], flush=True)
    expect(page.locator(".strip button")).to_have_count(4)
    decision = compare(page)
    expect(decision.get_by_test_id("version-card").first.locator(".comparison-art img")).to_be_visible()
    click("Back to studio")
    click("Edit in Excalidraw")
    page.locator(".excalidraw canvas").first.wait_for()
    page.get_by_role("button", name=re.compile(r"^Save (?:as )?(?:iteration|V)")).click()
    page.get_by_role("tab", name="Export", exact=True).click()
    with page.expect_response("**/api/projects") as save:
        click("Save cloud snapshot")
    assert save.value.status == 201, save.value.text()[:100]
    saved = save.value.json()
    assert not saved["approved"]
    print("Snapshot", saved["id"], flush=True)
    denied("/api/projects/" + saved["id"])
    page = connect()
    page.locator(".cloud .option").filter(has_text="Rate Limiter").first.click()
    expect(page.locator(".strip button")).to_have_count(5)
    page.get_by_role("tab", name="Export", exact=True).click()
    for i, ext in enumerate(["excalidraw", "excalidrawlib", "svg", "png"]):
        with page.expect_download() as download:
            page.locator(".panel .export-options button").nth(i).click()
        assert download.value.suggested_filename.endswith("." + ext)
        assert download.value.path().stat().st_size > 100
    page.goto(URL + "/history.html")
    page.locator(".excalidraw canvas").first.wait_for()
    page.goto(URL)
    page.get_by_text("Project tools", exact=True).click()
    click("Cloud workspace")
    click("Sign out")
    if ACCESS:
        page.get_by_text("You successfully logged out.", exact=False).wait_for()
        page.goto(URL)
        page.get_by_role("button", name="Send login code").wait_for()
        assert page.request.get(URL + "/api/projects", max_redirects=0).status in (302, 303, 403)
    else:
        page.get_by_role("button", name="Sign in").wait_for()
        assert page.request.get(URL + "/api/projects").status == 401
    assert not errors, errors
    print("Restored in a second context and exported all four formats")
    browser.close()
