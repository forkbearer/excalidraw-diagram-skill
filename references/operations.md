# Working with Excalidraw files

Run these commands from the skill directory. Replace example paths with the actual files. Python 3.11+ works directly for native scenes and uncompressed notes. Use `uv run --project references python` in place of `python3` for compressed notes or rendering. All readers accept `.excalidraw`, `.excalidraw.json` and Obsidian `.excalidraw.md`.

## Understand

```bash
python3 scripts/inspect_excalidraw.py design.excalidraw
python3 scripts/inspect_excalidraw.py design.excalidraw --element api --element request
```

Start with the compact report. Follow one path from input to outcome, then explain important branches or uncertainties. The report lists shapes (including decorative ones), bound arrows, arrows with unknown endpoints, bound lines and other text. A question mark means the file has no binding for that endpoint. Visually check unbound connections, images, and hand-drawn symbols. Use the diagram's own legend to interpret arrow styles.

The inspector uses explicit text bindings first. For unbound text, it considers the smallest enclosing rectangle, ellipse or diamond containing the label center. A single candidate label on an otherwise unlabeled shape is marked inferred. Multiple candidates stay separate. Position is evidence, never a reason to rewrite bindings automatically.

Use `--json` for full labels, element IDs, attached label IDs, notes and warnings. Filter it locally when needed. Repeated `--element` options return just those active elements as JSON, including geometry and bindings.

## Modify

1. Run validation first so existing issues are distinguishable from your changes. Capture a preview for layout-sensitive edits.
2. Inspect the target, its labels, incident arrows and neighboring shapes. Preserve element order, IDs, groups, frames, custom data, embedded files, styling and unrelated content. Use the original coordinate system.
3. For a rename, update `text`, `originalText` and any `rawText` consistently. Preserve deliberate wrapping and markup. For a move, update bound text geometry and arrow points as needed. Points are relative to the arrow origin.
4. For a new connection, update the arrow's endpoint bindings and both shapes' `boundElements`. For a label, pair its `containerId` with a reciprocal text entry. Remove obsolete reverse entries on reconnect or deletion. See [the schema](json-schema.md) and [templates](element-templates.md).
5. Validate and inspect the rendered result using the main skill's render loop. Compare the original and edited scenes if the change could affect other flows. Report the saved path and any unresolved issues.

## Validate

```bash
python3 scripts/validate_excalidraw.py design.excalidraw --json
```

Checks include unique IDs, finite geometry, line points, group membership, frame references, missing or deleted targets and reciprocal text and arrow bindings. Groups are shared IDs, so a single remaining member is a warning. A horizontal or vertical connector may have a zero dimension. Unbound endpoints are legal.

Exit status 1 indicates errors. Warnings alone succeed. Omit `--json` for human-readable results. Malformed input and I/O errors go to stderr. Inspection, comparison and previews tolerate stale reciprocal entries and warn, relying on explicit forward links. The validator does not check visual collisions or the full Excalidraw schema.

## Compare

```bash
python3 scripts/compare_excalidraw.py before.excalidraw after.excalidraw
```

The first argument is the baseline. Compare active shapes by ID, then match unmatched nodes by unique whitespace-normalized label, then unique first line. Repeated or changed names can require visual confirmation when IDs differ. Check whether a shape represents a component or decoration before describing an architectural change.

The report includes component type and label changes, added or removed connections (including arrowheads, direction, stroke style and label), and changes to other text. Parallel connections count separately. It omits position, color and freehand strokes. Use `--json` for untruncated results. A successful comparison exits 0 even when differences exist.

## Obsidian

The converter reads the fenced `json` or `compressed-json` block under a Drawing heading. The embedded drawing supplies the scene. The Markdown text index can contain raw markup or unwrapped text. External vault attachments are not resolved. Prefer an original note as the template so links and surrounding text survive.

```bash
uv run --project references python scripts/convert_excalidraw.py original.excalidraw.md working.excalidraw
```

Edit and validate the working scene, then produce a new note using the original template.

```bash
uv run --project references python scripts/convert_excalidraw.py working.excalidraw edited.excalidraw.md --template original.excalidraw.md
uv run --project references python scripts/validate_excalidraw.py edited.excalidraw.md
```

The template retains frontmatter, surrounding Markdown and drawing encoding. Changed text blocks must match the template's old text and ID. If they diverge, reconcile the note before editing. New notes default to plain JSON. Use `--encoding compressed-json` to compress, or `--encoding json` to decompress. Conversion always writes a new path. Inspect the final note and preview before replacing an original.

```bash
uv run --project references python scripts/convert_excalidraw.py design.excalidraw new.excalidraw.md --encoding compressed-json
```
