import json
import os
import unittest

from support import ROOT, WorkflowCase


@unittest.skipUnless(os.getenv("EXCALIDRAW_RENDER") == "1", "requires Playwright and Chromium")
class Preview(WorkflowCase):
    def test_browser_and_cli_read_the_same_notes(self):
        from playwright.sync_api import expect, sync_playwright

        self.data["elements"][1].update(text="保存 🚀", originalText="保存 🚀")
        source = self.write("unicode.json")
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page()
            page.goto((ROOT / "index.html").as_uri())
            for encoding in ("json", "compressed-json"):
                with self.subTest(encoding=encoding):
                    note = self.folder / f"{encoding}.md"
                    self.cli("convert", source, note, "--encoding", encoding)
                    text = note.read_text().replace("## Drawing", "### Drawing  \n\n")
                    note.write_bytes(text.replace("\n", "\r\n").encode())
                    output = self.folder / f"{encoding}.json"
                    self.cli("convert", note, output)
                    parsed = page.evaluate("text => parseScene(new File([text], 'note.md'))",
                                           note.read_bytes().decode())
                    self.assertEqual(parsed, json.loads(output.read_text()))
                    self.assertEqual(parsed, self.data)

            duplicate = self.folder / "duplicate.md"
            duplicate.write_text(text + text)
            self.cli("convert", duplicate, self.folder / "bad.json", status=1)
            page.locator("#picker").set_input_files(duplicate)
            expect(page.locator("#message")).to_contain_text("one Excalidraw drawing")
            browser.close()

    def test_browser_preview_from_disk(self):
        from playwright.sync_api import expect, sync_playwright

        note = self.folder / "note.excalidraw.md"
        self.cli("convert", self.original, note, "--encoding", "compressed-json")
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 360, "height": 700})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto((ROOT / "web/render_template.html").as_uri())
            expect(page).to_have_url((ROOT / "index.html").as_uri())
            page.goto((ROOT / "index.html").as_uri())
            with page.expect_file_chooser() as chooser:
                page.get_by_role("button", name="Choose file").click()
            chooser.value.set_files(self.original)
            expect(page.get_by_role("img", name=self.original.name)).to_be_visible(timeout=130000)
            initial = page.locator("#drawing").bounding_box()
            self.assertLessEqual(initial["width"], 360)
            page.get_by_role("button", name="Zoom in").click()
            self.assertGreater(page.locator("#drawing").bounding_box()["width"], initial["width"])
            canvas = page.locator("#canvas")
            before = canvas.evaluate("el => el.scrollLeft")
            page.mouse.move(200, 300)
            page.mouse.down()
            page.mouse.move(150, 300, steps=4)
            page.mouse.up()
            self.assertGreater(canvas.evaluate("el => el.scrollLeft"), before)
            page.get_by_role("button", name="Zoom out").click()
            expect(page.get_by_role("button", name="Zoom out")).to_be_disabled()
            page.set_viewport_size({"width": 640, "height": 700})
            page.wait_for_function("width => document.querySelector('#drawing').clientWidth > width",
                                   arg=initial["width"])
            page.set_viewport_size({"width": 360, "height": 700})
            expect(page.get_by_role("button", name="Zoom out")).to_be_disabled()
            page.get_by_role("button", name="Zoom in").click()
            page.get_by_role("button", name="Fit").click()
            self.assertEqual(page.locator("#drawing").bounding_box()["width"], initial["width"])

            page.locator("#picker").set_input_files({"name": "broken.json", "mimeType": "application/json",
                                                      "buffer": b"{}"})
            expect(page.locator("#message")).to_contain_text("doesn’t contain")
            expect(page.get_by_role("img", name=self.original.name)).to_be_visible()
            page.evaluate("""([contents, name]) => {
                const transfer = new DataTransfer();
                transfer.items.add(new File([contents], name));
                window.dispatchEvent(new DragEvent("drop", {dataTransfer: transfer}));
            }""", [note.read_text(), note.name])
            expect(page.get_by_role("img", name=note.name)).to_be_visible(timeout=130000)
            expect(page.locator("#message")).to_be_hidden()
            self.assertEqual(page.evaluate("document.body.scrollWidth"), 360)
            # A failed image decode must release the temporary URL and keep the last preview.
            page.evaluate("""() => {
                const decode = Image.prototype.decode;
                Image.prototype.decode = function () {
                    Image.prototype.decode = decode;
                    return Promise.reject(new Error("Image decode failed"));
                };
            }""")
            page.locator("#picker").set_input_files(self.original)
            expect(page.locator("#message")).to_contain_text("Image decode failed")
            expect(page.get_by_role("img", name=note.name)).to_be_visible()
            plain = self.folder / "plain.excalidraw.md"
            self.cli("convert", self.original, plain)
            native = self.write("scene.excalidraw.json")
            for drawing in (plain, native, ROOT / "examples/system-design.excalidraw"):
                with page.expect_file_chooser() as chooser:
                    page.get_by_role("button", name="Open another file").click()
                chooser.value.set_files(drawing)
                expect(page.get_by_role("img", name=drawing.name)).to_be_visible()
                expect(page.locator("#message")).to_be_hidden()
            self.assertEqual(errors, [])
            browser.close()


if __name__ == "__main__":
    unittest.main()
