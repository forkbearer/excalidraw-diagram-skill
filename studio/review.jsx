import React, { useState, useEffect } from "react";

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
