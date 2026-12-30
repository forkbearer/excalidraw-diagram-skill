import { mechanism } from "./geometry";
import nodes from "lucide-static/icon-nodes.json";
import tags from "lucide-static/tags.json";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";

import items from "./catalog.cjs";
export { items };
export const library = items.map(
  ([id, name, role, purpose, data, shape, detail, mark, alt, ...refs]) => ({
    id,
    name,
    role,
    purpose,
    data,
    shape,
    detail,
    mark: nodes[mark] ? mark : "archive",
    alt,
    refs,
    approved: true,
  }),
);
export const palettes = {
  Storage: ["#26734f", "#9be0ae"],
  Network: ["#28639e", "#96c5ff"],
  "Distributed Systems": ["#183e65", "#75b3ec"],
  "AI & LLM": ["#6741b0", "#b197fc"],
  Compute: ["#6548aa", "#c4b5fd"],
  Messaging: ["#a43868", "#fba8c9"],
  Endpoint: ["#0b7673", "#85dbcd"],
};
export const forms = ["Horizontal", "Vertical", "Standalone"];
export function form(role, name = "") {
  if (["AI & LLM", "Distributed Systems"].includes(role)) return 2;
  if (/\b(s3|bucket|object storage|client|phone|user)\b/i.test(name)) return 2;
  return role === "Storage" ? 1 : role === "Endpoint" ? 2 : 0;
}
export function matches(q) {
  if (/rate limit/i.test(q))
    return ["gauge", "timer", "hourglass", "traffic-cone"];
  const words = q
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  return Object.keys(nodes)
    .map((k) => [
      k,
      words.reduce(
        (sum, w) =>
          sum +
          (k === w ? 20 : k.includes(w) ? 6 : tags[k]?.includes(w) ? 4 : 0),
        0,
      ),
    ])
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);
}
export function symbol(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [t, attrs] of nodes[name] || nodes.box) {
    const e = document.createElementNS(svg.namespaceURI, t);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.appendChild(e);
  }
  return svg;
}
export function generate(item, layout, ink) {
  const [stroke, backgroundColor] = palettes[item.role];
  const strokeColor = ink || stroke;
  const body = {
    type: "rectangle",
    backgroundColor,
    strokeColor,
    opacity: 50,
    strokeWidth: 1,
    roughness: 1,
    fillStyle: "hachure",
    roundness: { type: 3 },
  };
  // A standalone model retains one wide panel for input and output marks.

  const panel = item.role === "AI & LLM";
  if (panel) layout = 2;
  const shapes =
    layout === 0
      ? [0, 1, 2].map((i) => ({
          ...body,
          x: 20 - 10 * i,
          y: 8 * i,
          width: 200,
          height: 100,
        }))
      : layout === 1
        ? [0, 1, 2].map((i) => ({
            ...body,
            x: 0,
            y: 50 * i,
            width: 100,
            height: 60,
          }))
        : panel ? [{ ...body, x: 0, y: 16, width: 200, height: 100 }] : [];
  const [cx, cy, size] = [
    [100, 66, 78],
    [50, 80, 55],
    panel ? [100, 66, 78] : [60, 60, 114],
  ][layout];
  if (item.quantity) {
    const scale = [1, 0.52, panel ? 1 : 0.75][layout];
    // Mid-tone blue remains visible on both white and dark diagrams.
    const markColor = item.role === "Network" && !ink ? "#287fc4" : strokeColor;
    shapes.push(...mechanism(item, cx, cy, scale, markColor));
    const group = crypto.randomUUID();
    return convertToExcalidrawElements(shapes).map((e, i) => ({
      ...e,
      seed: 813 + i,
      groupIds: [group],
    }));
  }
  const svg = symbol(item.mark);
  svg.style.cssText = "position:fixed;left:-1000px;visibility:hidden";
  document.body.appendChild(svg);
  for (const e of svg.children) {
    const len = e.getTotalLength();
    if (!len) continue;
    const points = [];
    for (let i = 0; i <= 80; i++) {
      const p = e.getPointAtLength((len * i) / 80);
      points.push([(p.x * size) / 24, (p.y * size) / 24]);
    }
    const [x, y] = points[0];
    shapes.push({
      type: "line",
      strokeColor,
      strokeWidth: size / 15,
      roughness: layout === 2 ? 1 : 0,
      x: cx - size / 2 + x,
      y: cy - size / 2 + y,
      points: points.map(([u, v]) => [u - x, v - y]),
    });
  }
  svg.remove();
  // Compose the secondary marks in the margins of the chosen silhouette.
  const edge = panel || layout === 0 ? 69 : layout === 1 ? 37 : 83;
  const line = (x, y, points) =>
    shapes.push({
      type: "line",
      x: cx + x,
      y: cy + y,
      points,
      strokeWidth: 2.5,
      strokeColor,
      roughness: 1,
    });
  for (const side of [-1, 1]) {
    const x = side * edge,
      span = layout === 1 ? 6 : 15;
    if (item.accent === "flow") {
      line(x - span, 0, [
        [0, 0],
        [2 * span, 0],
      ]);
      line(x + span - 6, -6, [
        [0, 0],
        [6, 6],
        [0, 12],
      ]);
    }
    if (item.accent === "tokens") {
      for (const dy of side === 1 ? [0] : [-17, 0, 17])
        shapes.push({
          type: "ellipse",
          x: cx + x - 5,
          y: cy + dy - 5,
          width: 10,
          height: 10,
          strokeColor,
          backgroundColor: strokeColor,
          fillStyle: "solid",
          roughness: 1,
        });
    }
    if (item.accent === "ticks")
      for (const dy of [-14, 0, 14])
        line(x - span / 2, dy, [
          [0, 0],
          [span, 0],
        ]);
  }
  return convertToExcalidrawElements(shapes).map((e, i) => ({
    ...e,
    seed: 813 + i,
    groupIds: ["component"],
  }));
}
