"""Shared scene I/O for native Excalidraw and Obsidian drawings."""

import argparse
import json
import re
from dataclasses import dataclass
from pathlib import Path


DRAWING = re.compile(
    r"^#{1,6}[ \t]+Drawing[ \t]*\r?\n(?:[ \t]*\r?\n)*"
    r"^```(?P<format>compressed-json|json)[ \t]*\r?\n"
    r"(?P<body>.*?)^```[ \t]*\r?$", re.MULTILINE | re.DOTALL
)


def codec():
    try:
        from lzstring import LZString
    except ImportError:
        raise ValueError("Compressed notes require lzstring. Run with uv run python … from the skill directory.") from None
    return LZString


def decompress(body):
    lz = codec()
    try:
        decoded = lz.decompressFromBase64("".join(body.split()))
        if not decoded:
            raise ValueError
        # JavaScript LZ-String uses UTF-16 code units, including surrogate pairs.
        return decoded.encode("utf-16-le", "surrogatepass").decode("utf-16-le")
    except (IndexError, KeyError, TypeError, ValueError) as exc:
        raise ValueError("Invalid compressed-json drawing") from exc


@dataclass
class Scene:
    data: dict
    note: str | None = None
    block: re.Match | None = None

    @property
    def elements(self):
        return [e for e in self.data["elements"] if not e.get("isDeleted")]


def load(path: Path) -> Scene:
    try:
        raw = path.read_bytes().decode("utf-8-sig")
        note = block = None
        if path.suffix.lower() == ".md":
            note = raw
            matches = list(DRAWING.finditer(note))
            if len(matches) != 1:
                raise ValueError("Expected one Drawing heading with a json or compressed-json fence")
            block = matches[0]
            raw = block["body"]
            if block["format"] == "compressed-json":
                raw = decompress(raw)
        data = json.loads(raw)
        if not isinstance(data, dict) or data.get("type") != "excalidraw":
            raise ValueError("Expected an Excalidraw scene object")
        if not isinstance(data.get("elements"), list) or not data["elements"]:
            raise ValueError("Expected a nonempty elements array")
        if not all(isinstance(e, dict) for e in data["elements"]):
            raise ValueError("Every element must be an object")
        return Scene(data, note, block)
    except ValueError as exc:
        raise ValueError(f"{path}: {exc}") from exc


def run(main):
    try:
        main()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Error: {exc}") from None


def parser(description):
    cli = argparse.ArgumentParser(description=description)
    cli.add_argument("input", type=Path, help="Excalidraw JSON or Obsidian .excalidraw.md")
    cli.add_argument("--json", action="store_true", help="Print machine-readable output")
    return cli
