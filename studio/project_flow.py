"""Rate Limiter project lifecycle. Add --live to generate fresh candidates."""
import json
import sys
from playwright.sync_api import sync_playwright, expect

URL = "http://127.0.0.1:49732/"


def click(label):
    page.get_by_role("button", name=label, exact=True).click()


def history():
    click("Version history")
    return page.locator(".timeline button")


def backup():
    with page.expect_download() as download:
        click("Export project backup")
    return download.value.path().read_bytes()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    page = browser.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", errors.append)
    page.goto(URL)
    if "--live" in sys.argv:
        click("New icon")
        page.locator("form input").first.fill("Rate Limiter")
        page.locator("form textarea").fill("Control incoming API bursts per client")
        page.locator("form input").last.fill("Requests, time windows and counters")
        click("Find references")
        click("Research online")
        page.get_by_text("Envoy", exact=True).wait_for(timeout=40000)
        click("Analyze reference images")
        page.get_by_text("% ink", exact=False).first.wait_for(timeout=40000)
        click("Define philosophy")
        click("Generate 3 AI sketches")
        page.locator(".strip button").nth(3).wait_for(timeout=200000)
    else:
        page.locator(".resume").click()
    count = page.locator(".strip button").count()
    assert count in (3, 4)
    click("Compare all")
    page.locator(".excalidraw canvas").first.wait_for()
    with page.expect_download() as board:
        click("Export board")
    elements = json.loads(board.value.path().read_text())["elements"]
    assert len(set(e["id"] for e in elements)) == len(elements)
    assert len([e for e in elements if e["type"] == "text"]) == count
    click("Back to studio")
    history().nth(1).click()
    page.locator(".versions textarea").fill("Keep the opening visible at 32px")
    click("Reject")
    expect(page.locator(".annotation")).to_contain_text("32px")
    click("Output")
    expect(page.get_by_text("Approve & save to library")).to_be_disabled()
    click("Iterations")
    history()
    click("Restore V2 as new version")
    expect(page.locator(".strip button")).to_have_count(count + 1)
    history()
    page.locator(".versions textarea").fill("Ready for diagram use")
    click("Approve")
    expect(page.locator(".badge")).to_have_text("Approved")
    history()
    page.locator(".versions textarea").fill("Reviewed at diagram size")
    click("Save note")
    expect(page.locator(".annotation")).to_have_text("Reviewed at diagram size")
    expect(page.locator(".badge")).to_have_text("Approved")
    history().first.click()
    page.get_by_label("Branch name").fill("Rate Limiter alternate")
    click("Create branch")
    expect(page.locator("h1")).to_have_text("Rate Limiter alternate")
    expect(page.locator(".strip button")).to_have_count(1)
    page.reload()
    click("Library")
    with page.expect_download() as exported:
        click("Export approved icons")
    icons = json.loads(exported.value.path().read_text())["libraryItems"]
    assert len(icons) == 84 and sum(i["name"] == "Rate Limiter" for i in icons) == 1
    page.locator(".grid button").filter(has_text="Approved").filter(has_text="Rate Limiter").click()
    history()
    payload = backup()
    data = json.loads(payload)
    versions = data["project"]["versions"]
    assert versions[1]["status"] == "rejected"
    assert versions[-1]["els"] == versions[1]["els"]
    assert versions[-1]["status"] == "approved"
    assert versions[-1]["note"] == "Reviewed at diagram size"
    assert data["runs"]
    page = browser.new_page()
    page.on("pageerror", errors.append)
    page.goto(URL)
    page.locator('.projects input').set_input_files(
        {"name": "rate.foundry.json", "mimeType": "application/json", "buffer": payload}
    )
    expect(page.locator("h1")).to_have_text("Rate Limiter (import 1)")
    history()
    restored = json.loads(backup())
    assert restored["project"]["versions"] == versions
    assert len(restored["runs"]) == len(data["runs"])
    click("Close")
    click("Home")
    for _ in range(6):
        page.locator(".resume").click()
        history().first.click()
        click("Restore V1 as new version")
        page.locator(".versions").wait_for(state="hidden")
        click("Home")
    page.reload()
    page.wait_for_function("JSON.parse(localStorage.getItem('foundry-runs')).length >= 7")
    assert not errors, errors
    print("Rate Limiter comparison, rejection, restore, approval, branch, backup and 7+ runs passed")
    browser.close()
