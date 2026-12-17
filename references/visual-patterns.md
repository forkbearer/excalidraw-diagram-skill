# Visual patterns

Use the [pattern library](#visual-pattern-library) to sketch relationships. For implementation, see [shapes](#shape-meaning), [arrows](#arrow-semantics), [legends](#legend), [layout](#layout-principles) and [text](#text-rules). Use the [element templates](element-templates.md) for editable JSON.

## Visual Pattern Library

### Fan-Out (One-to-Many)
Central element with arrows radiating to multiple targets. Use for: sources, PRDs, root causes, central hubs.
```
        ○
       ↗
  □ → ○
       ↘
        ○
```

### Convergence (Many-to-One)
Multiple inputs merging through arrows to single output. Use for: aggregation, funnels, synthesis.
```
  ○ ↘
  ○ → □
  ○ ↗
```

### Tree (Hierarchy)
Parent-child branching with connecting lines and free-floating text (no boxes needed). Use for: file systems, org charts, taxonomies.
```
  label
  ├── label
  │   ├── label
  │   └── label
  └── label
```
Use `line` elements for the trunk and branches, free-floating text for labels.

### Spiral/Cycle (Continuous Loop)
Elements in sequence with arrow returning to start. Use for: feedback loops, iterative processes, evolution.
```
  □ → □
  ↑     ↓
  □ ← □
```

### Cloud (Abstract State)
Overlapping ellipses with varied sizes. Use for: context, memory, conversations, mental states.

### Assembly Line (Transformation)
Input → Process Box → Output with clear before/after. Use for: transformations, processing, conversion.
```
  ○○○ → [PROCESS] → □□□
  chaos              order
```

### Side-by-Side (Comparison)
Two parallel structures with visual contrast. Use for: before/after, options, trade-offs.

### Gap/Break (Separation)
Visual whitespace or barrier between sections. Use for: phase changes, context resets, boundaries.

### Lines as Structure
Use lines (type: `line`, not arrows) as primary structural elements instead of boxes:
- **Timelines**: Vertical or horizontal line with small dots (10-20px ellipses) at intervals, free-floating labels beside each dot
- **Tree structures**: Vertical trunk line + horizontal branch lines, with free-floating text labels (no boxes needed)
- **Dividers**: Thin dashed lines to separate sections
- **Flow spines**: A central line that elements relate to, rather than connecting boxes

```
Timeline:           Tree:
  ●─── Label 1        │
  │                   ├── item
  ●─── Label 2        │   ├── sub
  │                   │   └── sub
  ●─── Label 3        └── item
```

Lines + free-floating text often creates a cleaner result than boxes + contained text.

---

## Shape Meaning

Choose shape based on what it represents—or use no shape at all:

| Concept Type | Shape | Why |
|--------------|-------|-----|
| Labels, descriptions, details | **none** (free-floating text) | Typography creates hierarchy |
| Section titles, annotations | **none** (free-floating text) | Font size/weight is enough |
| Markers on a timeline | small `ellipse` (10-20px) | Visual anchor, not container |
| Start, trigger, input | `ellipse` | Soft, origin-like |
| End, output, result | `ellipse` | Completion, destination |
| Decision, condition | `diamond` | Classic decision symbol |
| Process, action, step | `rectangle` | Contained action |
| Abstract state, context | overlapping `ellipse` | Fuzzy, cloud-like |
| Hierarchy node | lines + text (no boxes) | Structure through lines |

**Rule**: Default to no container. Add shapes only when they carry meaning. Aim for <30% of text elements to be inside containers.

---

## Color as Meaning

Colors encode information, not decoration. Every color choice should come from [the palette](color-palette.md) — the semantic shape colors, text hierarchy colors, and evidence artifact colors are all defined there.

**Key principles:**
- Each semantic purpose (start, end, decision, AI, error, etc.) has a specific fill/stroke pair
- Free-floating text uses color for hierarchy (titles, subtitles, details — each at a different level)
- Evidence artifacts (code snippets, JSON examples) use their own dark background + colored text scheme
- Always pair a darker stroke with a lighter fill for contrast

**Do not invent new colors.** If a concept doesn't fit an existing semantic category, use Primary/Neutral or Secondary.

---

## Arrow Semantics

Arrows carry meaning beyond just "A connects to B". Use style consistently so a viewer can read the interaction type without a label.

| Arrow Style | `strokeStyle` | `endArrowhead` | Meaning |
|-------------|--------------|----------------|---------|
| Solid + filled arrow | `"solid"` | `"arrow"` | Synchronous call / request |
| Dashed + filled arrow | `"dashed"` | `"arrow"` | Asynchronous message / event |
| Dashed + no arrowhead | `"dashed"` | `null` | Dependency / reference (no active flow) |
| Solid + open circle | `"solid"` | `"dot"` | Data stream / continuous flow |

**Rules:**
- Every arrow must use one of the styles above — do not mix styles arbitrarily.
- The arrow's `strokeColor` should match the source element's semantic stroke color from the palette.
- Label arrows only when the interaction name adds meaning not already clear from source/target (e.g. `"POST /orders"`, `"OrderPlaced event"`). Keep labels at 14px.

---

## Legend

**Architecture diagrams must include a legend.** Viewers should not have to guess what a dashed box, a color, or an arrow style means.

### When to include a legend
- Any diagram with more than one arrow style
- Any diagram with external systems (dashed stroke)
- Any diagram with color-coded domains or zones
- Any comprehensive/technical diagram

### What the legend must explain
- Each distinct shape type used (service, database, queue, external system, user)
- Each arrow style used (sync call, async event, dependency)
- Each zone color if domain color-coding is used

### How to render the legend
Place it as a group of small examples in a corner of the canvas (bottom-left or bottom-right), away from the main diagram. Use:
- A small version of each shape (60×32) with a short label beside it (14px free-floating text)
- A short arrow sample for each arrow style used
- A section title "Legend" at 20px above the group

Do NOT use a container box around the legend — free-floating elements with consistent spacing are cleaner.

---

## Modern Aesthetics

For clean, professional diagrams:

### Roughness
- `roughness: 0` — Clean, crisp edges. Use for modern/technical diagrams.
- `roughness: 1` — Hand-drawn, organic feel. Use for brainstorming/informal diagrams.

**Default to 0** for most professional use cases.

### Stroke Width
- `strokeWidth: 1` — Thin, elegant. Good for lines, dividers, subtle connections.
- `strokeWidth: 2` — Standard. Good for shapes and primary arrows.
- `strokeWidth: 3` — Bold. Use sparingly for emphasis (main flow line, key connections).

### Opacity
**Always use `opacity: 100` for all elements.** Use color, size, and stroke width to create hierarchy instead of transparency.

### Small Markers Instead of Shapes
Instead of full shapes, use small dots (10-20px ellipses) as:
- Timeline markers
- Bullet points
- Connection nodes
- Visual anchors for free-floating text

---

## Layout Principles

### Hierarchy Through Scale
- **Hero**: 300×150 - visual anchor, most important
- **Primary**: 180×90
- **Secondary**: 120×60
- **Small**: 60×40

### Architecture Element Sizes

Standard sizes for common system design components. Consistent sizing signals component importance and makes diagrams scannable.

| Component Type | Width × Height | Label Font | Notes |
|----------------|---------------|------------|-------|
| External system / actor | 160×80 | 16px | Dashed stroke to signal external |
| Service / microservice | 160×72 | 16px | Core building block |
| API gateway / load balancer | 200×72 | 16px | Wider to suggest breadth |
| Database / data store | 160×80 | 16px | Use cylinder hint (see templates) |
| Message queue / event bus | 200×64 | 16px | Wider + thinner to suggest channel |
| User / client | 80×80 | 14px | Ellipse, not rectangle |
| Zone / swimlane container | varies | 20px header | Background fill, no visible stroke |
| Diagram title | — | 36px | Free-floating, top of canvas |
| Section heading | — | 20px | Free-floating, above its zone |

### Spacing & Grid System

Use the **8-point grid**: all x/y coordinates, widths, heights, and gaps should be multiples of 8 (8, 16, 24, 32, 40, 48, 64, 80…). This creates subconscious visual rhythm and makes diagrams feel intentional rather than randomly placed.

| Spacing Context | Value |
|-----------------|-------|
| Between major sections / zones | 80px minimum |
| Between sibling components (same section) | 40px minimum |
| Inner padding inside a container/swimlane | 24px |
| Arrow gap from element edge | 8px (`gap: 8` in binding) |
| Grid snap unit | 8px |

**Why it matters for exports**: Diagrams rendered to PNG at reduced zoom levels collapse perceived spacing. What looks like adequate whitespace at 100% can feel cramped at 50%. Use the 80/40/24 values as floors, not targets — err toward more space.

### Whitespace = Importance
The most important element has the most empty space around it (200px+).

### Flow Direction
Guide the eye: typically left→right or top→bottom for sequences, radial for hub-and-spoke.

### Connections Required
Position alone doesn't show relationships. If A relates to B, there must be an arrow.

---

## Text Rules

**CRITICAL**: The JSON `text` property contains ONLY readable words.

```json
{
  "id": "myElement1",
  "text": "Start",
  "originalText": "Start"
}
```

Settings: `fontFamily: 3`, `textAlign: "center"`, `verticalAlign: "middle"`

### No Element ID References in Text

The `text` and `originalText` fields must contain ONLY human-readable words. Never include:
- Element ID references like `^s1L`, `^t1`, `^arrow1`
- Any `^` prefix followed by an element ID
- Raw binding syntax or internal references

These are element IDs that belong ONLY in structural fields (`id`, `containerId`, `startBinding.elementId`, `endBinding.elementId`, `boundElements[].id`). They must NEVER appear in `text` or `originalText`.

**Self-check after generating each section**: Scan every `"text"` and `"originalText"` value. If any contains `^` followed by alphanumeric characters, it's a leaked element ID — replace it with the actual readable label.

### Font Size Hierarchy

Use consistent font sizes across the diagram to establish visual hierarchy. Never go below 14px — text smaller than that becomes unreadable in PNG exports.

| Tier | Size | Use For |
|------|------|---------|
| Title | `36px` | Diagram title, major section headings |
| Primary | `20px` | Component/service names, key labels |
| Secondary | `16px` | Sub-labels, supporting element names |
| Detail | `14px` | Annotations, metadata, arrow labels, legend entries |

**Rule**: A diagram title (36px) should always be one tier larger than the largest label inside a shape. Never mix more than three tiers within a single diagram section — it creates noise rather than hierarchy.
