# Visual patterns

Use these defaults for new drawings. Preserve a drawing's existing conventions on local edits. See [layout](#layout-principles), [typography](#text-rules), [connectors](#arrow-semantics) and [legends](#legend). Use the [palette](color-palette.md) for all colors and the [templates](element-templates.md) for JSON.

## Visual pattern library

Choose a local pattern for the behavior inside each part of the [overall topology](design-principles.md#topology-reference).

| Relationship | Pattern | How to draw it |
| --- | --- | --- |
| One source, several outputs | Fan-out | Spread arrows from a single point to distinct targets. |
| Several inputs, one result | Convergence | Route inputs toward a shared destination. |
| Parent and children | Tree | Use a trunk with branch lines and free-standing labels. |
| Time or sequence | Timeline | Place marker dots on a line and label each milestone. |
| Feedback or iteration | Cycle | Route the return arrow outside the main path. |
| Abstract context or state | Cloud | Overlap ellipses of different sizes intentionally. |
| Transformation | Assembly line | Place representative inputs and outputs around the operation. |
| Alternatives | Side by side | Align equivalent parts so changes stand out. |
| Phase change | Gap or divider | Leave whitespace or use a thin dashed line between sections. |

```text
Fan-out      Convergence      Cycle           Transformation
    ↗ ○       ○ ↘             □ → □
  □ → ○       ○ → □           ↑   ↓           ○○○ → [sort] → □□□
    ↘ ○       ○ ↗             □ ← □
```

```text
Timeline              Tree
  ●── Received        account
  │                   ├── profile
  ●── Queued          ├── settings
  │                   │   └── alerts
  ●── Delivered       └── history
```

## Shape meaning

Use free-standing text for headings, annotations and descriptions. Add a shape when it represents an entity, groups related items or provides a connection target. A container should earn its space even when the text is short.

| Role | Element |
| --- | --- |
| Start, trigger, result or user | Ellipse |
| Decision | Diamond |
| Process or service | Rectangle |
| External system | Dashed rectangle |
| Data store | Rectangle with a shallow ellipse as a cylinder cap |
| Queue | Wide, short rectangle |
| Ownership zone | Light background rectangle with a heading above it |
| Timeline or connection marker | Small dot about 16px across |

For standard component dimensions and editable examples, see the [architecture templates](element-templates.md#architecture-element-templates). A gateway can use a wider service shape, for example 200×72.

## Arrow semantics

Use `line` for structural branches, spines and dividers. Use a connector for each interaction so the reader can trace its direction.

| Meaning | `strokeStyle` | `endArrowhead` |
| --- | --- | --- |
| Synchronous request or ordinary flow | `solid` | `arrow` |
| Asynchronous message or event | `dashed` | `arrow` |
| Dependency or reference | `dashed` | `null` |
| Continuous stream | `solid` | `dot` |

Label a connector when the interaction itself matters, for example `POST /orders` or `OrderPlaced`. Use intermediate waypoints to route around other elements. When binding endpoints, follow the [binding format](json-schema.md#binding-format).

## Legend

Include a legend for technical or architecture drawings and whenever you mix connector styles, external boundaries or color-coded zones. Show a small sample of each distinct symbol, line style and zone color with its meaning. Keep the group unboxed in a spare corner. Use a section heading and detail labels.

## Layout principles

Use the [scene grid](json-schema.md#json-structure) for shape positions, dimensions and spacing. Text measurements, centering offsets, curves and optical adjustments may fall between grid lines.

| Spacing | Default |
| --- | --- |
| Between sections or zones | At least 80px |
| Between sibling components | At least 40px |
| Inside containers or lanes | At least 24px |
| Connector gap | One grid unit at each bound end |

Guide the eye left to right or top to bottom for sequences and radially for hubs. Give the main component extra space or a larger footprint. Keep peers similar in size. Increase gaps for diagrams intended for reduced zoom.

Use smooth edges (`roughness: 0`) unless the user wants a hand-drawn look (`1`). Set element opacity to 100. Use a 1px stroke for dividers, 2px for shapes and primary arrows, and 4px sparingly for emphasis.

## Text rules

Use monospace (`fontFamily: 3`). Left-align free-standing annotations. Center bound labels horizontally and vertically within their parent shapes. Keep Obsidian block markers such as `^s1L` in the Markdown index, outside visible text. Store bindings in the [structural fields](json-schema.md#binding-format).

### Font size hierarchy

| Role | Size |
| --- | --- |
| Diagram title | 36px |
| Section heading or primary label | 20px |
| Standard component or secondary label | 16px |
| Detail, arrow label or legend entry | 14px |

Use at most three tiers inside a section. If text does not fit, shorten the label, adjust line breaks or enlarge the shape. Keep the smallest text readable at export size.
