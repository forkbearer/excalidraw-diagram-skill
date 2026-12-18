import os
import unittest

from support import WorkflowCase


@unittest.skipUnless(os.getenv("EXCALIDRAW_RENDER") == "1", "requires Playwright and Chromium")
class Renderer(WorkflowCase):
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
