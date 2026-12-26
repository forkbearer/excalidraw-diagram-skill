# Color Palette & Brand Style

Use these colors for new drawings and requested redesigns. To customize the theme, edit the tables here. Use the neutral pair when a role has no specific entry.

## Background

Save scenes with a transparent background so PNGs can be embedded. The browser preview displays them against white (`#ffffff`). Use an opaque canvas when requested. Keep existing backgrounds on local edits.

## Shape Colors (Semantic)

| Semantic Purpose | Fill | Stroke |
|------------------|------|--------|
| Primary/Neutral | `#dbeafe` | `#93c5fd` |
| Secondary | `#eff6ff` | `#bfdbfe` |
| Tertiary | `#e0f2fe` | `#7dd3fc` |
| Start/Trigger | `#ffedd5` | `#fdba74` |
| End/Success | `#d1fae5` | `#6ee7b7` |
| Warning/Reset | `#fee2e2` | `#fca5a5` |
| Decision | `#fef9c3` | `#fde047` |
| AI/LLM | `#ede9fe` | `#c4b5fd` |
| External/Inactive | `#f8fafc` | `#cbd5e1` (use dashed stroke) |
| Error | `#ffe4e6` | `#fda4af` |

---

## Text Colors (Hierarchy)

Use color on free-floating text to create visual hierarchy without containers.

| Level | Color | Use For |
|-------|-------|---------|
| Title | `#3b82f6` | Section headings, major labels |
| Subtitle | `#60a5fa` | Subheadings, secondary labels |
| Body/Detail | `#94a3b8` | Descriptions, annotations, metadata |
| On light fills | `#374151` | Text inside light-colored shapes |

---

## Evidence Artifact Colors

Use light panels for code snippets and sample payloads.

| Artifact | Background | Text Color |
|----------|-----------|------------|
| Code snippet | `#f1f5f9` | `#475569` |
| JSON/data example | `#f0fdf4` | `#4ade80` |

---

## Default Stroke & Line Colors

| Element | Color |
|---------|-------|
| Arrows | Use the stroke color of the source element's semantic purpose |
| Structural lines (dividers, trees, timelines) | `#cbd5e1` (light slate) |
| Marker dots (fill + stroke) | `#93c5fd` |

## Reusable icons

Follow the [icon prompt](icon-design.md) for opacity and stroke settings. For new roles, pair a light hatch color with a darker outline and solid marks in the same color family.

| Component | Hatching | Outline and marks |
| --- | --- | --- |
| Database | `#93c5fd` | `#3867a6` |
| Redis | `#ffc9c9` | `#c92a2a` |
| Amazon S3 | `#a4df9b` | `#246633` |
| Networking | `#c4b5fd` | `#68459f` |
| Generic cache | `#fde68a` | `#956410` |
