"""Render native or Obsidian Excalidraw drawings to PNG. See README.md for setup."""

from __future__ import annotations

import argparse
import base64
import hashlib
import sys
import tempfile
from pathlib import Path
from urllib.request import urlopen

from scene import load, run
from validate_excalidraw import checked


def export_bundle(url: str, sha256: str) -> bytes:
    """Cache the standalone, versioned browser module across preview iterations."""
    digest = base64.b64decode(sha256, validate=True).hex()
    cache = Path.home() / ".cache" / "excalidraw-diagram"
    path = cache / f"{digest}.mjs"
    if path.is_file():
        content = path.read_bytes()
        if hashlib.sha256(content).hexdigest() == digest:
            return content
    with urlopen(url, timeout=90) as response:
        content = response.read()
    if hashlib.sha256(content).hexdigest() != digest:
        raise ValueError(f"Unexpected checksum for {url}. Check the renderer dependency.")
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=cache, delete=False) as tmp:
        tmp.write(content)
    Path(tmp.name).replace(path)
    return content


def compute_bounding_box(elements: list[dict]) -> tuple[float, float, float, float]:
    """Compute the bounding box of the active elements supplied by Scene."""
    min_x = float("inf")
    min_y = float("inf")
    max_x = float("-inf")
    max_y = float("-inf")

    for el in elements:
        x = el.get("x", 0)
        y = el.get("y", 0)
        w = el.get("width", 0)
        h = el.get("height", 0)

        # For arrows/lines, points array defines the shape relative to x,y
        if el.get("type") in ("arrow", "line") and "points" in el:
            for px, py in el["points"]:
                min_x = min(min_x, x + px)
                min_y = min(min_y, y + py)
                max_x = max(max_x, x + px)
                max_y = max(max_y, y + py)
        else:
            min_x = min(min_x, x)
            min_y = min(min_y, y)
            max_x = max(max_x, x + abs(w))
            max_y = max(max_y, y + abs(h))

    if min_x == float("inf"):
        return (0, 0, 800, 600)

    return (min_x, min_y, max_x, max_y)


def render(
    excalidraw_path: Path,
    output_path: Path | None = None,
    scale: int = 2,
    max_width: int = 1920,
) -> Path:
    """Render an .excalidraw file to PNG. Returns the output PNG path."""
    scene = load(excalidraw_path)
    for warning in checked(scene).warnings:
        print("Warning:", warning, file=sys.stderr)
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        print("ERROR: playwright not installed.", file=sys.stderr)
        print("Run from the skill directory: uv sync --locked && uv run playwright install chromium", file=sys.stderr)
        sys.exit(1)

    # Compute viewport size from element bounding box
    elements = scene.elements
    min_x, min_y, max_x, max_y = compute_bounding_box(elements)
    padding = 80
    diagram_w = max_x - min_x + padding * 2
    diagram_h = max_y - min_y + padding * 2

    # Cap viewport width, let height be natural
    vp_width = min(int(diagram_w), max_width)
    vp_height = max(int(diagram_h), 600)

    # Output path
    if output_path is None:
        output_path = excalidraw_path.with_suffix(".png")

    template_path = Path(__file__).resolve().parents[1] / "web" / "render_template.html"
    if not template_path.exists():
        print(f"ERROR: Template not found at {template_path}", file=sys.stderr)
        sys.exit(1)

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True)
        except Exception as e:
            if "Executable doesn't exist" in str(e) or "browserType.launch" in str(e):
                print("ERROR: Chromium not installed for Playwright.", file=sys.stderr)
                print("Run from the skill directory: uv run playwright install chromium", file=sys.stderr)
                sys.exit(1)
            raise

        page = browser.new_page(
            viewport={"width": vp_width, "height": vp_height},
            device_scale_factor=scale,
        )

        try:
            # Chromium needs interception enabled before navigating to a local file.
            page.route("**/export.mjs", lambda route: route.fulfill(
                body=bundle, content_type="application/javascript",
                headers={"Access-Control-Allow-Origin": "*"},
            ))
            page.goto(template_path.as_uri() + "#render")
            bundle = export_bundle(**page.evaluate("exportModule"))
            page.evaluate("data => window.renderDiagram(data)", {**scene.data, "elements": elements})
            page.locator("body > svg").screenshot(path=str(output_path), omit_background=True)
        except Error as exc:
            raise ValueError(f"Render failed: {exc}") from exc
        finally:
            browser.close()

    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Render Excalidraw JSON to PNG")
    parser.add_argument("input", type=Path, help="Excalidraw JSON or Obsidian .excalidraw.md")
    parser.add_argument("--output", "-o", type=Path, default=None, help="Output PNG path (default: same name with .png)")
    parser.add_argument("--scale", "-s", type=int, default=2, help="Device scale factor (default: 2)")
    parser.add_argument("--width", "-w", type=int, default=1920, help="Max viewport width (default: 1920)")
    args = parser.parse_args()

    if not args.input.exists():
        print(f"ERROR: File not found: {args.input}", file=sys.stderr)
        sys.exit(1)

    png_path = render(args.input, args.output, args.scale, args.width)
    print(str(png_path))


if __name__ == "__main__":
    run(main)
