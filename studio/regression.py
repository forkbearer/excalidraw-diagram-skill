"""Offline studio regressions. Requires the studio server and Chromium."""
import re

from playwright.sync_api import sync_playwright, expect
from browser_helpers import compare

URL = "http://127.0.0.1:49732/"


def home(context):
    page = context.new_page()
    page.goto(URL)
    page.get_by_role("button", name="Library", exact=True).click()
    page.locator(".grid button").first.wait_for()
    return page


def choose(page, name):
    page.locator(".grid button").filter(has_text=name).first.click()
    page.locator(".canvas").wait_for()


def save(page):
    page.get_by_text("Save draft", exact=True).click()
    expect(page.locator(".toast")).to_have_text("Draft saved on this browser")


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context()
    errors = []
    context.on("page", lambda p: p.on("pageerror", errors.append))
    first, second = home(context), home(context)
    icons = first.locator(".grid button")
    assert icons.count() == 84
    for index in range(icons.count()):
        icons.nth(index).click()
        expect(first.locator(".strip .preview svg")).to_have_count(3)
        first.get_by_text("Library", exact=True).click()
    print("All 84 icons and their studies rendered")

    choose(first, "Database")
    choose(second, "Redis")
    save(first)
    save(second)
    first.goto(URL + "?page=library")
    expect(first.locator(".grid button").filter(has=first.get_by_text("Database", exact=True))).to_have_count(1)
    expect(first.locator(".grid button").filter(has=first.get_by_text("Redis", exact=True))).to_have_count(1)
    assert first.evaluate("JSON.parse(localStorage.getItem('foundry-v1')).map(project => project.name).sort()") == ["Database", "Redis"]
    second.goto(URL + "?page=library")
    choose(first, "Redis")
    choose(second, "Redis")
    save(first)
    dialogs = []

    def dismiss(dialog):
        dialogs.append(dialog.message)
        dialog.dismiss()

    second.on("dialog", dismiss)
    with second.expect_event("dialog", timeout=5000):
        second.get_by_text("Save draft", exact=True).click()
    assert dialogs and "another tab" in dialogs[0], dialogs
    print("Independent saves retained and stale overwrite blocked")

    decision = compare(first)
    decision.get_by_role("button", name=re.compile(r"Set V\d+ as library version|Approve V\d+ as final")).click()
    expect(first.locator(".toast")).to_contain_text("Added to library")
    first.goto(URL + "?page=library")
    expect(first.locator(".grid button").filter(has=first.get_by_text("Redis", exact=True))).to_have_count(1)
    first.goto(URL + "?icon=rate-limiter")
    for button in first.locator(".strip button").all():
        button.click()
        decision = compare(first)
        expect(decision.get_by_test_id("version-card").first.locator(".comparison-art img")).to_be_visible()
        first.keyboard.press("Escape")
    first.goto(URL + "comparison.html?phase2")
    first.locator(".excalidraw canvas").first.wait_for()
    first.goto(URL + "comparison.html")
    first.locator(".excalidraw canvas").first.wait_for()
    assert not errors, errors
    browser.close()
