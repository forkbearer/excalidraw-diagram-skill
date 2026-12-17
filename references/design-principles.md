# Design principles

Use this guide to choose the level of detail and the overall layout for a new drawing. See the [topology table](#topology-reference), [technical examples](#evidence-artifacts), [large diagrams](#large-diagrams) or [quality checklist](#quality-checklist) as needed.

## Design process

Identify the question a viewer should be able to answer. A diagram explaining why a request is slow might emphasize the sequence of network calls. A diagram of the same system explaining ownership might group those calls by team.

Choose the depth the reader needs.

| Reader's goal | Show | Example |
| --- | --- | --- |
| Understand an idea quickly | Actions, relationships and the result | How several inputs converge on one decision |
| Learn how a system works | A traceable flow and evidence at the important steps | How a particular event reaches a consumer and survives a retry |
| Compare alternatives | Matching landmarks and the differences that matter | The same write path before and after adding a queue |

For high-level system design and interview walkthroughs, use the [six planning prompts](system-design.md).

## Topology reference

Before placing elements, name the main relationship and explain briefly why the chosen layout fits it. Mentally hide the labels. The shape of the drawing should still suggest the relationship.

| Topology | Choose it when the key question is… | Watch for |
| --- | --- | --- |
| Hub and spoke | Which component routes or controls access? | Show what each spoke does and where the hub can fail. |
| Pipeline | What changes at each stage, and in what order? | Show intermediate results so the steps are distinguishable. |
| Event timeline | Which event triggers each action? | Separate concurrent work from strict ordering. |
| C4 context | Who uses the system and what lies outside it? | Keep internal implementation details for a closer view. |
| Layers | Which boundaries does a call cross? | Draw the call path through the layers. |
| Swimlanes | Where do responsibility or trust change hands? | Make handoffs easy to trace across lanes. |
| Tree | What contains or owns each item? | Use branches for hierarchy and arrows for activity. |
| Network | Which dependencies propagate a failure? | Highlight the affected path so it remains visible among other edges. |

Keep one dominant topology. A swimlane can contain a short pipeline when the lane boundaries stay visually prominent. Choose [local patterns](visual-patterns.md#visual-pattern-library) for individual relationships. Use different patterns when the behavior changes and consistent shapes for equivalent components.

## Evidence artifacts

For a real protocol, framework or API, verify names, message formats and behavior against the implementation or authoritative documentation. Include a concrete example where it explains a decision. Label assumptions, illustrative values and proposed interfaces. Use synthetic data in examples that might otherwise expose private information.

| Subject | Useful evidence | Placement |
| --- | --- | --- |
| API or integration | Method, endpoint and a short request or response | Beside the call or boundary |
| Transformation | Matching input and output, plus a meaningful intermediate value | On either side of the step |
| Event stream | Event names and an identifier that persists across events | Along the timeline |
| Implementation detail | The smallest relevant code snippet | Next to the component executing it |
| User interaction | A compact mockup of the visible result | At the point where the user sees it |

Use the [palette for code and data](color-palette.md#evidence-artifact-colors). Keep examples short enough to read at the intended export size.

For example, the [webhook drawing](../examples/system-design.excalidraw) shows a proposed request with event ID `evt_42`. The queue accepts it before the API returns `202`. The delivery worker can retry after a timeout, so the receiver uses the event ID to recognize duplicates. Each detail helps explain a consequence of that boundary.

## Large diagrams

Plan three levels of detail. At a distance the reader should see the main flow. At normal zoom the reader should see groups by responsibility, phase or ownership. Close up, the reader should find the payload, constraint or implementation detail that explains each important step.

1. Sketch the reading order from the entry point through the main decision to the outcome. Place failure branches beside the steps they affect.
2. Start with the [scene wrapper](json-schema.md#json-structure) and one section. Use descriptive IDs such as `billing-request` and separate ranges of seeds for each section.
3. Add sections in small passes. Keep one writer responsible for overall layout and cross-section bindings. Update the earlier section's reverse links as each new connection is added.
4. Inspect the whole scene with the [CLI](operations.md#understand). Check cross-section endpoints by ID and reconcile missing references before rendering.

For very large inputs, use the [context guide](context-management.md) to limit how much scene data enters the conversation.

## Quality checklist

Use the [rendered preview](../SKILL.md#validate-and-render) to check the result.

- Can the reader trace the main relationship and distinguish branches without reading every annotation?
- Do the concrete examples support the promised behavior? Can the reader tell actual guarantees from assumptions?
- Do shapes, arrows and the legend convey consistent meanings? Could any box become a plain label without losing information?
- Do the overview and detailed views both work at the intended size? Check the busiest section and the longest label.
- For an edit, did the requested change leave unrelated content, IDs and connections intact?
