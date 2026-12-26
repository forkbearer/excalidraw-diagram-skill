import { mechanism } from "./geometry";
import nodes from "lucide-static/icon-nodes.json";
import tags from "lucide-static/tags.json";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";

export const items = [
  [
    "object-storage",
    "Object Storage",
    "Storage",
    "Keep uploads available for later use.",
    "Photos, documents and other objects",
    "A bucket groups objects that can be retrieved individually.",
    "The photo and document distinguish it from the empty S3 bucket.",
    "file-image",
    "object-storage-tiers",
    "storage-ref-s3ref",
    "storage-ref-gcsref",
  ],
  [
    "database",
    "Database",
    "Storage",
    "Organize and query persistent records.",
    "Structured records",
    "A cylinder is a familiar shorthand for stored data.",
    "Three seams and status lights suggest organized storage.",
    "database",
    "database-original",
  ],
  [
    "redis",
    "Redis",
    "Storage",
    "Serve frequently accessed data from memory.",
    "Keys and values",
    "Overlapping diamonds recall the Redis stack.",
    "Four red marks distinguish Redis from a generic cache.",
    "layers",
    "redis-coral",
  ],
  [
    "aws-s3",
    "Amazon S3",
    "Storage",
    "Store objects in Amazon S3.",
    "Objects and metadata",
    "A handled bucket identifies the AWS storage service.",
    "An open rim and curved handle keep the outline recognizable.",
    "bucket",
    "aws-s3-original",
    "storage-ref-s3ref",
  ],
  [
    "load-balancer",
    "Load Balancer",
    "Network",
    "Distribute incoming traffic across targets.",
    "Incoming requests",
    "A single path splits across three destinations.",
    "Wide edges leave room for inbound and outbound connectors.",
    "network",
    "load-balancer-appliance",
  ],
  [
    "application-server",
    "Application Server",
    "Compute",
    "Run application logic and return responses.",
    "Requests and application data",
    "The front panel represents a running server.",
    "Lights and vents distinguish compute from storage.",
    "server",
    "application-server-appliance",
  ],
  [
    "api-gateway",
    "API Gateway",
    "Network",
    "Provide an entry point for API requests.",
    "API calls",
    "Paths pass through a single controlled opening.",
    "The portal leaves the edges clear for connectors.",
    "arrow-right-left",
    "api-gateway-arch",
    "ref-aws",
    "ref-gc",
  ],
  [
    "message-queue",
    "Message Queue",
    "Messaging",
    "Buffer work between producers and consumers.",
    "Messages awaiting delivery",
    "Envelopes represent discrete messages.",
    "A horizontal row suggests waiting work.",
    "mail",
  ],
  [
    "worker",
    "Worker",
    "Compute",
    "Process background tasks.",
    "Jobs and results",
    "A gear represents processing.",
    "A simple hub remains clear at small sizes.",
    "cog",
    "worker-task",
  ],
  [
    "cdn",
    "CDN",
    "Network",
    "Deliver content from nearby locations.",
    "Cached copies",
    "A globe connects distributed edge locations.",
    "The outer dots show where content is served.",
    "globe",
    "cdn-copies",
  ],
  [
    "dns",
    "DNS",
    "Network",
    "Resolve names into network records.",
    "Domain names and DNS records",
    "Server bars represent a lookup service.",
    "53 recalls the conventional DNS port.",
    "network",
    null,
    "dns-ref-route",
    "dns-ref-dns",
  ],
  [
    "client",
    "Client",
    "Endpoint",
    "Interact with an application.",
    "User input and responses",
    "A monitor stands for a user device.",
    "The pointer distinguishes interaction from processing.",
    "monitor",
    "client-horizontal",
    "client-ref-clientaws",
    "client-ref-clientgc",
  ],
  [
    "generic-cache",
    "Generic Cache",
    "Storage",
    "Reduce repeated work through fast retrieval.",
    "Reusable copies of data",
    "Overlapping cards represent cached copies.",
    "A lightning bolt signals fast access.",
    "zap",
    "generic-cache-vertical",
    "cache-ref-cacheaws",
    "cache-ref-cachegc",
  ],
  [
    "rate-limiter",
    "Rate Limiter",
    "Network",
    "Limit incoming requests per client over time.",
    "API requests, counters and time windows",
    "A narrow opening turns a burst of requests into a controlled flow.",
    "Three incoming dots and two spaced outgoing dots distinguish pacing from routing.",
    "gauge",
    null,
    "ref-aws",
  ],
];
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
  Compute: ["#6548aa", "#c4b5fd"],
  Messaging: ["#a43868", "#fba8c9"],
  Endpoint: ["#0b7673", "#85dbcd"],
};
export const forms = ["Horizontal", "Vertical", "Standalone"];
export function form(role, name = "") {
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
        : [];
  const [cx, cy, size] = [
    [100, 66, 78],
    [50, 80, 55],
    [60, 60, 114],
  ][layout];
  if (item.quantity) {
    const scale = [1, 0.52, 0.75][layout];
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
  const edge = layout === 0 ? 69 : layout === 1 ? 37 : 83;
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
