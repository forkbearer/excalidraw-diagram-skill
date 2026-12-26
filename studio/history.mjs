export function historyScene(board, additions, convertToExcalidrawElements) {
  // The template has a starting design, four revision slots and Final.
  const extra = Math.max(0, ...additions.map((i) => i.versions.length - 6));
  const shift = extra * 340;
  const sceneEls = board.elements.map((e) =>
    e.x >= 2540 ? { ...e, x: e.x + shift } : e,
  );
  const heading = board.elements.find((e) => e.text === "Revision 4");
  for (let i = 1; i <= extra; i++) {
    const text = "Revision " + (4 + i);
    sceneEls.push({
      ...heading,
      id: "revision-heading-" + i,
      index: null,
      x: heading.x + i * 340,
      text,
      originalText: text,
    });
  }
  let y = Math.max(...board.elements.map(e => e.y + e.height)) + 80;
  for (const item of additions) {
    const label = (text, x) => ({
      type: "text",
      text,
      x,
      y: y + 60,
      fontSize: 28,
    });
    sceneEls.push(
      ...convertToExcalidrawElements([
        label(item.name, 0),
        label("Local project", 360),
      ]),
    );
    const versions = item.versions
      .filter((v, i) => i !== item.chosen)
      .concat([item.versions[item.chosen]]);
    versions.forEach((v, i) => {
      const left = Math.min(...v.els.map((e) => e.x)),
        top = Math.min(...v.els.map((e) => e.y));
      const prefix = item.id + "-" + i + "-";
      sceneEls.push(
        ...v.els.map((e) => ({
          ...e,
          id: prefix + e.id,
          x:
            e.x -
            left +
            (i === versions.length - 1 ? 2630 + shift : 920 + i * 340),
          y: e.y - top + y,
          groupIds: [prefix],
          boundElements: null,
          startBinding: null,
          endBinding: null,
          containerId: null,
        })),
      );
    });
    sceneEls.push(
      ...convertToExcalidrawElements([
        { ...label(item.name, 2630 + shift), y: y + 195 },
      ]),
    );
    y += 290;
  }
  return { sceneEls, shift, y };
}
