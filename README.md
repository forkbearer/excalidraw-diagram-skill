# Excalidraw Diagram Skill

Create, explain, edit and compare Excalidraw drawings with a coding agent. You can also preview files directly in a browser or run the Python tools independently. The skill supports native `.excalidraw`, `.excalidraw.json` and both plain and compressed Obsidian `.excalidraw.md` drawings.

Based on the [original diagram creation skill by coleam00](https://github.com/coleam00/excalidraw-diagram-skill).

## Hosted Icon Foundry

[Public icon library](https://forkbearer-icon-library.samareddyofficial.workers.dev/) serves approved icons and reusable system design patterns, with previews and editable downloads. It has no API, database or AI bindings. Run `python3 -m http.server 49744 --bind 127.0.0.1 --directory studio/public-dist` after building for a local preview.

The [GitHub Pages mirror](https://forkbearer.github.io/excalidraw-diagram-skill/) publishes the same public build on updates to `main`. In **Settings → Pages**, the publishing source is **GitHub Actions**. The workflow uploads only `studio/public-dist`. Cloudflare remains the primary public site and hosts the private studio behind Cloudflare Access.

Open **System Design Patterns** to search [request coalescing](examples/request-coalescing.excalidraw), [distributed leases](examples/distributed-leases.excalidraw), [fencing tokens](examples/fencing-tokens.excalidraw), [circuit breaker](examples/circuit-breaker-pattern.excalidraw) and [rate limiting](examples/rate-limiting.excalidraw). Each pattern opens in a scrollable preview with a direct link and a standalone drawing download. The public build includes only the patterns listed in `studio/build-library.cjs`. The icon library download stays separate.

Choose **Add to Excalidraw** and confirm the import in the new tab. This installs the 14 icons in [community submission #3116](https://github.com/excalidraw/excalidraw-libraries/pull/3116). The link in `studio/library.html` pins the submission commit because Excalidraw restricts import origins. Update it when publishing a new version. **Download library** includes all 84 approved icons, including the 60 [Distributed Systems icons](https://forkbearer-icon-library.samareddyofficial.workers.dev/?category=Distributed%20Systems).

[Private design studio](https://forkbearer-icon-foundry.samareddyofficial.workers.dev/) uses Cloudflare Access with an owner-only email policy and a six-hour application session. Enter the emailed PIN at sign-in. **Cloud workspace → Sign out** ends the session. Browser drafts remain on that device. This gate protects the hosted studio, while historical examples checked into this public repository remain public. Keep confidential projects out of Git.

Private drafts and their versions autosave in Cloudflare D1 when edited in the hosted workspace. Open the same project from **Cloud workspace**. **Export → Save cloud snapshot** creates a separate copy of the project and related runs (maximum 1,800,000 bytes). Hosted generation sends the brief, included source text and measurements to Workers AI. Use the local service below for Ollama.

The installed skill can run `python3 scripts/foundry_icons.py --cloud` to list bundled icons and the latest approved snapshot per name. Add `--icon "Redis" --output redis.excalidraw` to retrieve a new file. Cloud reads require the Access service credentials described below and the workspace key in `~/.config/icon-foundry/access-key`. Without `--cloud`, it reads only bundled files.

### Deployment

The build creates separate outputs. Only deploy `public-dist` to the library. The private studio serves `dist` through the Worker on every request. The Worker serves the same-origin API and uses the same design engine as the Node server. For a separate deployment, change both Worker names and the library link in `studio/session.mjs`, create your own D1 database, update its binding in `studio/wrangler.jsonc`, and point the skill helper and hosted smoke test to that trusted deployment. Use Wrangler from `studio/` with the intended Cloudflare account. The checked-in configuration targets the live service.

1. Run `npm ci && npm run build` from a clean checkout.
2. Review and publish the public library with `wrangler deploy --dry-run -c wrangler.library.jsonc` and `wrangler deploy -c wrangler.library.jsonc`. Test with `python library_smoke.py https://forkbearer-icon-library.samareddyofficial.workers.dev` using the project environment.
3. Apply `wrangler d1 execute forkbearer-icon-foundry --remote --file=schema.sql` once for the configured database.
4. Review `wrangler deploy --dry-run`, then deploy with `wrangler deploy`. The API denies access until a key is configured.
5. For a new studio, set a strong random secret using `wrangler secret put ACCESS_KEY` and keep the matching local file private (mode 600). Never commit the key. Rotate it by updating both locations.
6. Run `.venv/bin/python studio/hosted_smoke.py --access` from the repository root to test live research, Workers AI, saving a private draft, recovery in a second browser profile and exports. This opt-in test creates a draft snapshot and consumes Cloudflare resources.

Configure the hosted structured-output model with `FOUNDRY_MODEL` in the Worker configuration. Local Node reads the same setting from the environment for Ollama. Cloudflare usage and storage limits apply. CI runs offline tests only and does not deploy.

## Create icons in Icon Foundry

With Node.js 22 or later, run `cd studio && npm ci && npm start` from the repository. Open [Icon Foundry](http://127.0.0.1:49732/) and select **New icon**. Choose a reference, describe the component and its visual metaphor, compare sketches, then edit the selected version in Excalidraw.

**Projects** lets you resume your latest design or search saved projects. **Library** searches approved icons by name, purpose and category. Try the included Rate Limiter example from Projects. The **Export** inspector downloads the selected version as an editable Excalidraw scene or library item, an SVG vector or a transparent PNG.

For optional live research, choose **References → Research online**. The topic goes to English Wikipedia. For supported topics the server also retrieves excerpts from a curated set of AWS, Google Cloud, Redis and Envoy documentation pages. Unavailable sources are omitted. Illustration previews load from Wikimedia and link to file credits. Review the results and exclude unrelated summaries. The offline workflow still includes Lucide symbols and cloud references from the [history board](examples/icons/icon-history.excalidraw).

For AI variations, run Ollama locally and install the default model once with `ollama pull qwen3:4b-instruct` (about 2.5 GB). To use another installed model that supports structured output, set `FOUNDRY_MODEL` before starting the studio. Choose **Versions → New iteration → Generate 3 AI sketches**. The local model receives the brief and included source text. Choose **Analyze reference images** to include the foreground aspect ratio, ink coverage and average color of accessible illustrations and uploads. Measurements run in your browser. No image bytes go to the model. Cross-origin restrictions can prevent analysis of some illustrations.

Ollama selects three of eight original drawing patterns and their event counts. The studio constructs native Excalidraw paths and ellipses on the selected form. The manual workflow retains Lucide symbols. Open **Versions → Compare versions** to compare the pinned library version with a candidate and an optional alternative. **Check sizes** shows the same comparison with white, dark and grayscale previews at 32, 48, 64 and 96 px. Set the library version from the comparison.

Open the approved [Rate Limiter V1, Aperture Flow](https://forkbearer-icon-library.samareddyofficial.workers.dev/?icon=rate-limiter), compare the [three iterations](http://127.0.0.1:49732/comparison.html?phase2) or explore the [previous concepts](http://127.0.0.1:49732/comparison.html).

Run `.venv/bin/python studio/smoke.py` from the repository root with Python Playwright and Chromium installed and the studio running. Append `--live` for the network and Ollama test. Run `.venv/bin/python studio/regression.py` for the full catalog and multi-tab checks, and `node --test studio/history.test.mjs` for revision layout.

Drafts and approvals stay in this browser on this port. Saves use Web Locks to coordinate tabs. If another tab updates the same design, export your work before reloading. A local approval with the same name as a bundled icon takes its place in the library view and export. The bundled file remains unchanged. The [studio history board](http://127.0.0.1:49732/history.html) adds approved designs when opened or refreshed. Export a scene or library to keep a portable copy. Editing the board does not overwrite repository files.

### Compare and review a project

- **Compare all** places the project’s versions side by side on a read-only Excalidraw board. **Export board** downloads an editable scene.
- **Version history** shows the parent version and review notes. Save a note, reject or reopen a version, or approve it as the project’s final. Restoring a drawing appends a new draft. **Create branch** starts an independent draft from the selected drawing.
- **Projects → Project tools → Pipeline run history** shows past generations. When the original project is available, opening its run resumes that project. Runs have no fixed count limit, but browser storage quotas apply.
- **Export → Project tools → Export project backup** saves a portable `.foundry.json` with the timeline, review notes, research metadata, inspiration uploads and related runs. **Projects → Project tools → Import project backup** imports it as a separate draft. Use **Library → Export approved icons** for the complete approved Excalidraw library.

Run `.venv/bin/python studio/project_flow.py` with the server running to test comparison, review, branching, restoration and import into a fresh browser profile. Append `--live` for fresh Rate Limiter sketches.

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

For a reusable diagram symbol, try “Create one editable Redis cache icon at 64px.” The [icon generation prompt](references/icon-design.md) uses [Database, Redis, Amazon S3, Load Balancer, Application Server, API Gateway, Message Queue, Worker, CDN, DNS, Client, Generic Cache and Object Storage](examples/icons/final-icons.excalidraw) as style references for new components.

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
python3 scripts/validate_excalidraw.py examples/simple-flow.excalidraw
uv run python scripts/compare_excalidraw.py examples/simple-flow.excalidraw examples/obsidian.excalidraw.md
uv run python scripts/render_excalidraw.py examples/system-design.excalidraw -o preview.png
```

Open the [URL shortener example](examples/url-shortener.excalidraw) to trace a redirect through Redis failover, database rate limiting, circuit breaking and asynchronous click analytics.

The [operations guide](references/operations.md) covers inferred labels, validation diagnostics, comparison rules and [Obsidian editing](references/operations.md#obsidian). Connection summaries rely on explicit bindings. Check a preview for hand-drawn connections. See the [context guide](references/context-management.md) for large files and the [system design walkthrough](references/system-design.md) for interview diagrams.

## Run the tests

```bash
EXCALIDRAW_RENDER=1 uv run --locked python -m unittest discover -s tests -v
```

Omit `EXCALIDRAW_RENDER=1` to skip Chromium. The full suite exercises the CLI from outside the repository, checks the examples, opens the viewer directly from disk and compares PNG exports. The browser tests need access to esm.sh. [GitHub Actions](.github/workflows/tests.yml) runs the suite on pull requests and pushes to `main`.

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

### Cloudflare Access for the private studio

Only the studio hostname belongs in Access. The public library and portfolio stay anonymous. Deployments without Access settings use shared-key mode.

1. Configure a self-hosted Access application covering every path on the studio hostname. Enable [One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/) and restrict the Allow policy to the owner's exact email. Remove any broader default Allow policies. Do not add a bypass rule.
2. For optional cloud reads from the CLI, add a dedicated [Service Auth policy](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) for a single service token. Set the Worker's `ACCESS_SERVICE_CN` to its client ID. Supply `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` from the local secret store alongside the existing workspace key. The Worker limits this identity to reading project snapshots. Without a service token, use the bundled icons offline.
3. Build and deploy the studio Worker. Set `ACCESS_TEAM` (team slug only), `ACCESS_AUD` (the application's audience tag) and `ACCESS_EMAIL` (the same exact email) together via Wrangler secrets bulk input. Keep values outside Git. A partial configuration denies requests. The Worker verifies the [signed Access assertion](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) before serving any studio resource. Key-only browser login is disabled in this mode.
4. Run `.venv/bin/python studio/hosted_smoke.py --access` from the root. Complete email login in each of the two temporary browser profiles. This creates a draft and uses Workers AI. Check anonymous denials, authenticated editing, history, restore, downloads and logout. Recheck the public site with `.venv/bin/python studio/library_smoke.py https://forkbearer-icon-library.samareddyofficial.workers.dev`.
5. To roll back, keep the edge policy in place, restore the previous Worker version with the existing workspace key and verify key login before removing the edge policy.
