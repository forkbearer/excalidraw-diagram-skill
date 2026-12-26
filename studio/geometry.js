// Marks are constructed in local coordinates on a 160 x 76 drawing surface.
// The model chooses the mechanism and visible quantity.
export function mechanism({ mark, quantity }, cx, cy, scale, strokeColor) {
  const result = [];
  const ink = {
    strokeColor,
    strokeWidth: 7 * scale,
    roughness: 0,
    fillStyle: "solid",
    opacity: 100,
  };
  function path(...points) {
    const [x, y] = points[0];
    result.push({
      ...ink,
      type: "line",
      x: cx + x * scale,
      y: cy + y * scale,
      points: points.map(([u, v]) => [(u - x) * scale, (v - y) * scale]),
    });
  }
  function dot(x, y, r = 6.5) {
    result.push({
      ...ink,
      type: "ellipse",
      strokeWidth: 1,
      backgroundColor: strokeColor,
      x: cx + (x - r) * scale,
      y: cy + (y - r) * scale,
      width: 2 * r * scale,
      height: 2 * r * scale,
    });
  }
  function stream(count, x = -70) {
    for (let i = 0; i < count; i++) dot(x, (i - (count - 1) / 2) * 18);
  }
  const n = quantity;
  switch (mark) {
    case "reservoir":
      path([-36, -30], [-26, 20], [-8, 20], [-8, 31]);
      path([36, -30], [26, 20], [8, 20], [8, 31]);
      for (let i = 0; i < n; i++) dot((i - (n - 1) / 2) * 15, -13);
      dot(0, 5);
      break;
    case "aperture":
      stream(n);
      path([-45, -30], [-5, -11], [19, -11]);
      path([-45, 30], [-5, 11], [19, 11]);
      dot(45, 0);
      dot(73, 0);
      break;
    case "window":
      path([-68, 20], [68, 20]);
      for (let i = 0; i < n; i++) {
        const x = -52 + i * 22;
        path([x, 7], [x, -10 - i * 6]);
      }
      path([28, -31], [28, 31]);
      dot(56, 0);
      break;
    case "barrier":
      stream(n);
      path([-37, 0], [22, 0]);
      path([5, -15], [22, 0], [5, 15]);
      path([40, -30], [40, 30]);
      dot(67, 0);
      break;
    case "fan":
      dot(-66, 0);
      path([-53, 0], [-22, 0]);
      for (let i = 0; i < n; i++) {
        const y = (i - (n - 1) / 2) * 19;
        path([-22, 0], [19, y], [43, y]);
        dot(60, y);
      }
      break;
    case "records":
      for (let i = 0; i < n; i++) {
        const y = (i - (n - 1) / 2) * 19;
        dot(-46, y);
        path([-24, y], [46, y]);
      }
      break;
    case "queue":
      path([-65, -22], [42, -22]);
      path([-65, 22], [42, 22]);
      for (let i = 0; i < n; i++) dot(-49 + i * 24, 0, 8);
      path([41, 0], [72, 0]);
      path([58, -12], [72, 0], [58, 12]);
      break;
    case "cycle":
      path([-36, -4], [-36, -24], [35, -24], [35, -3]);
      path([22, -14], [35, -3], [48, -14]);
      path([36, 5], [36, 25], [-35, 25], [-35, 4]);
      path([-48, 15], [-35, 4], [-22, 15]);
      dot(0, 0);
      break;
    default:
      throw Error("Unsupported drawing mechanism");
  }
  return result;
}
