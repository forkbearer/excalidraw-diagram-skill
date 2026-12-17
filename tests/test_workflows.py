"""Exercise the public commands using temporary drawings built from the skill's templates."""

import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


def example():
    templates = (ROOT / "references/element-templates.md").read_text(encoding="utf-8")
    blocks = re.findall(r"```json\n(.*?)\n```", templates, re.S)
    by_id = {item["id"]: item for item in map(json.loads, blocks)}
    source, label, dest, title, arrow = [
        by_id[k] for k in ("elem1", "text1", "circle1", "circle_text1", "arrow1")
    ]
    source.update(strokeColor="#93c5fd", backgroundColor="#dbeafe")
    dest.update(x=402, y=85, strokeColor="#6ee7b7", backgroundColor="#d1fae5")
    label.update(strokeColor="#374151", text="Request", originalText="Request")
    title.update(x=402, y=132, strokeColor="#374151", text="Stored", originalText="Stored")
    arrow.update(strokeColor="#93c5fd", endBinding={"elementId": dest["id"], "gap": 2, "focus": 0})
    for node in (source, dest):
        node["boundElements"].append({"id": arrow["id"], "type": "arrow"})
    return dict(type="excalidraw", version=2, elements=[source, label, dest, title, arrow],
                appState={"viewBackgroundColor": "transparent"}, files={})


class Workflows(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.data = example()
        self.original = self.write("example scene.excalidraw")

    def write(self, name):
        path = self.folder / name
        path.write_text(json.dumps(self.data), encoding="utf-8")
        return path

    def cli(self, operation, *args, status=0):
        directory = "references" if operation == "render" else "scripts"
        script = ROOT / directory / f"{operation}_excalidraw.py"
        result = subprocess.run([sys.executable, script, *args], cwd=self.folder,
                                text=True, capture_output=True, timeout=150)
        self.assertEqual(result.returncode, status, result.stderr + result.stdout)
        self.assertNotIn("Traceback", result.stderr)
        return result.stdout

    def report(self, operation, *args, status=0):
        return json.loads(self.cli(operation, *args, "--json", status=status))

    def test_create_inspect_edit(self):
        self.assertFalse(self.report("validate", self.original)["errors"])
        summary = self.report("inspect", self.original)
        self.assertEqual([n["label"] for n in summary["components"]], ["Request", "Stored"])
        self.assertEqual(summary["connections"][0]["end"], "circle1")
        selected = self.report("inspect", self.original, "--element", "text1", "--element", "arrow1")
        self.assertEqual(selected, [self.data["elements"][1], self.data["elements"][4]])
        self.data["elements"][1].update(text="Retry", originalText="Retry")
        edited = self.write("edited.excalidraw.json")
        self.assertFalse(self.report("validate", edited)["errors"])
        changes = self.report("compare", self.original, edited)
        self.assertIn("Retry", changes["changed_components"][0])
        self.assertFalse(changes["removed_connections"] or changes["added_connections"])

    def test_inferred_and_ambiguous_labels(self):
        shape, label = self.data["elements"][:2]
        shape["boundElements"].pop(0)
        label["containerId"] = None
        summary = self.report("inspect", self.write("floating.json"))
        self.assertTrue(summary["components"][0]["inferred"])
        self.data["elements"].append({**label, "id": "second"})
        summary = self.report("inspect", self.write("ambiguous.json"))
        self.assertEqual(len(summary["notes"]), 2)
        self.assertFalse(summary["components"][0]["label"])

    def test_removed_edge_uses_baseline_ids(self):
        source, label, dest, _, arrow = self.data["elements"]
        self.data["elements"].remove(arrow)
        for item in (source, dest):
            item["boundElements"].pop()
        source["id"] = label["containerId"] = "redrawn"
        changes = self.report("compare", self.original, self.write("after.json"))
        self.assertFalse(changes["removed_components"] or changes["added_components"])
        self.assertIn("[elem1]", changes["removed_connections"][0])
        self.assertNotIn("[redrawn]", changes["removed_connections"][0])

    def test_direction_and_parallel_connections(self):
        source, _, dest, _, arrow = self.data["elements"]
        arrow.update(startArrowhead="arrow", endArrowhead=None)
        changed = self.report("compare", self.original, self.write("reversed.json"))
        self.assertEqual(len(changed["removed_connections"]), 1)
        self.assertEqual(len(changed["added_connections"]), 1)
        arrow["startBinding"], arrow["endBinding"] = arrow["endBinding"], arrow["startBinding"]
        same = self.report("compare", self.original, self.write("reordered.json"))
        self.assertFalse(same["removed_connections"] or same["added_connections"])
        self.data["elements"].append({**arrow, "id": "parallel"})
        for node in (source, dest):
            node["boundElements"].append({"type": "arrow", "id": "parallel"})
        diff = self.report("compare", self.original, self.write("parallel.json"))
        self.assertEqual(len(diff["added_connections"]), 1)

    def test_invalid_geometry_and_references(self):
        for index, patch, message in [
            (0, {"id": "text1"}, "duplicate ID"),
            (0, {"width": -1}, "negative width"),
            (0, {"groupIds": ["a", "a"]}, "repeated group ID"),
            (0, {"x": "left"}, "finite number"),
            (0, {"frameId": "circle1"}, "non-frame"),
            (2, {"isDeleted": True}, "missing or deleted"),
            (4, {"points": [[0, 0], [0]]}, "invalid points"),
            (4, {"endBinding": {"elementId": "absent"}}, "missing or deleted"),
        ]:
            with self.subTest(patch=patch):
                self.data = example()
                self.data["elements"][index].update(patch)
                result = self.report("validate", self.write("bad.json"), status=1)
                self.assertIn(message, " ".join(result["errors"]))

    def test_stale_reverse_entries(self):
        self.data["elements"][4]["endBinding"] = None
        path = self.write("stale.json")
        self.assertEqual(len(self.report("validate", path, status=1)["errors"]), 1)
        summary = self.report("inspect", path)
        self.assertTrue(summary["warnings"])
        self.assertIsNone(summary["connections"][0]["end"])

    def test_markdown_roundtrip_and_template_edit(self):
        for encoding in ("json", "compressed-json"):
            with self.subTest(encoding=encoding):
                self.data = example()
                note = self.folder / f"{encoding}.excalidraw.md"
                self.cli("convert", self.original, note, "--encoding", encoding)
                text = note.read_text().replace("# Excalidraw Data", "My notes\n\n# Excalidraw Data")
                note.write_bytes((text + "Footer\n").replace("\n", "\r\n").encode())
                native = self.folder / f"{encoding}.excalidraw"
                self.cli("convert", note, native)
                self.assertEqual(json.loads(native.read_text()), self.data)
                label = "保存 🚀\nCafé"
                self.data["elements"][1].update(text=label, originalText=label)
                self.data["elements"][3]["isDeleted"] = True
                self.data["elements"][2]["boundElements"].pop(0)
                self.data["elements"].append({**self.data["elements"][1], "id": "free",
                                              "containerId": None, "x": 900})
                updated = self.folder / f"updated-{encoding}.md"
                self.cli("convert", self.write("update.json"), updated, "--template", note)
                raw = updated.read_bytes().decode()
                self.assertIn("保存 🚀\r\nCafé ^text1", raw)
                self.assertIn("Café ^free", raw)
                self.assertNotIn(" ^circle_text1", raw)
                self.assertIn("My notes\r\n", raw)
                self.assertTrue(raw.endswith("Footer\r\n"))
                self.assertIn("```" + encoding + "\r\n", raw)
                self.assertFalse(self.report("validate", updated)["errors"])
                decoded = self.folder / f"{encoding}.json"
                self.cli("convert", updated, decoded)
                self.assertEqual(json.loads(decoded.read_text()), self.data)
                self.cli("convert", self.original, updated, status=1)
                self.assertEqual(raw, updated.read_bytes().decode())

    def test_conflicting_markdown_edit(self):
        note = self.folder / "note.excalidraw.md"
        self.cli("convert", self.original, note)
        note.write_text(note.read_text().replace("Request ^text1", "Other ^text1"))
        self.data["elements"][1].update(text="Changed", originalText="Changed")
        out = self.folder / "conflict.md"
        self.cli("convert", self.write("edited.json"), out, "--template", note, status=1)
        self.assertFalse(out.exists())

    def test_bad_input_does_not_create_output(self):
        for body in ("missing drawing", "## Drawing\n```compressed-json\n!\n```\n"):
            note = self.folder / "broken.md"
            note.write_text(body)
            out = self.folder / "new.json"
            self.cli("convert", note, out, status=1)
            self.assertFalse(out.exists())

    @unittest.skipUnless(os.getenv("EXCALIDRAW_RENDER") == "1", "requires Playwright and Chromium")
    def test_browser_preview_from_disk(self):
        from playwright.sync_api import sync_playwright, expect

        note = self.folder / "note.excalidraw.md"
        self.cli("convert", self.original, note, "--encoding", "compressed-json")
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 360, "height": 700})
            page.goto((ROOT / "references/render_template.html").as_uri())
            expect(page).to_have_url((ROOT / "index.html").as_uri())
            with page.expect_file_chooser() as chooser:
                page.get_by_role("button", name="Choose file").click()
            chooser.value.set_files(self.original)
            expect(page.get_by_role("img", name=self.original.name)).to_be_visible(timeout=130000)
            initial = page.locator("#drawing").bounding_box()
            self.assertLessEqual(initial["width"], 360)
            page.get_by_role("button", name="Zoom in").click()
            self.assertGreater(page.locator("#drawing").bounding_box()["width"], initial["width"])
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
            browser.close()

    @unittest.skipUnless(os.getenv("EXCALIDRAW_RENDER") == "1", "requires Playwright and Chromium")
    def test_render_native_and_compressed(self):
        md = self.folder / "drawing.excalidraw.md"
        self.cli("convert", self.original, md, "--encoding", "compressed-json")
        images = []
        for path in (self.original, md):
            self.cli("render", path, "--scale", "1")
            png = path.with_suffix(".png").read_bytes()
            self.assertTrue(png.startswith(b"\x89PNG\r\n\x1a\n"))
            self.assertEqual(png[25], 6, "expected RGBA output for a transparent canvas")
            self.assertGreater(len(png), 1000)
            images.append(png)
        self.assertEqual(*images)


if __name__ == "__main__":
    unittest.main()
