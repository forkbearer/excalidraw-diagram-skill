"""Exercise the public commands from outside the repository."""

import json
import unittest

from support import ROOT, WorkflowCase, example


class Workflows(WorkflowCase):
    def test_bundled_examples(self):
        examples = ROOT / "examples"
        for name in ("simple-flow.excalidraw", "system-design.excalidraw", "obsidian.excalidraw.md"):
            with self.subTest(name=name):
                result = self.report("validate", examples / name)
                self.assertFalse(result["errors"] or result["warnings"])
        decoded = self.folder / "decoded.excalidraw"
        self.cli("convert", examples / "obsidian.excalidraw.md", decoded)
        self.assertEqual(json.loads(decoded.read_text()),
                         json.loads((examples / "simple-flow.excalidraw").read_text()))
        flow = self.report("inspect", examples / "system-design.excalidraw")
        self.assertEqual([(c["start"], c["end"]) for c in flow["connections"] if c["start"]],
                         [("api", "queue"), ("queue", "worker"), ("worker", "receiver")])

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

    def test_wrapping_does_not_change_component_identity(self):
        label = self.data["elements"][1]
        label.update(text="Send request", originalText="Send request")
        before = self.write("before.json")
        label["text"] = " Send\n  request "
        after = self.write("after.json")
        self.assertIn("Send request", self.cli("inspect", after))
        self.assertFalse(self.report("compare", before, after)["changed_components"])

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

    def test_template_allows_only_existing_binding_issues(self):
        arrow = self.data["elements"][4]
        arrow["endBinding"] = None
        original = self.write("stale.json")
        note = self.folder / "baseline.md"
        self.cli("convert", original, note)
        self.data["elements"][1].update(text="Retry", originalText="Retry")
        updated = self.folder / "edited.md"
        self.cli("convert", self.write("edited.json"), updated, "--template", note)
        self.assertIn("Retry ^text1", updated.read_text())
        self.assertEqual(self.report("validate", updated, status=1)["errors"],
                         self.report("validate", original, status=1)["errors"])

        arrow["startBinding"] = None
        rejected = self.folder / "rejected.md"
        self.cli("convert", self.write("broken.json"), rejected, "--template", note, status=1)
        self.assertFalse(rejected.exists())

    def test_group_warning_is_not_a_binding_error(self):
        note = self.folder / "original.md"
        self.cli("convert", self.original, note)
        self.data["elements"][0]["groupIds"] = ["one"]
        updated = self.folder / "updated.md"
        self.cli("convert", self.write("group.json"), updated, "--template", note)
        result = self.report("validate", updated)
        self.assertFalse(result["errors"])
        self.assertIn("only active member", result["warnings"][0])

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


if __name__ == "__main__":
    unittest.main()
