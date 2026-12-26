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
