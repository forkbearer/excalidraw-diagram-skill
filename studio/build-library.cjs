const fs = require("node:fs");
const items = require("./catalog.cjs");
const out = "public-dist";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const write = (name, value) =>
  fs.writeFileSync(out + "/" + name, JSON.stringify(value));
const libraryItems = [];
const catalog = items.map(([id, name, role, purpose]) => {
  const scene = JSON.parse(
    fs.readFileSync("../examples/icons/" + id + ".excalidraw"),
  );
  const elements = scene.elements.filter((e) => !e.isDeleted);
  if (!elements.length || elements.some((e) => e.type === "image"))
    throw Error("Expected a native drawing for " + id);
  libraryItems.push({ id, name, elements, status: "unpublished", created: 0 });
  write(id + ".excalidraw", {
    type: "excalidraw",
    version: 2,
    source: "https://excalidraw.com",
    elements,
    files: {},
    appState: {},
  });
  return { id, name, role, purpose, elements };
});
write("icons.json", catalog);
// Explicit public allowlist. Keep complete scenes out of the icon installation.
const patterns = [
  ["request-coalescing", "Request coalescing", "Singleflight",
   "Share one database lookup across concurrent requests, first within one API instance and then across several."],
  ["distributed-leases", "Distributed leases", "Failure recovery",
   "Trace lease takeover when an owner crashes and safe retries when a coordinator fails before replying."],
  ["fencing-tokens", "Fencing tokens", "Concurrency control",
   "See when a stale write can slip through and how an atomic ownership check closes the gap."],
  ["circuit-breaker-pattern", "Circuit breaker", "Fault tolerance",
   "Follow a dependency from closed to open and half-open, then see how a recovery probe restores traffic or restarts the timer."],
  ["rate-limiting", "Rate limiting", "Traffic control",
   "Trace a burst through a token bucket and see when a client can retry after an HTTP 429 response."],
];
write("patterns.json", patterns.map(([id, name, role, purpose]) => {
  const filename = id + ".excalidraw";
  if (fs.existsSync(out + "/" + filename)) throw Error("Duplicate library download: " + filename);
  const scene = JSON.parse(fs.readFileSync("../examples/" + filename));
  if (scene.type !== "excalidraw" || !scene.elements.length ||
      scene.elements.some(e => e.isDeleted || e.type === "image"))
    throw Error("Expected a native pattern for " + id);
  write(filename, scene);
  return { id, name, role, purpose, elements: scene.elements };
}));
write("foundry.excalidrawlib", {
  type: "excalidrawlib",
  version: 2,
  source: "https://excalidraw.com",
  libraryItems,
});
fs.copyFileSync("library.html", out + "/index.html");
fs.copyFileSync("dist/inter.woff2", out + "/inter.woff2");
fs.writeFileSync(out + "/404.html", "Page not found");
require("esbuild").buildSync({
  absWorkingDir: __dirname,
  loader: { ".woff2": "file" },
  entryPoints: ["library.js"],
  bundle: true,
  minify: true,
  conditions: ["production"],
  outfile: out + "/library.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
