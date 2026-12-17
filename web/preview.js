"use strict";

const byId = id => document.getElementById(id);
const picker = byId("picker");
const canvas = byId("canvas");
let drawing = byId("drawing");
const message = byId("message");

// Local file pages cannot import neighboring ES modules. Load pinned bundles
// independently of the user's file, and verify their bytes before execution.
const modules = new Map();
async function download(path, digest) {
  const response = await fetch("https://esm.sh/" + path, {
    credentials: "omit",
    integrity: "sha256-" + digest,
    cache: "force-cache",
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error(response.statusText);
  const url = URL.createObjectURL(await response.blob());
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadModule(path, digest) {
  if (!modules.has(path)) {
    const request = download(path, digest).catch(error => {
      modules.delete(path);
      console.error(error);
      throw new Error("Couldn’t load the preview library. Check your connection and reopen the file.");
    });
    modules.set(path, request);
  }
  return modules.get(path);
}

async function parseScene(file) {
  let text = await file.text();
  if (/\.md$/i.test(file.name)) {
    const blocks = [...text.matchAll(/^#{1,6}[ \t]+Drawing[ \t]*\r?\n(?:[ \t]*\r?\n)*^```(compressed-json|json)[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)];
    if (blocks.length !== 1) throw new Error("Choose an Obsidian note with one Excalidraw drawing.");
    const [, encoding, body] = blocks[0];
    text = body;
    if (encoding === "compressed-json") {
      const { decompressFromBase64 } = await loadModule(
        "lz-string@1.5.0/es2022/lz-string.bundle.mjs",
        "45LjVVdkqZMwBx3aYDOR298Cpr62j2FVabnSPnRnuMM="
      );
      text = decompressFromBase64(body.replace(/\s/g, ""));
    }
  }
  let scene;
  try {
    scene = JSON.parse(text);
  } catch {
    throw new Error("Couldn’t read the drawing. Choose an Excalidraw file or an Obsidian drawing.");
  }
  if (scene?.type !== "excalidraw" || !Array.isArray(scene.elements)) {
    throw new Error("This file doesn’t contain an Excalidraw drawing.");
  }
  scene.elements = scene.elements.filter(e => e && !e.isDeleted);
  if (!scene.elements.length) throw new Error("There are no visible elements in this drawing.");
  return scene;
}

let generation = 0;
let scale = 1;
let fitting = true;

function zoom(value, fit = false) {
  const { clientWidth, clientHeight } = canvas;
  const min = Math.min(1, Math.max(1, clientWidth - 32) / drawing.naturalWidth,
                          Math.max(1, clientHeight - 32) / drawing.naturalHeight);
  const previous = scale;
  const centerX = (canvas.scrollLeft + clientWidth / 2 - drawing.offsetLeft) / previous;
  const centerY = (canvas.scrollTop + clientHeight / 2 - drawing.offsetTop) / previous;
  // Multiplying and dividing by 1.4 can leave the scale just above fit.
  fitting = fit || value <= min * (1 + Number.EPSILON);
  scale = fitting ? min : Math.min(value, 8);
  drawing.style.width = drawing.naturalWidth * scale + "px";
  drawing.style.height = drawing.naturalHeight * scale + "px";
  canvas.scrollLeft = fit ? 0 : drawing.offsetLeft + centerX * scale - clientWidth / 2;
  canvas.scrollTop = fit ? 0 : drawing.offsetTop + centerY * scale - clientHeight / 2;
  byId("less").disabled = fitting;
  byId("more").disabled = scale === 8;
  byId("scale").textContent = Math.round(scale * 100) + "%";
}

async function openFile(file) {
  if (!file) return;
  const current = ++generation;
  message.textContent = "Opening drawing…";
  message.hidden = false;
  let url;
  try {
    const data = await parseScene(file);
    if (current !== generation) return;
    message.textContent = "Loading the preview library (19 MB)…";
    const { exportScene } = await loadModule(
      "@excalidraw/utils@0.1.10/es2022/utils.bundle.mjs",
      "NeHYNopG8caWmHY3heNFWoo9fwQivvNp2jByIpNj4uA="
    );
    if (current !== generation) return;
    message.textContent = "Drawing the preview…";
    const svg = await exportScene({ type: "svg", data });
    // An image keeps the exported SVG isolated from the viewer's document.
    url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],
                                      { type: "image/svg+xml" }));
    const image = new Image();
    image.src = url;
    await image.decode();
    if (current !== generation) return;
    const previous = drawing.src;
    image.id = "drawing";
    image.draggable = false;
    image.alt = file.name;
    drawing.replaceWith(image);
    drawing = image;
    url = null;
    if (previous) URL.revokeObjectURL(previous);
    byId("welcome").hidden = true;
    canvas.hidden = byId("zoom").hidden = byId("open").hidden = false;
    byId("name").textContent = file.name;
    document.title = file.name + " · Excalidraw preview";
    message.hidden = true;
    zoom(0, true);
    if (data.elements.some(e => e.type === "image" && !data.files?.[e.fileId])) {
      message.textContent = "Some images are missing. Open a drawing with embedded images to see them.";
      message.hidden = false;
    }
  } catch (error) {
    if (current !== generation) return;
    message.textContent = error.message || "Couldn’t preview this file. Try a different drawing.";
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

byId("choose").onclick = byId("open").onclick = () => picker.click();
picker.onchange = () => {
  openFile(picker.files[0]);
  picker.value = "";
};
window.ondragover = event => {
  event.preventDefault();
  if (event.dataTransfer.types.includes("Files")) byId("drop").hidden = false;
};
window.ondragleave = event => {
  if (!event.relatedTarget) byId("drop").hidden = true;
};
window.ondrop = event => {
  event.preventDefault();
  byId("drop").hidden = true;
  openFile(event.dataTransfer.files[0]);
};
byId("fit").onclick = () => zoom(0, true);
byId("less").onclick = () => zoom(scale / 1.4);
byId("more").onclick = () => zoom(scale * 1.4);
new ResizeObserver(() => {
  if (!canvas.hidden) zoom(fitting ? 0 : scale, fitting);
}).observe(canvas);

let drag;
canvas.onpointerdown = event => {
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { x: event.clientX + canvas.scrollLeft, y: event.clientY + canvas.scrollTop };
};
canvas.onpointermove = event => {
  if (drag) canvas.scrollTo(drag.x - event.clientX, drag.y - event.clientY);
};
canvas.onlostpointercapture = () => { drag = null; };
