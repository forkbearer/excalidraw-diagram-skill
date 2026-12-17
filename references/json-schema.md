# Excalidraw JSON Schema

## JSON Structure

```json
{
  "type": "excalidraw",
  "version": 2,
  "source": "https://excalidraw.com",
  "elements": [],
  "appState": {
    "viewBackgroundColor": "transparent",
    "gridSize": 8
  },
  "files": {}
}
```

Populate `elements` using the [element templates](element-templates.md) before validating a scene.

See the [layout guide](visual-patterns.md#layout-principles) for spacing and the [palette](color-palette.md#background) for background choices.

## Element Types

| Type | Use For |
|------|---------|
| `rectangle` | Processes, actions, components |
| `ellipse` | Entry/exit points, users and markers |
| `diamond` | Decisions, conditionals |
| `arrow` | Connections between shapes |
| `text` | Free-standing and bound labels |
| `line` | Non-arrow connections |
| `frame` | Grouping containers |

## Common Properties

All elements share these:

| Property | Type | Description |
|----------|------|-------------|
| `id` | string | Unique identifier |
| `type` | string | Element type |
| `x`, `y` | number | Position in pixels |
| `width`, `height` | number | Size in pixels |
| `strokeColor` | string | Border color (hex) |
| `backgroundColor` | string | Fill color (hex or "transparent") |
| `fillStyle` | string | "solid", "hachure", "cross-hatch" |
| `strokeWidth` | number | 1, 2, or 4 |
| `strokeStyle` | string | "solid", "dashed", "dotted" |
| `roughness` | number | 0 (smooth), 1 (hand-drawn), 2 (rough) |
| `opacity` | number | 0-100 |
| `seed` | number | Random seed for roughness |

## Text-Specific Properties

| Property | Description |
|----------|-------------|
| `text` | The display text |
| `originalText` | Source label before automatic wrapping |
| `fontSize` | Size in pixels from the [type scale](visual-patterns.md#font-size-hierarchy) |
| `fontFamily` | Numeric font identifier |
| `textAlign` | "left", "center", "right" |
| `verticalAlign` | "top", "middle", "bottom" |
| `containerId` | ID of parent shape |

## Arrow-Specific Properties

| Property | Description |
|----------|-------------|
| `points` | Array of [x, y] offsets from the connector origin |
| `startBinding` | Connection to start shape |
| `endBinding` | Connection to end shape |
| `startArrowhead` | null, "arrow", "bar", "dot", "triangle" |
| `endArrowhead` | null, "arrow", "bar", "dot", "triangle" |

## Binding Format

```json
{
  "elementId": "shapeId",
  "focus": 0,
  "gap": 8
}
```

Each bound endpoint points to a shape by ID. On that shape, add an entry with the connector’s ID and type to `boundElements`. For bound text, set its `containerId` and add the corresponding text entry to the parent. Keep existing entries for other elements.

## Rectangle Roundness

For a rounded rectangle, add `"roundness": { "type": 3 }`.
