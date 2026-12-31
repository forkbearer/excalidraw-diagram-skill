// A project is a linear list of immutable drawings. Parent links record forks.
export function appendVersions(
  versions,
  parent,
  sketches,
  layout,
  runId,
  now = Date.now(),
) {
  return [
    ...versions,
    ...sketches.map((sketch) => ({
      ...sketch,
      layout,
      runId,
      created: now,
      parent,
      status: "draft",
    })),
  ];
}

export function restored(version, index) {
  return {
    ...structuredClone(version),
    title: "Restored V" + (index + 1),
    note: "",
    status: "draft",
    restoredFrom: index,
  };
}

export function decision(versions, index, status, note) {
  return versions.map((v, i) =>
    i === index
      ? { ...v, status, note, reviewed: Date.now() }
      : status === "approved" && v.status === "approved"
        ? { ...v, status: "draft" }
        : v,
  );
}

export function boardElements(versions, toElements) {
  let x = 0;
  const height = Math.max(
    ...versions.flatMap((v) => v.els.map((e) => e.height)),
  );
  const result = [];
  for (const [i, v] of versions.entries()) {
    const left = Math.min(...v.els.map((e) => e.x)),
      top = Math.min(...v.els.map((e) => e.y));
    const width = Math.max(220, ...v.els.map((e) => e.x + e.width - left));
    const h = Math.max(...v.els.map((e) => e.y + e.height - top));
    const prefix = "variant-" + i + "-";
    const remap = (id) => (id ? prefix + id : null);
    const binding = (b) => (b ? { ...b, elementId: remap(b.elementId) } : null);
    const [caption] = toElements([
      {
        type: "text",
        x,
        y: 0,
        text: "V" + (i + 1) + " · " + v.title,
        fontSize: 18,
        strokeColor: "#28639e",
      },
    ]);
    const column = Math.max(width, caption.width);
    for (const e of v.els)
      result.push({
        ...e,
        id: remap(e.id),
        index: null,
        x: x + (column - width) / 2 + e.x - left,
        y: e.y - top,
        groupIds: [prefix],
        containerId: remap(e.containerId),
        frameId: remap(e.frameId),
        startBinding: binding(e.startBinding),
        endBinding: binding(e.endBinding),
        boundElements:
          e.boundElements?.map((b) => ({ ...b, id: remap(b.id) })) ?? null,
      });
    result.push({
      ...caption,
      x: x + (column - caption.width) / 2,
      y: Math.max(height, h) + 30,
    });
    x += column + 60;
  }
  return result;
}

export function backup(project, runs) {
  return {
    type: "icon-foundry",
    schema: 1,
    project,
    runs: runs.filter(
      (r) => (r.projectId || r.id) === (project.projectId || project.id),
    ),
  };
}
const text = (x) => typeof x === "string";
const safeUrl = (s) => text(s) && /^https:\/\//.test(s);
const savedImage = (s) =>
  text(s) && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
function checkProject(p) {
  if (
    !p ||
    !text(p.name) ||
    !p.name.trim() ||
    !["AI & LLM", "Compute", "Distributed Systems", "Endpoint", "Messaging", "Network", "Storage"].includes(
      p.role,
    ) ||
    !Array.isArray(p.versions) ||
    !Number.isInteger(p.chosen) ||
    !p.versions[p.chosen] ||
    !Array.isArray(p.refs) ||
    !p.refs.every(text) ||
    !text(p.mark)
  )
    return false;
  if (![p.purpose, p.shape, p.data, p.detail].every(text)) return false;
  if (
    p.pictures &&
    !p.pictures.every(
      (s) => safeUrl(s.url) && safeUrl(s.image) && text(s.title),
    )
  )
    return false;
  if (
    p.attachments &&
    (!Array.isArray(p.attachments) ||
      p.attachments.length > 3 ||
      p.attachments.some((s) => !savedImage(s) || s.length > 500000) ||
      p.attachments.reduce((sum, s) => sum + s.length, 0) > 1450000)
  )
    return false;
  for (const o of [p, ...p.versions]) {
    if (
      o.web &&
      !o.web.every(
        (s) =>
          safeUrl(s.url) &&
          (!s.image || safeUrl(s.image)) &&
          text(s.summary) &&
          text(s.title),
      )
    )
      return false;
    if (
      o.measurements &&
      !o.measurements.every(
        (m) =>
          text(m.title) &&
          text(m.ratio) &&
          text(m.color) &&
          text(m.silhouette) &&
          Number.isFinite(m.density),
      )
    )
      return false;
  }
  return p.versions.every(
    (v) =>
      text(v.title) &&
      text(v.why) &&
      (!v.note || text(v.note)) &&
      Array.isArray(v.els) &&
      v.els.length &&
      v.els.every(
        (e) =>
          text(e.id) &&
          [
            "line",
            "arrow",
            "rectangle",
            "ellipse",
            "diamond",
            "text",
            "freedraw",
            "frame",
            "magicframe",
          ].includes(e.type) &&
          [e.x, e.y, e.width, e.height].every(Number.isFinite) &&
          (!e.link || safeUrl(e.link)),
      ),
  );
}
export function readBackup(raw) {
  const entry = JSON.parse(raw);
  if (
    entry?.type !== "icon-foundry" ||
    entry.schema !== 1 ||
    !checkProject(entry.project) ||
    !Array.isArray(entry.runs) ||
    !entry.runs.every(
      (r) =>
        checkProject(r) &&
        (!r.prior ||
          (Array.isArray(r.prior) &&
            checkProject({ ...r, versions: [...r.prior, ...r.versions] }))),
    )
  )
    throw Error("Invalid Icon Foundry backup");
  return entry;
}

// Share identical drawing arrays between successive run snapshots on disk.
// Keep each version's review state independent. Old inline records still load.
export function compactRuns(runs) {
  const drawings = new Map();
  return runs.map((run) => {
    const pack = (v) => {
      const key = JSON.stringify(v.els);
      if (!drawings.has(key)) {
        drawings.set(key, drawings.size);
        return v;
      }
      const { els, ...rest } = v;
      return { ...rest, drawingIndex: drawings.get(key) };
    };
    const prior = run.prior?.map(pack);
    return { ...run, prior, versions: run.versions.map(pack) };
  });
}

export function expandRuns(runs) {
  const drawings = [];
  function unpack(v) {
    if (v.els) {
      drawings.push(v.els);
      return v;
    }
    const { drawingIndex, ...rest } = v;
    return { ...rest, els: drawings[drawingIndex] };
  }
  return runs.map((run) => {
    const prior = run.prior?.map(unpack);
    return { ...run, prior, versions: run.versions.map(unpack) };
  });
}
