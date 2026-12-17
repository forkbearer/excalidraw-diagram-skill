# Excalidraw Diagram Skill

Create, explain, edit and compare Excalidraw drawings with a coding agent. You can also preview files directly in a browser or run the Python tools independently. The skill supports native `.excalidraw`, `.excalidraw.json` and both plain and compressed Obsidian `.excalidraw.md` drawings.

Based on the [original diagram creation skill by coleam00](https://github.com/coleam00/excalidraw-diagram-skill).

## Preview a drawing

1. Clone or download and unzip this repository. Keep the `web/` folder next to [index.html](index.html).
2. Double-click `index.html` on your computer. No server, Python installation or build step is needed.
3. Choose a file or drop it on the page. Use **+** and **−** to zoom, drag to pan and select **Fit** to see the whole drawing.

Try the [publishing flow](examples/simple-flow.excalidraw), the [webhook delivery architecture](examples/system-design.excalidraw) or the [same publishing flow in a compressed Obsidian note](examples/obsidian.excalidraw.md).

The read-only viewer keeps drawings on your device. It downloads the pinned Excalidraw library from esm.sh on first use (about 19 MB) and LZ-String for compressed notes. Later loads depend on the browser cache. Embed images in your drawing if they are stored separately in an Obsidian vault.

## Install the agent skill

For agents that read `.claude/skills/`, run these commands from your project directory. For other agents, clone into their skills directory under the name `excalidraw-diagram`.

```bash
git clone https://github.com/forkbearer/excalidraw-diagram-skill.git .claude/skills/excalidraw-diagram
cd .claude/skills/excalidraw-diagram
```

Keep the whole checkout together. [SKILL.md](SKILL.md) routes requests to the relevant guides and scripts. For example, ask your agent to explain the retry path in a drawing, add a cache while preserving layout, or compare two versions of a payment flow.

For new diagrams, the agent chooses a layout that shows the main relationship, adds concrete technical examples where useful, then renders and reviews the drawing. Customize the [color palette](references/color-palette.md) to match your brand.

## Set up the Python tools

Run all commands below from the repository root. Python 3.11+ is enough for native files and uncompressed Markdown. Install [uv](https://docs.astral.sh/uv/) for the locked environment with LZ-String and Playwright. PNG export and browser tests also need Chromium.

```bash
uv sync --locked
uv run playwright install chromium
```

The first PNG export downloads the pinned export module from esm.sh, verifies its SHA-256 digest and caches it under `~/.cache/excalidraw-diagram`.

**Upgrading an existing checkout?** Run setup again from the root. Remove `--project references` from previous commands, use `scripts/render_excalidraw.py` for PNG export and open the root `index.html` for interactive previews.

## Try the commands

```bash
python3 scripts/inspect_excalidraw.py examples/system-design.excalidraw
python3 scripts/inspect_excalidraw.py examples/system-design.excalidraw --element api
python3 scripts/validate_excalidraw.py examples/simple-flow.excalidraw
uv run python scripts/compare_excalidraw.py examples/simple-flow.excalidraw examples/obsidian.excalidraw.md
uv run python scripts/render_excalidraw.py examples/system-design.excalidraw -o preview.png
```

To edit an Obsidian drawing, convert to a new native file first. After editing the native scene, use the original note as the template to retain surrounding text and the original encoding. The converter requires fresh output paths.

```bash
uv run python scripts/convert_excalidraw.py examples/obsidian.excalidraw.md working.excalidraw
uv run python scripts/convert_excalidraw.py working.excalidraw edited.excalidraw.md --template examples/obsidian.excalidraw.md
uv run python scripts/validate_excalidraw.py edited.excalidraw.md
```

The [operations guide](references/operations.md) covers inferred labels, validation diagnostics, comparison rules and Obsidian editing. Connection summaries rely on explicit bindings. Check a preview for hand-drawn connections. See the [context guide](references/context-management.md) for large files and the [system design walkthrough](references/system-design.md) for interview diagrams.

## Run the tests

```bash
EXCALIDRAW_RENDER=1 uv run --locked python -m unittest discover -s tests -v
```

Omit `EXCALIDRAW_RENDER=1` to skip Chromium. The full suite exercises the CLI from outside the repository, checks the examples, opens the viewer directly from disk and compares PNG exports. The browser tests need access to esm.sh. [GitHub Actions](.github/workflows/tests.yml) runs the suite on pushes and pull requests.

## Repository layout

| Path | Contents |
| --- | --- |
| [SKILL.md](SKILL.md) | Agent instructions and workflow selection |
| [references/](references/) | [Design principles](references/design-principles.md), [visual patterns](references/visual-patterns.md), [schema](references/json-schema.md), [templates](references/element-templates.md) and workflow guides |
| [scripts/](scripts/) | Shared scene reader and commands to inspect, validate, compare, convert and render drawings |
| [index.html](index.html) and [web/](web/) | Viewer entry point, styles, JavaScript and headless rendering template |
| [examples/](examples/) | Editable native drawings and compressed Obsidian example |
| [tests/](tests/) | CLI, renderer and viewer tests with shared fixtures |
| [pyproject.toml](pyproject.toml) and [uv.lock](uv.lock) | Python requirements and locked dependencies |
