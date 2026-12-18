"""Convert native scenes and Obsidian drawings, optionally using an existing note as a template."""

import argparse
import json
import re
import sys
from pathlib import Path

from scene import codec, load, run
from validate_excalidraw import checked


def text_index(scene):
    labels = {}
    for e in scene.elements:
        if e["type"] != "text":
            continue
        value = next((e.get(k) for k in ("rawText", "originalText", "text") if e.get(k) is not None))
        if not isinstance(value, str):
            raise ValueError(f"Expected plain text for {e['id']}")
        labels[e["id"]] = value
    return labels


def sync_index(prefix, previous, current, nl):
    """Change only known text blocks. Preserve prose, links, and embedded file sections."""
    heading = re.search(r"^#{1,6}[ \t]+Text Elements[ \t]*\r?\n", prefix, re.M)
    if current == previous:
        return prefix
    if not heading:
        raise ValueError("Cannot safely update a note without a Text Elements heading")

    def entry(text, uid):
        return text.replace("\r\n", "\n").replace("\n", nl) + " ^" + uid

    body = prefix[heading.end():]
    edits = []
    for uid, text in previous.items():
        if current.get(uid) == text:
            continue
        pattern = r"^" + re.escape(entry(text, uid)) + r"(?=\r?$)"
        matches = list(re.finditer(pattern, body, re.M))
        if len(matches) != 1:
            raise ValueError(f"Ambiguous or modified Markdown text for {uid}. Reconcile it in Obsidian first.")
        match = matches[0]
        replacement = entry(current[uid], uid) if uid in current else ""
        edits.append((match.start(), match.end(), replacement))
    for start, end, value in sorted(edits, reverse=True):
        body = body[:start] + value + body[end:]
    added = "".join(entry(text, uid) + nl * 2 for uid, text in current.items() if uid not in previous)
    return prefix[:heading.end()] + added + body


def markdown(scene, template, encoding):
    if template:
        note, block = template.note, template.block
        if not block:
            raise ValueError("Expected an Obsidian .md template")
        prefix, suffix = note[:block.start()], note[block.end():]
        nl = "\r\n" if "\r\n" in note else "\n"
        encoding = encoding or block["format"]
        opening = note[block.start():block.start("body")].replace(block["format"], encoding, 1)
        closing = note[block.end("body"):block.end()]
        previous = text_index(template)
    else:
        nl, encoding = "\n", encoding or "json"
        prefix = ("---\nexcalidraw-plugin: parsed\ntags: [excalidraw]\n---\n\n"
                  "# Excalidraw Data\n\n## Text Elements\n\n%%\n")
        opening = "## Drawing\n```" + encoding + nl
        closing, suffix, previous = "```", "\n%%\n", {}
    current = text_index(scene)
    if template:
        old = {e["id"]: e for e in template.elements if e["type"] == "text"}
        for e in scene.elements:
            uid = e["id"]
            if uid in old and uid in current and previous[uid] == current[uid]:
                # Rewrapping changes line breaks but leaves the indexed text intact.
                if e["text"].split() != old[uid]["text"].split():
                    raise ValueError(f"{uid}: update originalText and rawText alongside text")
    for uid, text in current.items():
        if previous.get(uid) == text:
            continue
        if not re.fullmatch(r"[\w-]+", uid, re.ASCII):
            raise ValueError(f"Use a block-safe text ID (letters, digits, hyphens or underscores): {uid}")
    prefix = sync_index(prefix, previous, current, nl)
    if encoding == "compressed-json":
        # ASCII JSON escapes keep astral characters safe in Python's LZ-String port.
        payload = codec().compressToBase64(json.dumps(scene.data, separators=(",", ":"), allow_nan=False))
        body = (nl * 2).join(payload[i:i + 256] for i in range(0, len(payload), 256))
    else:
        body = json.dumps(scene.data, ensure_ascii=False, indent=2, allow_nan=False).replace("\n", nl)
    return prefix + opening + body + nl + closing + suffix


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("input", type=Path)
    cli.add_argument("output", type=Path, help="New .excalidraw, .json or .excalidraw.md file")
    cli.add_argument("--template", type=Path, help="Preserve this Obsidian note around the edited drawing")
    cli.add_argument("--encoding", choices=("json", "compressed-json"), help="Markdown drawing encoding")
    args = cli.parse_args()
    scene = load(args.input)
    result = checked(scene)
    for warning in result.warnings:
        print("Warning:", warning, file=sys.stderr)
    if args.output.suffix.lower() == ".md":
        template = scene if scene.note else None
        if args.template:
            template = load(args.template)
            baseline = checked(template)
            new_errors = set(result.binding_issues) - set(baseline.binding_issues)
            if new_errors:
                raise ValueError(sorted(new_errors)[0])
        output = markdown(scene, template, args.encoding)
    elif args.output.suffix.lower() in (".json", ".excalidraw"):
        if args.encoding or args.template:
            cli.error("--encoding and --template require Markdown output")
        output = json.dumps(scene.data, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    else:
        cli.error("Use a .md, .json or .excalidraw output path")
    with args.output.open("x", encoding="utf-8", newline="") as file:
        file.write(output)
    print(args.output)


if __name__ == "__main__":
    run(main)
