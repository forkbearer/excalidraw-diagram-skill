"""Phase 1 browser acceptance checks for local or isolated hosted studio."""
import base64
import os
import re
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("FOUNDRY_TEST_URL", "http://127.0.0.1:49732/")
KEY = os.getenv("FOUNDRY_TEST_KEY")


def studio(browser):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.goto(URL)
    if KEY:
        page.get_by_label("Workspace access key").fill(KEY)
        page.get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("button", name="New icon", exact=True)).to_be_visible()
    return context, page


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    context, page = studio(browser)
    errors = []
    page.on("pageerror", errors.append)
    new = page.get_by_role("button", name="New icon", exact=True)
    new.focus()
    page.keyboard.press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    for _ in range(12):
        page.keyboard.press("Tab")
        assert dialog.evaluate(
            "(element) => element.contains(document.activeElement) || document.activeElement === document.body"
        )
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    expect(new).to_be_focused()

    page.get_by_role("button", name="Library", exact=True).click()
    page.get_by_role("button", name="Storage", exact=True).click()
    search = page.get_by_label("Find icons")
    search.fill("Object Storage")
    page.locator(".grid button").filter(has_text="Object Storage").click()
    heading = page.get_by_role("heading", name="Object Storage", exact=True)
    expect(heading).to_be_focused()
    assert page.evaluate("scrollY") == 0
    page.go_back()
    expect(search).to_have_value("Object Storage")
    expect(page.get_by_role("button", name="Storage", exact=True)).to_have_attribute("aria-pressed", "true")

    title = "Phase One Check " + uuid4().hex[:8]
    status = page.get_by_test_id("autosave-status")
    if KEY:
        def fail_first_upload(route):
            if route.request.method == "PUT":
                route.fulfill(status=503, json={"error": "Test save failure"})
            else:
                route.continue_()

        page.route("**/api/projects/**", fail_first_upload)
    new.click()
    dialog.get_by_role("textbox").first.fill(title)
    dialog.locator("textarea").fill("Verify saved projects and stable version links")
    dialog.get_by_role("button", name=re.compile("Create project|Find references")).click()
    expect(page.get_by_role("heading", name=title, exact=True)).to_be_visible()
    if KEY:
        retry = page.get_by_test_id("autosave-retry")
        expect(retry).to_be_visible()
        page.unroute("**/api/projects/**", fail_first_upload)
        retry.click()
    expect(status).to_have_text(re.compile(r"^Saved(?: to this browser(?: and cloud)?)?$"))
    project_url = page.url
    assert project_url != URL
    page.reload()
    expect(page.get_by_role("heading", name=title, exact=True)).to_be_visible()
    page.get_by_role("tab", name="Brief & references", exact=True).click()
    page.get_by_role("button", name="References", exact=True).click()
    inspiration = page.get_by_label("Choose inspiration images", exact=False)
    inspiration.set_input_files({
        "name": "reference.png",
        "mimeType": "image/png",
        "buffer": base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC"
        ),
    })
    expect(page.locator('.refs img[src^="data:image/png"]')).to_have_count(1)
    expect(status).to_have_text(re.compile(r"^Saved(?: to this browser(?: and cloud)?)?$"))
    edit = page.get_by_role("button", name="Edit in Excalidraw")
    edit.click()
    editor = page.get_by_role("dialog", name="Excalidraw iteration editor")
    canvas = editor.locator("canvas.interactive")
    expect(canvas).to_be_visible()
    canvas.click(position={"x": 35, "y": 140})
    page.keyboard.press("r")
    page.mouse.down()
    bounds = canvas.bounding_box()
    page.mouse.move(bounds["x"] + 100, bounds["y"] + 200, steps=5)
    page.mouse.up()
    messages = []
    def decline_discard(prompt):
        messages.append(prompt.message)
        prompt.dismiss()
    page.once("dialog", decline_discard)
    editor.get_by_role("button", name="Cancel", exact=True).click()
    assert messages == ["Discard unsaved canvas changes?"], messages
    expect(editor).to_be_visible()
    page.get_by_role("button", name=re.compile("Save (?:as )?(?:new |iteration|V)", re.I)).click()
    expect(page.locator(".strip button")).to_have_count(2)
    expect(status).to_have_text(re.compile(r"^Saved(?: to this browser(?: and cloud)?)?$"))
    expect(page.locator(".strip [aria-pressed=true]")).to_contain_text("V2")
    version_url = page.url
    page.reload()
    expect(page.locator(".strip button")).to_have_count(2)
    expect(page.locator(".strip [aria-pressed=true]")).to_contain_text("V2")

    if KEY:
        isolated_context, isolated = studio(browser)
        isolated.get_by_text("Project tools", exact=True).click()
        isolated.get_by_role("button", name="Cloud workspace", exact=True).click()
        isolated.get_by_role("dialog", name="Cloud workspace").get_by_role("button", name=re.compile(title)).click()
        expect(isolated).to_have_url(version_url)
        expect(isolated.get_by_role("heading", name=title, exact=True)).to_be_visible()
        expect(isolated.locator(".strip [aria-pressed=true]")).to_contain_text("V2")
        isolated.get_by_role("tab", name="Brief & references", exact=True).click()
        isolated.get_by_role("button", name="References", exact=True).click()
        expect(isolated.locator('.refs img[src^="data:image/png"]')).to_have_count(1)
        isolated_context.close()
    assert not errors, errors
    context.close()
    browser.close()
    print("Phase 1 keyboard, navigation, autosave and reload passed")
