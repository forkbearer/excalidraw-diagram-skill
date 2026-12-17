"""Check scene geometry, membership and both sides of Excalidraw bindings."""

import json
import sys
from collections import defaultdict
from dataclasses import dataclass

from scene import load, parser, run


def valid_id(value):
    return isinstance(value, str) and bool(value.strip())


def finite(value):
    return type(value) in (int, float) and abs(value) <= sys.float_info.max


def geometry(e):
    for key in ("x", "y", "width", "height", "angle"):
        if not finite(e.get(key, 0 if key == "angle" else None)):
            yield f"{key} must be a finite number"
        elif key in ("width", "height") and e[key] < 0:
            yield f"negative {key}"
    if e.get("type") in ("arrow", "line", "freedraw"):
        points = e.get("points")
        minimum = 1 if e["type"] == "freedraw" else 2
        if not isinstance(points, list) or len(points) < minimum:
            yield f"expected at least {minimum} points"
        elif any(not isinstance(p, list) or len(p) != 2 or not all(map(finite, p)) for p in points):
            yield "invalid points, expected finite [x, y] pairs"
    elif e.get("type") in ("ellipse", "diamond", "rectangle", "frame", "image"):
        if e.get("width") == 0 or e.get("height") == 0:
            yield "zero-size shape"


@dataclass
class Validation:
    errors: list[str]
    group_warnings: list[str]
    binding_issues: list[str]

    @property
    def warnings(self):
        """Readers can use forward links even when the reverse index is stale."""
        return self.group_warnings + self.binding_issues


def validate(scene):
    errors, warnings = [], []
    active, seen = {}, set()
    groups = defaultdict(list)
    for i, e in enumerate(scene.data["elements"]):
        uid = e.get("id")
        if not valid_id(uid):
            errors.append(f"elements[{i}] has no valid ID")
            continue
        if uid in seen:
            errors.append(f"{uid}: duplicate ID")
        seen.add(uid)
        if e.get("isDeleted"):
            continue
        active[uid] = e
        if not valid_id(e.get("type")):
            errors.append(f"{uid}: missing element type")
        if e.get("type") == "text" and not isinstance(e.get("text"), str):
            errors.append(f"{uid}: invalid text")
        if e.get("type") in ("arrow", "line"):
            for key in ("startArrowhead", "endArrowhead", "strokeStyle"):
                if key in e and not (valid_id(e[key]) or (key != "strokeStyle" and e[key] is None)):
                    errors.append(f"{uid}: invalid {key}")
        if e.get("name") is not None and not isinstance(e["name"], str):
            errors.append(f"{uid}: invalid name")
        errors.extend(f"{uid}: {problem}" for problem in geometry(e))
        ids = e.get("groupIds", [])
        if not isinstance(ids, list) or not all(map(valid_id, ids)):
            errors.append(f"{uid}: invalid groupIds")
        else:
            if len(set(ids)) != len(ids):
                errors.append(f"{uid}: repeated group ID")
            for group in set(ids):
                groups[group].append(uid)
    if not active:
        errors.append("No active elements")
    for group, members in groups.items():
        if len(members) == 1:
            warnings.append(f"{members[0]}: only active member of group {group}")

    # Compare the forward links to the reverse index without scanning all pairs.
    forward, reverse = set(), set()

    def target(uid, key, ref):
        if not valid_id(ref) or ref not in active:
            errors.append(f"{uid}: {key} references missing or deleted element {ref!r}")
        elif ref == uid:
            errors.append(f"{uid}: {key} references itself")
        else:
            return active[ref]

    for uid, e in active.items():
        if e.get("frameId") is not None:
            frame = target(uid, "frameId", e["frameId"])
            if frame and frame.get("type") not in ("frame", "magicframe"):
                errors.append(f"{uid}: frameId points to a non-frame")
        for key in ("containerId", "startBinding", "endBinding"):
            binding = e.get(key)
            if binding is None:
                continue
            if key == "containerId":
                ref = binding
                if e.get("type") != "text":
                    errors.append(f"{uid}: only text can have a containerId")
            else:
                if not isinstance(binding, dict) or e.get("type") not in ("line", "arrow"):
                    errors.append(f"{uid}: invalid {key}")
                    continue
                ref = binding.get("elementId")
            if target(uid, key, ref):
                forward.add((ref, uid))

        links = e.get("boundElements")
        if links is None:
            continue
        if not isinstance(links, list):
            errors.append(f"{uid}: boundElements must be an array or null")
            continue
        for link in links:
            if not isinstance(link, dict):
                errors.append(f"{uid}: invalid boundElements entry")
                continue
            ref = link.get("id")
            child = target(uid, "boundElements", ref)
            if child:
                if child.get("type") != link.get("type"):
                    errors.append(f"{uid}: incorrect binding type for {ref}")
                if (uid, ref) in reverse:
                    errors.append(f"{uid}: duplicate boundElements entry for {ref}")
                reverse.add((uid, ref))
    binding_issues = []
    for parent, child in sorted(forward - reverse):
        binding_issues.append(f"{parent}: missing boundElements entry for {child}")
    for parent, child in sorted(reverse - forward):
        binding_issues.append(f"{child}: missing binding back to {parent}")
    return Validation(errors, warnings, binding_issues)


def checked(scene):
    result = validate(scene)
    if result.errors:
        raise ValueError(f"{len(result.errors)} structural issue(s), first: {result.errors[0]}. "
                         "Run validate_excalidraw.py for details.")
    return result


def main():
    args = parser(__doc__).parse_args()
    scene = load(args.input)
    result = validate(scene)
    errors = result.errors + result.binding_issues
    warnings = result.group_warnings
    if args.json:
        print(json.dumps({"errors": errors, "warnings": warnings}, ensure_ascii=False))
    else:
        for message in errors:
            print("Error:", message)
        for message in warnings:
            print("Warning:", message)
        print(f"{len(scene.elements)} active elements, {len(errors)} errors, {len(warnings)} warnings")
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    run(main)
