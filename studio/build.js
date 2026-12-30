const fs = require("fs"),
  path = require("path"),
  esbuild = require("esbuild");
process.chdir(__dirname);
const out = "dist",
  icons = "../examples/icons";
fs.mkdirSync(out, { recursive: true });
const read = (n) =>
  JSON.parse(fs.readFileSync(path.join(icons, n + ".excalidraw")));
fs.copyFileSync("rate-limiter.excalidraw", out + "/comparison.json");
const history = read("icon-history");
const catalog = {};
for (const file of fs
  .readdirSync(icons)
  .filter(
    (n) =>
      n.endsWith(".excalidraw") &&
      n !== "icon-history.excalidraw" &&
      !n.includes("comparison") &&
      n !== "final-icons.excalidraw",
  )) {
  const n = path.basename(file, ".excalidraw");
  catalog[n] = read(n).elements;
}
const distributed = require("../examples/icons/distributed/catalog.json");
for (const { variants } of distributed) {
  for (const { key } of variants) {
    catalog[key] = read("distributed/" + key).elements;
  }
}
const example = JSON.parse(fs.readFileSync("example.json"));
require("node:assert/strict").deepEqual(
  example.versions[example.chosen].els,
  catalog["rate-limiter"],
  "The bundled example must match the approved Rate Limiter",
);
fs.writeFileSync(out + "/example.json", JSON.stringify(example));
fs.writeFileSync(out + "/catalog.json", JSON.stringify(catalog));
fs.copyFileSync(icons + "/icon-history.excalidraw", out + "/history.json");
const refs = {};
for (const e of history.elements.filter((e) => e.type === "image"))
  refs[e.id] = history.files[e.fileId].dataURL;
fs.writeFileSync(out + "/refs.json", JSON.stringify(refs));
fs.cpSync(
  "node_modules/@excalidraw/excalidraw/dist/prod/fonts",
  out + "/fonts",
  { recursive: true },
);
fs.copyFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  out + "/inter.woff2",
);
fs.copyFileSync(
  "node_modules/lucide-static/LICENSE",
  out + "/lucide-license.txt",
);
for (const name of ["index", "history", "comparison"])
  fs.writeFileSync(
    out + "/" + name + ".html",
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name === "history" ? "Design history" : "Icon Foundry"} · Excalidraw</title><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script>window.EXCALIDRAW_ASSET_PATH="/"</script><script src="app.js"></script></body></html>`,
  );
esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: ["app.jsx"],
  conditions: ["production"],
  external: ["/inter.woff2"],
  loader: { ".woff2": "file" },
  bundle: true,
  minify: true,
  outfile: out + "/app.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
if (process.argv.includes("--serve"))
  require("http")
    .createServer((req, res) => {
      if (["/api/research", "/api/design"].includes(req.url))
        return require("./pipeline")(req, res);
      const url = req.url.split("?")[0],
        file = path.resolve(out, "." + (url === "/" ? "/index.html" : url));
      if (
        !file.startsWith(path.resolve(out) + path.sep) ||
        !fs.existsSync(file) ||
        !fs.statSync(file).isFile()
      ) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".css": "text/css",
          ".js": "text/javascript",
          ".woff2": "font/woff2",
          ".json": "application/json",
        }[path.extname(file)] || "text/plain",
      );
      fs.createReadStream(file).pipe(res);
    })
    .listen(Number(process.env.PORT || 49732), "127.0.0.1", () =>
      console.log(
        "Icon Foundry on http://127.0.0.1:" + (process.env.PORT || 49732),
      ),
    );
require("./build-library.cjs");
