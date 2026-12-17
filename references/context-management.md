# Keeping diagram work focused

Use the smallest useful representation for each decision.

| Decision | Evidence to retrieve |
|---|---|
| Which components and flows are present? | Inspector summary |
| Is a label attached or merely nearby? | Inspector `--json` filtered to the component's label IDs and inference flag |
| What should move? | Preview plus `--element` for the shape, its label and affected connectors |
| What changed between versions? | Comparison report followed by selected elements or previews |
| Did an edit break a reference? | Validator diagnostics for the original and modified files |

Keep full scene data, compressed strings and embedded image bytes on disk. For very large drawings, filter the JSON report before returning text. For example, to see the arrows incident on `api` in a native scene, use the following command if `jq` is available.

```bash
python3 scripts/inspect_excalidraw.py design.excalidraw --json | jq '.connections[] | select(.start == "api" or .end == "api")'
```

## Optional delegation

Use a subagent only when available, authorized, and helpful for independent work. Ordinary inspections, small changes and creation can all run in one agent. A worker may reduce the parent conversation's size while adding overall processing cost.

For example, assign one independent diagram per reviewer during a multi-file comparison. Give each the skill path, read-only input path, the flow to trace, and the question to resolve. Request a compact list of component IDs, endpoint pairs, evidence and uncertain relationships. Keep one writer responsible for applying edits and visually reviewing the integrated result.

Example assignment for an authorized reviewer

> Inspect the checkout diagram with the skill's inspector. Trace successful payment and retry paths. Return only the relevant IDs, arrow labels, and any unbound endpoints that need visual confirmation. Leave the input untouched.

If delegation is unavailable, run the same steps locally, one file at a time. Retain the conclusions and file paths for synthesis.
