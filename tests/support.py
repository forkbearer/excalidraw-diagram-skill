"""Exercise the public commands using temporary drawings built from the skill's templates."""

import json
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


class WorkflowCase(unittest.TestCase):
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
        script = ROOT / "scripts" / f"{operation}_excalidraw.py"
        result = subprocess.run([sys.executable, script, *args], cwd=self.folder,
                                text=True, capture_output=True, timeout=150)
        self.assertEqual(result.returncode, status, result.stderr + result.stdout)
        self.assertNotIn("Traceback", result.stderr)
        return result.stdout

    def report(self, operation, *args, status=0):
        return json.loads(self.cli(operation, *args, "--json", status=status))
