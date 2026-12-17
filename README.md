# Excalidraw Diagram Skill

A coding agent skill for creating, understanding, editing and comparing Excalidraw diagrams. It supports native `.excalidraw` and `.excalidraw.json` files as well as plain and compressed Obsidian `.excalidraw.md` drawings.

### Preview a drawing in your browser

1. Clone or download and unzip the repository. Keep the `references` folder next to [index.html](index.html).
2. Double-click `index.html` in the checkout. Opening `references/render_template.html` also takes you to the viewer.
3. Choose a file or drop it anywhere on the page. Use **+** and **−** to zoom, drag to pan, and select **Fit** to see the whole drawing.

The viewer reads files locally and needs no server, Python installation or build step. It downloads the pinned Excalidraw library from esm.sh on first use (about 19 MB) and LZ-String for compressed notes. Subsequent loads depend on the browser cache. The browser does not upload your drawing. Images stored separately in an Obsidian vault need to be embedded in the drawing to appear. The viewer is read-only.

Compatible with any coding agent that supports skills. For agents that read from `.claude/skills/` (like [Claude Code](https://docs.anthropic.com/en/docs/claude-code) and [OpenCode](https://github.com/nicepkg/OpenCode)), just drop it in and go.

---

Based on the [original diagram creation skill by coleam00](https://github.com/coleam00/excalidraw-diagram-skill).

### What Makes This Different

- **Diagrams that argue, not display.** Every shape/group of shapes mirrors the concept it represents — fan-outs for one-to-many, timelines for sequences, convergence for aggregation. No uniform card grids.
- **Evidence artifacts.** Technical diagrams include real code snippets and actual JSON payloads.
- **Built-in visual validation.** A Playwright-based render pipeline lets the agent see its own output, catch layout issues (overlapping text, misaligned arrows, unbalanced spacing), and fix them in a loop before delivering.
- **Brand-customizable.** All colors and brand styles live in a single file (`references/color-palette.md`). Swap it out and every diagram follows your palette.

### Installation

Clone or download this repo, then copy it into your project's `.claude/skills/` directory:

```bash
git clone https://github.com/forkbearer/excalidraw-diagram-skill.git
cp -r excalidraw-diagram-skill .claude/skills/excalidraw-diagram
```

### Setup

The scripts use Python 3.11 or newer. Native JSON inspection, comparison, validation and plain Markdown conversion use only the standard library. The included uv project supplies LZ-String for compressed Obsidian notes and Playwright for rendering. PNG previews use Chromium. The first render downloads a pinned Excalidraw export module from esm.sh, checks its SHA-256 digest and caches it under `~/.cache/excalidraw-diagram`.

The skill includes a render pipeline that lets the agent visually validate its diagrams. There are two ways to set it up:

**Option A: Ask your coding agent (easiest)**

Just tell your agent: *"Set up the Excalidraw diagram skill renderer by following the instructions in SKILL.md."* It will run the commands for you.

**Option B: Manual**

```bash
cd .claude/skills/excalidraw-diagram/references
uv sync
uv run playwright install chromium
```

### Usage

Ask your coding agent to create a diagram:

> "Create an Excalidraw diagram showing how the AG-UI protocol streams events from an AI agent to a frontend UI"

The skill handles the rest — concept mapping, layout, JSON generation, rendering, and visual validation.

For existing files, try “Explain the retry path in checkout.excalidraw”, “Add a cache to this diagram and preserve its layout”, or “Compare the two versions and list changes to the payment flow”.

### Command-line tools

Run these examples from the repository root. Replace the example filenames with your own paths.

```bash
python3 scripts/inspect_excalidraw.py design.excalidraw
python3 scripts/inspect_excalidraw.py design.excalidraw --element api
python3 scripts/validate_excalidraw.py design.excalidraw
python3 scripts/compare_excalidraw.py before.excalidraw after.excalidraw
uv run --project references python scripts/convert_excalidraw.py note.excalidraw.md working.excalidraw
uv run --project references python scripts/convert_excalidraw.py working.excalidraw edited.excalidraw.md --template note.excalidraw.md
uv run --project references python references/render_excalidraw.py edited.excalidraw.md -o preview.png
```

The [operations guide](references/operations.md) explains comparison rules, inferred labels, validation diagnostics and the Obsidian editing workflow. Read-only summaries use explicit endpoint bindings. Check a preview for connections drawn by hand. The [context guide](references/context-management.md) covers large files and optional subagent review. For interview diagrams see the [system design walkthrough](references/system-design.md).

### Run the workflow tests

From the repository root after setup, run the following command to include Chromium previews.

```bash
EXCALIDRAW_RENDER=1 uv run --project references python -m unittest discover -s tests -v
```

Omit `EXCALIDRAW_RENDER=1` to skip the browser tests. The suite builds temporary drawings from the included templates and exercises the CLI from outside the repository. The browser tests open the viewer directly from disk, load its dependencies from esm.sh, and check PNG export.

### Customize Colors

Edit `references/color-palette.md` to match your brand. Everything else in the skill is universal design methodology.

### File Structure

```
excalidraw-diagram/
  index.html                        # Open directly in a browser to preview drawings
  SKILL.md                          # Operation selection and design methodology
  scripts/
    scene.py                        # Shared native and Markdown reader
    inspect_excalidraw.py           # Labels, relationships and selected elements
    compare_excalidraw.py           # Component, connection and text differences
    validate_excalidraw.py          # Geometry and reference checks
    convert_excalidraw.py           # Native JSON and Obsidian conversion
  references/
    preview.js                       # File loading, rendering and zoom controls
    preview.css                      # Browser viewer layout
    operations.md                   # Existing diagram workflows
    context-management.md           # Large files and optional delegation
    system-design.md                # Interview and high-level design prompts
    color-palette.md                # Brand colors (edit this to customize)
    element-templates.md            # JSON templates for each element type
    json-schema.md                  # Excalidraw JSON format reference
    render_excalidraw.py            # Render .excalidraw to PNG
    render_template.html            # Browser template for rendering
    pyproject.toml                  # Playwright and LZ-String
```

---

## Template notes

### Fixed: Text inside circles is now centered

Text placed inside ellipses/circles was aligning to the top-left instead of the center. The root cause was that the ellipse template had no `boundElements` and the text had no `containerId`, so the agent was using the free-floating text template (which defaults to `textAlign: left`, `verticalAlign: top`) and just visually overlaying it on the circle.

**Fix:** Added a proper ellipse-with-text template to `references/element-templates.md` that:
- Sets `boundElements` on the ellipse to reference the text element
- Sets `containerId` on the text to reference the ellipse
- Uses `textAlign: center` and `verticalAlign: middle`

This matches the binding pattern already in place for rectangles.
