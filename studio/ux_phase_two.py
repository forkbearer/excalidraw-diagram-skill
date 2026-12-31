"""Browser checks for the canvas workspace and private version decision flow."""
import json
import re

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:49732/"


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = []
    page.on("pageerror", errors.append)
    page.goto(URL + "?icon=rate-limiter")
    expect(page.get_by_role("heading", name="Rate Limiter", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Rate Limiter", exact=True)).to_be_focused()
    canvas = page.locator(".canvas")
    expect(canvas).to_be_visible()
    versions_tab = page.get_by_role("tab", name="Versions", exact=True)
    versions_tab.focus()
    page.keyboard.press("ArrowLeft")
    brief_tab = page.get_by_role("tab", name="Brief & references", exact=True)
    expect(brief_tab).to_be_focused()
    expect(brief_tab).to_have_attribute("aria-selected", "true")
    expect(canvas).to_be_visible()
    page.get_by_role("tab", name="Export", exact=True).click()
    expect(canvas).to_be_visible()
    page.get_by_role("tab", name="Versions", exact=True).click()
    variants = page.locator(".strip button")
    expect(variants).to_have_count(3)
    variants.nth(1).click()
    expect(variants.nth(1)).to_have_attribute("aria-pressed", "true")
    page.get_by_role("tab", name="Brief & references", exact=True).click()
    page.get_by_role("tab", name="Versions", exact=True).click()
    expect(variants.nth(1)).to_have_attribute("aria-pressed", "true")

    page.get_by_role("button", name="Compare versions", exact=True).click()
    compare = page.get_by_role("dialog", name=re.compile("Compare"))
    expect(compare).to_be_visible()
    cards = compare.get_by_test_id("version-card")
    expect(cards).to_have_count(2)
    expect(compare.get_by_role("article", name=re.compile("Approved baseline.*Aperture Flow"))).to_be_visible()
    expect(compare.get_by_role("article", name=re.compile("Candidate.*Token bucket"))).to_be_visible()
    compare.get_by_label("Diagram size", exact=True).select_option("32")
    compare.get_by_label("Background", exact=True).select_option("Dark")
    expect(cards.first.locator(".comparison-art img")).to_have_css("width", "32px")
    expect(cards.nth(1).locator(".comparison-art img")).to_have_css("width", "32px")
    compare.get_by_role("button", name=re.compile("Add an alternative")).click()
    expect(cards).to_have_count(3)
    expect(cards.last).to_contain_text("Time window")
    with page.expect_download() as board:
        compare.get_by_role("button", name=re.compile(r"Export (?:full history )?board")).click()
    document = json.loads(board.value.path().read_text())
    assert document["type"] == "excalidraw"
    assert len([element for element in document["elements"] if element["type"] == "text"]) == 3
    page.keyboard.press("Escape")
    expect(compare).not_to_be_visible()
    expect(page.get_by_role("button", name="Compare versions", exact=True)).to_be_focused()

    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.get_by_role("button", name="Compare versions", exact=True).click()
    expect(compare).to_be_visible()
    compare.get_by_label("Candidate version", exact=True).select_option("2")
    compare.get_by_role("button", name="Set V3 as library version", exact=True).click()
    expect(compare).not_to_be_visible()
    page.get_by_role("tab", name="Brief & references", exact=True).click()
    page.get_by_role("button", name="Brief", exact=True).click()
    page.get_by_role("button", name="Edit brief", exact=True).click()
    brief = page.get_by_role("dialog")
    brief.locator("textarea").fill("Updated purpose with V3 pinned")
    brief.get_by_role("button", name=re.compile("Create project|Find references")).click()
    expect(page.get_by_test_id("autosave-status")).to_have_text(re.compile("^Saved"))
    page.get_by_role("tab", name="Export", exact=True).click()
    page.get_by_role("button", name=re.compile("^Select library version")).click()
    scene_button = page.get_by_role("button", name=re.compile("Excalidraw scene"))
    with page.expect_download() as scene:
        scene_button.click()
    approved_elements = json.loads(scene.value.path().read_text())["elements"]
    with page.expect_download() as backup:
        page.get_by_role("button", name="Export project backup", exact=True).click()
    project = json.loads(backup.value.path().read_text())["project"]
    assert project["chosen"] == 2
    assert project["versions"][2]["status"] == "approved"
    page.get_by_role("button", name="Library", exact=True).click()
    with page.expect_download() as exported:
        page.get_by_role("button", name="Export approved icons", exact=True).click()
    library = json.loads(exported.value.path().read_text())
    item = next(item for item in library["libraryItems"] if item["name"] == "Rate Limiter")
    assert item["elements"] == project["versions"][2]["els"]
    assert [element["id"] for element in approved_elements] == [
        element["id"] for element in item["elements"]
    ]
    page.goto(URL)
    page.get_by_role("button", name="New icon", exact=True).click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_role("textbox").first.fill("Phase Two Generated Icon")
    dialog.get_by_role("button", name=re.compile("Create project|Find references")).click()
    expect(page.get_by_role("heading", name="Phase Two Generated Icon", exact=True)).to_be_visible()
    page.get_by_role("tab", name="Versions", exact=True).click()
    page.route("**/api/design", lambda route: route.fulfill(json={
        "model": "test fixture",
        "purpose": "Route work",
        "data": "Requests",
        "designs": [
            {"title": title, "mark": mark, "quantity": 3, "why": title, "tradeoff": "Test fixture"}
            for title, mark in [("Fan", "fan"), ("Queue", "queue"), ("Gate", "barrier")]
        ],
    }))
    page.get_by_role("button", name="New iteration", exact=True).click()
    page.get_by_role("button", name="Generate 3 AI sketches", exact=True).click()
    expect(page.locator(".strip button")).to_have_count(4)
    expect(page.get_by_role("tab", name="Versions", exact=True)).to_have_attribute("aria-selected", "true")
    assert not errors, errors
    browser.close()
    print("Canvas workspace, comparison board, keyboard focus, and narrow layout passed")
