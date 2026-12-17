---
name: excalidraw-diagram
description: Create, explain, edit, validate, or compare Excalidraw diagrams. Use for workflow, architecture and system design visuals or work with .excalidraw, .excalidraw.json and Obsidian .excalidraw.md files.
---

# Excalidraw Diagrams

## Choose the operation

Resolve paths relative to this skill directory. Use absolute paths for the user's files. For setup see [README.md](README.md).

| Request | Start here |
|---|---|
| Create | Follow the design process below. For an interview or high-level system design, also use [system-design.md](references/system-design.md). Default to editable `.excalidraw`. |
| Understand | Run `scripts/inspect_excalidraw.py` and explain the main flow, evidence and uncertainties. For a structural audit use `scripts/validate_excalidraw.py`. |
| Modify | Inspect the affected elements, preserve existing IDs and visual conventions, edit only the requested scope, then validate and render. |
| Compare | Run `scripts/compare_excalidraw.py` on the two files. Explain how the changes affect behavior. Render both for layout questions. |

Read [operations.md](references/operations.md) for existing diagrams, CLI details and Obsidian conversion. Keep raw scene data out of the conversation unless specifically needed. For large tasks or optional delegation see [context-management.md](references/context-management.md).

For read-only requests, finish after reporting findings. The following design rules apply to creation and requested redesigns. Preserve the original diagram's styling on localized edits.

## Create or redesign a diagram

1. Read the [design principles](references/design-principles.md). Decide how much detail the reader needs and state which topology best shows the main relationship. A pipeline shows order, a fan-out shows distribution, and a tree shows hierarchy. The structure should still make sense with labels hidden.
2. For technical diagrams, verify API names, formats and behavior. Show concrete evidence such as an actual payload beside the relevant step. Identify illustrative data and assumptions. Keep the overall flow readable at a distance.
3. Plan the layout using the [visual patterns](references/visual-patterns.md) and [color palette](references/color-palette.md). Use free-standing labels for annotations. Reserve shapes for meaningful components. Use solid arrows for synchronous calls and dashed arrows for asynchronous events. Include a legend for architecture diagrams and mixed styles.
4. Build the editable scene using the [JSON schema](references/json-schema.md) and [element templates](references/element-templates.md). Use stable IDs, reciprocal text and arrow bindings, and readable labels without embedded block IDs. Work section by section for large diagrams. Keep cross-section bindings current on both ends.
5. Validate and render the result, then review the [quality checklist](references/design-principles.md#quality-checklist).

## Validate and render

Run commands from the skill directory. For first-time setup, install [uv](https://docs.astral.sh/uv/) and run the following commands.

```bash
uv sync --locked
uv run playwright install chromium
```

After creating or modifying a drawing, check its structure and export a PNG to a fresh path. Fix new structural errors before rendering. Report pre-existing issues outside the requested change separately.

```bash
uv run python scripts/validate_excalidraw.py "/path/to/diagram.excalidraw"
uv run python scripts/render_excalidraw.py "/path/to/diagram.excalidraw" -o "/path/to/preview.png"
```

Open the PNG and trace the intended flow. Check arrow endpoints, routing, text clipping, overlaps, spacing, visual hierarchy and readability at export size. Confirm that technical examples support the flow and that edits preserve unrelated elements. Correct any defects in the source, validate, render and inspect again until the diagram reads clearly.

Return the editable drawing and report any remaining issues. For interactive inspection, open [index.html](index.html) locally and select the drawing.
