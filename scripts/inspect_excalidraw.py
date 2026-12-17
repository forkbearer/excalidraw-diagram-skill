"""Summarize components, labels and explicit connections without dumping scene JSON."""

import json
import math
from collections import Counter, defaultdict

from scene import load, parser, run
from validate_excalidraw import checked


def contains_center(shape, label):
    """Check the label center in the local coordinate system of a rotated shape."""
    x = label["x"] + label["width"] / 2 - shape["x"] - shape["width"] / 2
    y = label["y"] + label["height"] / 2 - shape["y"] - shape["height"] / 2
    angle = shape.get("angle", 0)
    c, s = math.cos(angle), math.sin(angle)
    u = abs(2 * (x * c + y * s) / shape["width"])
    v = abs(2 * (y * c - x * s) / shape["height"])
    if shape["type"] == "ellipse":
        return u * u + v * v <= 1
    if shape["type"] == "diamond":
        return u + v <= 1
    return max(u, v) <= 1


def endpoints(e):
    return [(e.get(key) or {}).get("elementId") for key in ("startBinding", "endBinding")]


def summarize(scene):
    warnings = checked(scene).warnings
    elements = scene.elements
    links = [e for e in elements if e["type"] == "arrow" or
             (e["type"] == "line" and any(endpoints(e)))]
    link_ids = {e["id"] for e in links}
    targets = {uid for e in links for uid in endpoints(e) if uid}
    nodes = [e for e in elements if e["id"] in targets or
             e["type"] in ("rectangle", "diamond", "ellipse", "frame", "magicframe",
                           "image", "embeddable", "iframe")]
    shapes = [e for e in nodes if e["type"] in ("rectangle", "diamond", "ellipse")]
    labels = defaultdict(list)
    guesses = defaultdict(list)
    notes = []

    for e in elements:
        if e["type"] != "text" or e["id"] in targets:
            continue
        if e.get("containerId"):
            labels[e["containerId"]].append(e)
            continue
        candidates = [s for s in shapes if contains_center(s, e)]
        if candidates:
            smallest = min(candidates, key=lambda s: s["width"] * s["height"])
            guesses[smallest["id"]].append(e)
        else:
            notes.append(e)

    components = []
    for node in nodes:
        uid = node["id"]
        explicit = labels[uid]
        nearby = guesses[uid]
        inferred = not explicit and len(nearby) == 1
        if not inferred:
            notes.extend(nearby)
        attached = nearby if inferred else explicit
        label = "\n".join(t["text"] for t in attached)
        if not label:
            label = node["text"] if node["type"] == "text" else node.get("name") or ""
        components.append(dict(id=uid, type=node["type"], label=label,
                               label_ids=[t["id"] for t in attached], inferred=inferred))

    connections = []
    for e in links:
        start, end = endpoints(e)
        texts = labels[e["id"]]
        connections.append(dict(id=e["id"], start=start, end=end,
                                start_head=e.get("startArrowhead"),
                                end_head=e.get("endArrowhead", "arrow" if e["type"] == "arrow" else None),
                                style=e.get("strokeStyle", "solid"),
                                label="\n".join(t["text"] for t in texts),
                                label_ids=[t["id"] for t in texts]))
    known = link_ids | {n["id"] for n in components}
    for uid, attached in labels.items():
        if uid not in known:
            notes.extend(attached)
    return dict(counts=dict(Counter(e["type"] for e in elements)), components=components, warnings=warnings,
                connections=connections, notes=[dict(id=e["id"], text=e["text"]) for e in notes])


def normalized(text):
    return " ".join(text.split())


def compact(text, limit=90):
    text = normalized(text)
    return text if len(text) <= limit else text[:limit - 1] + "…"


def connection_text(edge, names):
    left, right = edge["start_head"], edge["end_head"]
    symbol = ("<" if left else "") + ("--" if edge["style"] == "dashed" else "-") + (">" if right else "")
    details = [edge["label"]]
    if edge["style"] != "solid":
        details.append(edge["style"])
    if left not in (None, "arrow") or right not in (None, "arrow"):
        details.append(f"heads {left}/{right}")
    note = ", ".join(filter(None, details))
    source, dest = (names.get(edge[k], edge[k] or "?") for k in ("start", "end"))
    return f"{source} {symbol} {dest}" + (f" ({note})" if note else "")


def report(summary):
    for warning in summary["warnings"]:
        print("Warning:", warning)
    print("Active elements:", ", ".join(f"{k} × {v}" for k, v in summary["counts"].items()))
    names = {}
    print("Components:")
    for node in summary["components"]:
        uid = node["id"]
        label = compact(node["label"])
        names[uid] = label or uid
        suffix = " [inferred]" if node["inferred"] else ""
        print(f"  {uid} ({node['type']}) {label}{suffix}")
    print("Connections:")
    for edge in summary["connections"]:
        print(f"  {edge['id']}  {compact(connection_text(edge, names), 230)}")
    if summary["notes"]:
        print("Other text:")
        for note in summary["notes"]:
            print(f"  {note['id']}  {compact(note['text'])}")


def main():
    cli = parser(__doc__)
    cli.add_argument("--element", action="append", metavar="ID", help="Show selected elements in full, repeatable")
    args = cli.parse_args()
    scene = load(args.input)
    if args.element:
        by_id = {e.get("id"): e for e in scene.elements if isinstance(e.get("id"), str)}
        missing = set(args.element) - by_id.keys()
        if missing:
            raise ValueError(f"Unknown active IDs: {', '.join(sorted(missing))}")
        print(json.dumps([by_id[uid] for uid in args.element], ensure_ascii=False, indent=2))
        return
    summary = summarize(scene)
    if args.json:
        print(json.dumps(summary, ensure_ascii=False))
    else:
        report(summary)


if __name__ == "__main__":
    run(main)
