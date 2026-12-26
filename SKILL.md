---
name: excalidraw-diagram
description: Create, explain, edit, validate, or compare Excalidraw diagrams. Use for editable system design icons, workflow, architecture and system design visuals or work with .excalidraw, .excalidraw.json and Obsidian .excalidraw.md files.
---

# Excalidraw Diagrams

## Reuse approved Foundry icons

Run `python3 scripts/foundry_icons.py` from this skill directory to list bundled designs. When the user requests their connected workspace library, add `--cloud` to include the latest approved snapshots. Use `--icon "Redis" --output /path/to/new.excalidraw` to retrieve a drawing. The helper reads the local workspace key without printing it. Never include credentials in a drawing or command argument. Drafts remain excluded.

## Choose the operation

Resolve paths relative to this skill directory. Use absolute paths for the user's files.

| Request | Start here |
|---|---|
| Icon | For a reusable component icon or library item, follow the [icon generation prompt](references/icon-design.md). Generate one component at a time. |
| Create | Follow the design process below. For an interview or high-level system design, also use [system-design.md](references/system-design.md). Default to editable `.excalidraw`. |
| Understand | Run `scripts/inspect_excalidraw.py` and explain the main flow, evidence and uncertainties. For a structural audit use `scripts/validate_excalidraw.py`. |
| Modify | Inspect the affected elements, preserve existing IDs and visual conventions, edit only the requested scope, then validate and render. |
| Compare | Run `scripts/compare_excalidraw.py` on the two files. Explain how the changes affect behavior. Render both for layout questions. |

Read [operations.md](references/operations.md) for existing diagrams, CLI details and Obsidian conversion. Keep raw scene data out of the conversation unless specifically needed. For large tasks or optional delegation see [context-management.md](references/context-management.md).

For read-only requests, finish after reporting findings. The following design rules apply to creation and requested redesigns. Preserve the original diagram's styling on localized edits.

## Create or redesign a diagram

1. Use the [design principles](references/design-principles.md) to choose the level of detail and explain the topology. Verify technical behavior and distinguish real evidence from illustrative examples.
2. Choose [visual patterns](references/visual-patterns.md) and [palette colors](references/color-palette.md) for the relationships, layout and legend.
3. Build the editable scene using the [JSON schema](references/json-schema.md) and [element templates](references/element-templates.md). Keep IDs stable and bindings reciprocal. Build [large diagrams](references/design-principles.md#large-diagrams) in sections.
4. Validate and render the result, then review the [quality checklist](references/design-principles.md#quality-checklist).

## Validate and render

Run from the skill directory after [setting up the Python tools](README.md#set-up-the-python-tools).

After creating or modifying a drawing, check its structure and export a PNG to a fresh path. Fix new structural errors before rendering. Report pre-existing issues outside the requested change separately.

```bash
uv run python scripts/validate_excalidraw.py "/path/to/diagram.excalidraw"
uv run python scripts/render_excalidraw.py "/path/to/diagram.excalidraw" -o "/path/to/preview.png"
```

Open the PNG and trace the intended flow. Check arrow endpoints, routing, text clipping, overlaps, spacing, visual hierarchy and readability at export size. Confirm that technical examples support the flow and that edits preserve unrelated elements. Correct any defects in the source, validate, render and inspect again until the diagram reads clearly.

Return the editable drawing and report any remaining issues. For interactive inspection, open [index.html](index.html) locally and select the drawing.
