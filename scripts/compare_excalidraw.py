"""Compare visible components, connections and notes in two Excalidraw scenes."""

import json
from collections import Counter, defaultdict
from pathlib import Path

from inspect_excalidraw import compact, connection_text, summarize
from scene import load, parser, run


def normalized(text):
    return " ".join(text.split())


def match_nodes(before, after):
    """Preserve identity across renames, then pair unique labels across redraws."""
    matches = {uid: uid for uid in before.keys() & after.keys()}

    def by_label(nodes, used, heading):
        index = defaultdict(list)
        for uid, node in nodes.items():
            text = node["label"].strip()
            label = normalized(text.split("\n", 1)[0] if heading else text)
            if uid not in used and label:
                index[label].append(uid)
        return index

    for heading in (False, True):
        old = by_label(before, matches, heading)
        new = by_label(after, set(matches.values()), heading)
        for label in old.keys() & new.keys():
            if len(old[label]) == len(new[label]) == 1:
                matches[old[label][0]] = new[label][0]
    return matches


def describe(node):
    return f"{node['type']} {normalized(node['label'])} [{node['id']}]"


def diff(before, after):
    old, new = ({n["id"]: n for n in s["components"]} for s in (before, after))
    matches = match_nodes(old, new)
    paired = set(matches.values())
    result = {
        "removed_components": [describe(n) for uid, n in old.items() if uid not in matches],
        "added_components": [describe(n) for uid, n in new.items() if uid not in paired],
        "changed_components": [],
    }
    for uid, dest in sorted(matches.items()):
        a, b = old[uid], new[dest]
        if a["type"] != b["type"] or normalized(a["label"]) != normalized(b["label"]):
            result["changed_components"].append(f"{describe(a)} → {describe(b)}")

    # Compare using stable identities, then report each side's original labels and IDs.
    old_names = {uid: describe(n) for uid, n in old.items()}
    new_names = {uid: describe(n) for uid, n in new.items()}
    new_ids = {dest: uid for uid, dest in matches.items()}

    def connections(summary, aliases):
        counts = Counter()
        for edge in summary["connections"]:
            e = {**edge, "label": normalized(edge["label"])}
            for key in ("start", "end"):
                e[key] = aliases.get(e[key], e[key])
            # Normalize a reversed point order with an equivalent arrowhead.
            if (e["start_head"] and not e["end_head"]) or (
                e["start_head"] == e["end_head"] and
                (e["start"] or "") > (e["end"] or "")
            ):
                e["start"], e["end"] = e["end"], e["start"]
                e["start_head"], e["end_head"] = e["end_head"], e["start_head"]
            counts[(e["start"], e["end"], e["start_head"],
                    e["end_head"], e["style"], e["label"])] += 1
        return counts

    def display(changes, names):
        keys = ("start", "end", "start_head", "end_head", "style", "label")
        return sorted(connection_text(dict(zip(keys, edge)), names) for edge in changes.elements())

    old_edges, new_edges = connections(before, {}), connections(after, new_ids)
    result["removed_connections"] = display(old_edges - new_edges, old_names)
    result["added_connections"] = display(new_edges - old_edges,
                                           {new_ids.get(k, k): v for k, v in new_names.items()})
    old_notes, new_notes = (Counter(normalized(n["text"]) for n in s["notes"]) for s in (before, after))
    result["removed_notes"] = sorted((old_notes - new_notes).elements())
    result["added_notes"] = sorted((new_notes - old_notes).elements())
    return result


def main():
    cli = parser(__doc__)
    cli.add_argument("after", type=Path, help="Second diagram")
    args = cli.parse_args()
    before, after = (summarize(load(p)) for p in (args.input, args.after))
    result = diff(before, after)
    caveats = [f"{path}: {warning}" for path, summary in ((args.input, before), (args.after, after))
               for warning in summary["warnings"]]
    if any(n["inferred"] for s in (before, after) for n in s["components"]):
        caveats.append("Some labels were inferred from position. Check them with inspect_excalidraw.py.")
    if result["added_components"] and result["removed_components"]:
        caveats.append("A component with a new ID and a new label can appear as a removal and an addition.")
    if any(not e["start"] or not e["end"] for s in (before, after) for e in s["connections"]):
        caveats.append("Unbound endpoints appear as ?. Check their destinations visually.")
    if args.json:
        print(json.dumps({**result, "warnings": caveats}, ensure_ascii=False))
        return
    for key, items in result.items():
        if items:
            print(key.replace("_", " ").capitalize() + ":")
            for item in items:
                print("  " + compact(item, 280))
    if not any(result.values()):
        print("No component, connection or note changes detected.")
    for message in caveats:
        print("Warning:", message)


if __name__ == "__main__":
    run(main)
