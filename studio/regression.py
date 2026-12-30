"""Offline studio regressions. Requires the studio server and Chromium."""
from playwright.sync_api import sync_playwright, expect

URL = "http://127.0.0.1:49732/"


def home(context):
    page = context.new_page()
    page.goto(URL)
    page.locator(".home .grid button").first.wait_for()
    return page


def choose(page, name):
    page.locator(".home .grid button").filter(has_text=name).first.click()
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
    icons = first.locator(".home .grid button")
    assert icons.count() == 84
    for index in range(icons.count()):
        icons.nth(index).click()
        expect(first.locator(".strip .preview svg")).to_have_count(3)
        first.get_by_text("Home", exact=True).click()
    print("All 84 icons and their studies rendered")

    choose(first, "Database")
    choose(second, "Redis")
    save(first)
    save(second)
    first.goto(URL)
    expect(first.locator(".grid button").filter(has_text="Draft")).to_have_count(2)
    second.goto(URL)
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

    first.get_by_text("Output", exact=True).click()
    first.get_by_text("Approve & save to library").click()
    expect(first.locator(".toast")).to_contain_text("Added to library")
    first.goto(URL)
    expect(first.locator(".grid button").filter(has=first.get_by_text("Redis", exact=True))).to_have_count(1)
    first.locator(".resume").click()
    for button in first.locator(".strip button").all():
        button.click()
        first.get_by_text("Check sizes and compare").click()
        expect(first.locator(".checks img")).to_have_count(12)
        expect(first.locator(".peers svg")).to_have_count(85)
        first.get_by_label("Close", exact=True).click()
    first.goto(URL + "comparison.html?phase2")
    first.locator(".excalidraw canvas").first.wait_for()
    first.goto(URL + "comparison.html")
    first.locator(".excalidraw canvas").first.wait_for()
    assert not errors, errors
    browser.close()
