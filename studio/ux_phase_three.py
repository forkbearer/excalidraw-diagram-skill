"""Browser acceptance for the private Projects and Library views."""
import json
import re

from playwright.sync_api import expect, sync_playwright

from browser_helpers import compare

URL = "http://127.0.0.1:49732/"


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", errors.append)

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    page.goto(URL)
    expect(page.get_by_role("heading", name="Projects", exact=True)).to_be_visible()
    expect(page.locator(".grid button")).to_have_count(0)
    button("Library").click()
    expect(page.get_by_role("heading", name="Icon library", exact=True)).to_be_visible()
    expect(page.locator(".grid button")).to_have_count(84)
    button("Distributed Systems").click()
    search = page.get_by_label("Find icons")
    search.fill("replication")
    expect(page.locator(".grid button")).to_have_count(2)
    page.locator(".grid button").filter(has=page.get_by_text("Replication", exact=True)).click()
    expect(page.get_by_role("heading", name="Replication", exact=True)).to_be_visible()
    page.go_back()
    expect(search).to_have_value("replication")
    expect(button("Distributed Systems")).to_have_attribute("aria-pressed", "true")

    button("Projects").click()
    expect(page.get_by_label("Search projects")).to_have_value("")
    button("New icon").click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_role("textbox").first.fill("Phase Three Draft")
    dialog.get_by_role("button", name=re.compile("Create project|Find references")).click()
    status = page.get_by_test_id("autosave-status")
    expect(status).to_have_text(re.compile("^Saved"))
    project_url = page.url

    button("Projects").click()
    expect(page.get_by_text("Phase Three Draft", exact=True)).to_be_visible()
    page.get_by_role("button", name=re.compile("^Resume")).click()
    expect(page).to_have_url(project_url)

    button("Library").click()
    expect(search).to_have_value("replication")
    expect(button("Distributed Systems")).to_have_attribute("aria-pressed", "true")
    button("All").click()
    search.fill("Phase Three Draft")
    expect(page.locator(".grid button")).to_have_count(0)
    with page.expect_download() as download:
        button("Export approved icons").click()
    entries = json.loads(download.value.path().read_text())["libraryItems"]
    assert len(entries) == 84 and all(item["name"] != "Phase Three Draft" for item in entries)

    page.goto(project_url)
    expect(page.get_by_role("heading", name="Phase Three Draft", exact=True)).to_be_visible()
    page.get_by_role("tab", name="Brief & references").click()
    button("References").click()
    page.route("**/api/research", lambda route: route.fulfill(json={
        "sources": [
            {"title": "Included reference", "summary": "Relevant source", "url": "https://example.com/included"},
            {"title": "Excluded reference", "summary": "Irrelevant source", "url": "https://example.com/excluded"},
        ],
        "pictures": [],
    }))
    button("Research online").click()
    page.locator(".evidence details").filter(has_text="Excluded reference").get_by_role("button").click()
    expect(page.locator(".reference-privacy")).to_contain_text("1 included web sources")
    page.get_by_label(re.compile("Choose inspiration images")).set_input_files({
        "name": "inspiration.png", "mimeType": "image/png", "buffer": bytes.fromhex(
            "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
            "0000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082"
        ),
    })
    expect(page.get_by_alt_text("Inspiration image 1")).to_be_visible()
    button("Remove inspiration image 1").click()
    expect(page.get_by_alt_text("Inspiration image 1")).not_to_be_visible()
    page.get_by_role("tab", name="Versions").click()
    decision = compare(page)
    decision.get_by_role("button", name=re.compile("Set V1 as library version")).click()
    expect(decision).not_to_be_visible()

    # Keep the canvas interactive while the provider is pending. Cancel and
    # navigate away from delayed requests, then retry a failed request.
    page.route("**/api/design", lambda route: None)
    button("New iteration").click()
    button("Generate 3 AI sketches").click()
    pending = page.locator(".operation-notice[role=status]")
    expect(pending).to_contain_text("Drawing three variations")
    expect(page.get_by_role("dialog")).not_to_be_visible()
    expect(page.locator(".canvas")).to_be_visible()
    pending.get_by_role("button", name="Cancel").click()
    expect(pending).not_to_be_visible()
    expect(page.locator(".strip button")).to_have_count(1)
    button("New iteration").click()
    button("Generate 3 AI sketches").click()
    expect(pending).to_be_visible()
    page.go_back()
    page.go_forward()
    expect(pending).not_to_be_visible()
    expect(page.locator(".strip button")).to_have_count(1)
    page.unroute("**/api/design")

    def design(route):
        assert route.request.post_data_json["sources"] == ["Included reference — Relevant source"]
        if not getattr(design, "failed", False):
            design.failed = True
            route.fulfill(status=503, json={"error": "Design provider busy"})
            return
        route.fulfill(json={
            "model": "test fixture",
            "designs": [
                {"title": title, "mark": mark, "quantity": 3, "why": title, "tradeoff": "Test fixture"}
                for title, mark in [("Fan", "fan"), ("Queue", "queue"), ("Gate", "barrier")]
            ],
        })

    page.route("**/api/design", design)
    button("New iteration").click()
    button("Generate 3 AI sketches").click()
    failure = page.locator(".operation-notice[role=alert]")
    expect(failure).to_contain_text("Design provider busy")
    failure.get_by_role("button", name="Try again").click()
    expect(page.locator(".strip button")).to_have_count(4)
    expect(page.locator(".strip button").first).to_contain_text("Library version")
    expect(status).to_have_text(re.compile("^Saved"))

    button("Library").click()
    search.fill("Phase Three Draft")
    expect(page.locator(".grid button")).to_have_count(1)
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("Projects, Library, mobile layout, inline cancellation and retry passed")
