import React, { useState, useEffect } from "react";
import { exportToSvg } from "@excalidraw/excalidraw";
import { library } from "./model";

export async function measure(url) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, 96, 96);
  const data = ctx.getImageData(0, 0, 96, 96).data;
  let top = 96,
    left = 96,
    right = -1,
    bottom = -1,
    count = 0,
    r = 0,
    g = 0,
    b = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 80 || Math.min(data[i], data[i + 1], data[i + 2]) > 232)
      continue;
    const x = (i / 4) % 96,
      y = Math.floor(i / 384);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    left = Math.min(left, x);
    right = Math.max(right, x);
    count++;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  if (!count) throw Error("No visible foreground");
  const ratio =
    ((right - left + 1) * img.naturalWidth) /
    ((bottom - top + 1) * img.naturalHeight);
  return {
    silhouette: ratio > 1.2 ? "wide" : ratio < 0.83 ? "tall" : "compact",
    ratio: ratio.toFixed(2),
    density: Math.round(
      (100 * count) / ((right - left + 1) * (bottom - top + 1)),
    ),
    color:
      "#" +
      [r, g, b]
        .map((c) =>
          Math.round(c / count)
            .toString(16)
            .padStart(2, "0"),
        )
        .join(""),
  };
}
export function Measurements({ images, onResult }) {
  const [message, set] = useState("");
  return (
    <>
      <button
        className="outline wide"
        disabled={!images.length}
        onClick={async () => {
          set("Measuring…");
          const values = await Promise.allSettled(
            images.map(async ({ url, title }) => ({
              title,
              ...(await measure(url)),
            })),
          );
          const valid = values
            .filter((x) => x.status === "fulfilled")
            .map((x) => x.value);
          onResult(valid);
          set(
            valid.length === images.length
              ? ""
              : images.length -
                  valid.length +
                  " image(s) unavailable for pixel analysis. Try a local upload.",
          );
        }}
      >
        Analyze reference images
      </button>
      <small>{message}</small>
    </>
  );
}
export function observations(values) {
  return values?.map((m) => (
    <p key={m.title}>
      <b>{m.title}</b> · {m.silhouette} ({m.ratio}×) · {m.density}% ink ·{" "}
      <span style={{ color: m.color }}>■</span> {m.color}
    </p>
  ));
}
const sizes = [32, 48, 64, 96];
async function sheet(els) {
  const svg = await exportToSvg({
    elements: els,
    files: {},
    appState: { exportBackground: false },
    exportPadding: 2,
  });
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.outerHTML);
  await image.decode();
  return sizes.map((size) => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    const scale = (size * 54) / 64 / Math.max(image.width, image.height);
    const w = image.width * scale,
      h = image.height * scale;
    ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    let light = 0,
      dark = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const lum =
        0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      const opacity = pixels[i + 3] / 255;
      if ((255 - lum) * opacity >= 80) light++;
      if (Math.abs(27 - lum) * opacity >= 60) dark++;
    }
    return { size, url: c.toDataURL(), light, dark };
  });
}
export function Review({ els, item, catalog, Preview, layout }) {
  const [samples, set] = useState([]);
  useEffect(() => {
    let active = true;
    sheet(els)
      .then((values) => {
        if (active) set(values);
      })
      .catch(() => {
        if (active) set(null);
      });
    return () => {
      active = false;
    };
  }, [els]);
  const bodies = els.filter(
    (e) => e.opacity === 50 && e.fillStyle === "hachure" && e.roughness >= 1,
  );
  const aligned = bodies.slice(1).every((body, i) => {
    const previous = bodies[i];
    const dx = body.x - previous.x,
      dy = body.y - previous.y;
    return layout === 0 ? dx === -10 && dy === 8 : dx === 0 && dy === 50;
  });
  const stack =
    layout === 2 ? bodies.length < 3 : bodies.length === 3 && aligned;

  return (
    <>
      <h2>Diagram size review</h2>
      <p>
        {stack
          ? "✓ Form check passed"
          : "Review layer count, hatching and offsets for the selected form"}{" "}
        · {els.length} elements ·{" "}
        {els.some((e) => e.type === "image")
          ? "Contains images"
          : "Native shapes"}
      </p>
      {samples ? (
        <div className="checks">
          {["White", "Dark", "Grayscale"].map((mode) => (
            <div className={mode} key={mode}>
              <b>{mode}</b>
              {samples.map((s) => (
                <img
                  key={s.size}
                  src={s.url}
                  width={s.size}
                  height={s.size}
                  alt={mode + " " + s.size + "px"}
                />
              ))}
            </div>
          ))}
          <div>
            <b>Size</b>
            {sizes.map((n) => (
              <small key={n}>{n}px</small>
            ))}
          </div>
        </div>
      ) : (
        <p>Unable to rasterize design.</p>
      )}
      <p>
        {samples?.length > 0 &&
          (samples.some((s) => Math.min(s.light, s.dark) < s.size * 0.5)
            ? "Low contrast on at least one background. Review the marks before approval."
            : "Visible ink detected on both backgrounds.")}{" "}
        Can you identify the component at 32px without the label?
      </p>
      <h3>Compare with {library.length} approved icons</h3>
      <div className="peers">
        {[{ id: "draft", name: item.name }, ...library].map((i) => (
          <div key={i.id}>
            <Preview els={i.id === "draft" ? els : catalog[i.id]} />
            <small>
              {i.id === "draft" ? "Draft · " : ""}
              {i.name}
            </small>
          </div>
        ))}
      </div>
    </>
  );
}
