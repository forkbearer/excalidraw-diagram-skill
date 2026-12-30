import distributed from "../examples/icons/distributed/catalog.json";
import { Workspace, hosted, apiHeaders, cloud } from "./workspace";
import {
  appendVersions,
  restored,
  decision,
  boardElements,
  backup,
  readBackup,
} from "./projects.mjs";
import { Review, Measurements, observations } from "./review";
import { historyScene } from "./history.mjs";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Excalidraw,
  exportToSvg,
  exportToBlob,
  serializeAsJSON,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import "./style.css";
import {
  Home,
  Layers,
  Plus,
  Minus,
  Download,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Check,
  PenLine,
  Maximize,
  Box,
  Images,
  Lightbulb,
  GitBranch,
  PackageCheck,
  Library,
  History,
  X,
  Search,
  Scan,
  MousePointer2,
  Shapes,
  Palette,
  Database,
  FolderPlus,
  RefreshCw,
  Upload,
  ExternalLink,
  Copy,
  FileDown,
  PencilRuler,
} from "lucide-react";
import {
  library,
  palettes,
  form,
  forms,
  generate,
  matches,
  symbol,
} from "./model";
const steps = ["Brief", "References", "Philosophy", "Iterations", "Output"],
  icons = [Box, Images, Lightbulb, GitBranch, PackageCheck];
let catalog, refs, board, example;
const root = createRoot(document.querySelector("#root"));
import {
  libraryKey,
  runsKey,
  readList,
  updateList,
  mergeEntry,
  nameKey,
} from "./persistence";
const saved = () => readList(libraryKey);
const custom = (id) => id.startsWith("local-");
function scene(elements) {
  return {
    elements,
    files: {},
    appState: {
      viewBackgroundColor: "#ffffff",
      exportBackground: false,
      exportEmbedScene: false,
      exportWithDarkMode: false,
    },
  };
}
function saveFile(name, data, type = "application/json") {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function Preview({ els, zoom = 1 }) {
  const ref = useRef();
  useEffect(() => {
    let live = true;
    if (els.length)
      exportToSvg({ ...scene(els), exportPadding: 5 }).then((svg) => {
        if (live && ref.current) {
          svg.removeAttribute("width");
          svg.removeAttribute("height");
          ref.current.replaceChildren(svg);
        }
      });
    return () => {
      live = false;
    };
  }, [els]);
  return (
    <div
      className="preview"
      ref={ref}
      style={{ transform: "scale(" + zoom + ")" }}
    />
  );
}
function build(item) {
  const original = catalog[item.id];
  if (item.versions) return item.versions;
  return [
    {
      title: item.alt ? "Earlier design" : "Symbol study",
      els: item.alt ? catalog[item.alt] : generate(item, 2),
      why: item.alt
        ? "The starting design uses a different silhouette. Compare how clearly it conveys the component’s role."
        : "Isolates the identifying mark to test recognition without a container.",
    },
    {
      title: "Form study",
      els: generate(item, form(item.role, item.name)),
      why:
        "Explores a simplified " +
        forms[form(item.role, item.name)].toLowerCase() +
        " layout using a " +
        item.mark +
        " symbol.",
    },
    { title: "Approved design", els: original, why: item.shape },
  ];
}
function groupedIcons(icons, render) {
  const groups = ["AI & LLM", "Distributed Systems"];
  return (
    <>
      {icons.filter((icon) => !groups.includes(icon.role)).map(render)}
      {groups.map((role) => {
        const entries = icons.filter((icon) => icon.role === role);
        return entries.length > 0 && (
          <React.Fragment key={role}>
            <h3 style={{ gridColumn: "1 / -1" }}>{role}</h3>
            {entries.map(render)}
          </React.Fragment>
        );
      })}
    </>
  );
}
function Mark({ name }) {
  const ref = useRef();
  useEffect(() => {
    const svg = symbol(name);
    svg.setAttribute("viewBox", "0 0 24 24");
    ref.current.replaceChildren(svg);
  }, [name]);
  return <span className="mark" ref={ref} />;
}
function Edit({ els, close, commit }) {
  const api = useRef();
  return (
    <div className="edit">
      <div className="between">
        <b>Excalidraw editor</b>
        <div>
          <button onClick={close}>Cancel</button>{" "}
          <button
            className="primary"
            onClick={() => {
              let es = api.current.getSceneElements();
              if (!es.length || es.some((e) => e.type === "image"))
                return alert(
                  "Keep at least one native shape. Images belong in References.",
                );
              commit(es);
            }}
          >
            Save iteration
          </button>
        </div>
      </div>
      <Excalidraw
        excalidrawAPI={(a) => (api.current = a)}
        initialData={{ ...scene(els), scrollToContent: true }}
      />
    </div>
  );
}
function HistoryBoard() {
  const concept = new URLSearchParams(location.search).get("concept");
  const entry = distributed.find(({ id }) => id === concept);
  if (entry) {
    const prefix = "ds-" + entry.id + "-";
    const elements = board.elements.filter((element) =>
      element.id.startsWith(prefix) &&
      /^(study-|caption-|final-|label-)/.test(element.id.slice(prefix.length))
    );
    const top = Math.min(...elements.map(({ y }) => y));
    return (
      <Excalidraw initialData={{
        ...board,
        elements: elements.map((element) => ({ ...element, y: element.y - top })),
        scrollToContent: true,
        appState: { zoom: { value: Math.min(1, (innerWidth - 120) / 2020) } },
      }} />
    );
  }
  const additions = saved().filter((i) => i.approved);
  const { sceneEls, shift, y } = historyScene(
    board,
    additions,
    convertToExcalidrawElements,
  );
  return (
    <Excalidraw
      initialData={{
        ...board,
        elements: sceneEls,
        appState: {
          viewBackgroundColor: "#fff",
          zoom: {
            value: Math.max(
              0.1,
              Math.min(
                (innerWidth - 50) / (2940 + shift),
                (innerHeight - 160) / y,
              ),
            ),
          },
        },
        scrollToContent: true,
      }}
    />
  );
}
const defaults = library[0];
const vendor = {
  "storage-ref-s3ref": "Amazon S3",
  "storage-ref-gcsref": "Cloud Storage",
  "ref-aws": "API Gateway",
  "ref-gc": "Cloud Gateway",
  "dns-ref-route": "Route 53",
  "dns-ref-dns": "Cloud DNS",
  "client-ref-clientaws": "AWS Client",
  "client-ref-clientgc": "Cloud Shell",
  "cache-ref-cacheaws": "ElastiCache",
  "cache-ref-cachegc": "Memorystore",
};
const libraryItem = (name, elements) => ({
  type: "excalidrawlib",
  version: 2,
  source: "https://excalidraw.com",
  libraryItems: [
    {
      id: crypto.randomUUID(),
      name,
      status: "unpublished",
      created: Date.now(),
      elements,
    },
  ],
});
function App() {
  const [item, set] = state(defaults),
    [versions, V] = state(() => build(defaults)),
    [sel, S] = state(2),
    [stage, T] = state(3),
    [modal, M] = state(""),
    [query, Q] = state(""),
    [zoom, Z] = state(1),
    [page, P] = state("home"),
    [mine, L] = state(saved),
    [msg, N] = state(""),
    [refQuery, R] = state(""),
    [name, A] = state(""),
    [role, B] = state(""),
    [purpose, C] = state(""),
    [data, D] = state(""),
    [layout, F] = state(0),
    [uploaded, U] = state([]);
  const [runs, saveRuns] = state(() => readList(runsKey));
  const [category, filter] = state("All");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("icon");
    const match = library.find((icon) => icon.id === id);
    if (match) open(match);
  }, []);
  useEffect(() => {
    function sync(event) {
      if (event.key === libraryKey) L(saved());
      if (event.key === runsKey) saveRuns(readList(runsKey));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const [note, writeNote] = state(""),
    [branchName, rename] = state("");
  function snapshot(chosen = sel) {
    return {
      ...item,
      versions,
      chosen,
      layout,
      projectId: item.projectId || item.id,
    };
  }
  async function logRun(sketches, values) {
    const id = "local-" + crypto.randomUUID();
    const timeline = appendVersions(versions, sel, sketches, layout, id);
    const entry = {
      ...snapshot(),
      ...values,
      versions: timeline.slice(versions.length),
      chosen: 0,
      id,
      approved: false,
      created: Date.now(),
      start: versions.length,
    };
    delete entry.revision;
    const record = { ...entry, prior: versions };
    V(timeline);
    select(versions.length);
    change(values);
    M("");
    T(3);
    try {
      saveRuns(await updateList(runsKey, (current) => [record, ...current]));
    } catch {
      saveRuns((current) => [record, ...current]);
      toast("Run available until reload. Export to keep it.");
    }
  }
  function openRun(run, step = 3) {
    const { prior = [], ...entry } = run;
    // Historical runs are snapshots. Save an independent copy when the project already exists.
    if (mine.some((p) => nameKey(p.name) === nameKey(run.name))) {
      let n = 1;
      do {
        entry.name = run.name + " (run " + n++ + ")";
      } while (mine.some((p) => nameKey(p.name) === nameKey(entry.name)));
      entry.id = "local-" + crypto.randomUUID();
    }
    open(
      {
        ...entry,
        chosen: prior.length + entry.chosen,
        versions: [...prior, ...entry.versions],
      },
      step,
    );
  }
  async function saveCopy(project, name, history = []) {
    if (!name.trim()) return;
    const id = "local-" + crypto.randomUUID();
    const copy = {
      ...project,
      name: name.trim(),
      id,
      projectId: id,
      revision: crypto.randomUUID(),
      approved: false,
      created: Date.now(),
    };
    try {
      L(await updateList(libraryKey, (current) => mergeEntry(current, copy)));
      open(copy);
      if (history.length) {
        const records = history.map((r) => ({
          ...r,
          id: "local-" + crypto.randomUUID(),
          projectId: id,
          name: copy.name,
          approved: false,
        }));
        try {
          saveRuns(
            await updateList(runsKey, (current) => [...records, ...current]),
          );
        } catch {
          alert(
            "Project saved. There was not enough browser storage for the run history. Keep the backup.",
          );
        }
      }
    } catch (e) {
      alert(e.message);
    }
  }
  async function importProject(file) {
    if (!file) return;
    try {
      const data = readBackup(
        typeof file === "string" ? file : await file.text(),
      );
      let name = data.project.name,
        suffix = 1;
      while (all.some((i) => nameKey(i.name) === nameKey(name)))
        name = data.project.name + " (import " + suffix++ + ")";
      await saveCopy(data.project, name, data.runs);
    } catch {
      alert(
        "Unable to read this Icon Foundry backup. No existing project was replaced.",
      );
    }
  }
  function exportProject() {
    const current = snapshot();
    saveFile(
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".foundry.json",
      JSON.stringify(backup(current, runs)),
    );
  }
  async function uploadSnapshot() {
    try {
      const current = snapshot();
      current.approved = active;
      const result = await cloud("", backup(current, runs));
      toast(
        result.approved
          ? "Approved snapshot saved to cloud"
          : "Draft snapshot saved to cloud",
      );
    } catch (e) {
      alert(e.message);
    }
  }
  function compare() {
    const elements = boardElements(versions, convertToExcalidrawElements);
    const width = Math.max(...elements.map((e) => e.x + e.width));
    return (
      <div className="edit">
        <div className="between">
          <b>
            {item.name} · {versions.length} versions
          </b>
          <div>
            <button
              onClick={() =>
                saveFile(
                  "comparison.excalidraw",
                  serializeAsJSON(elements, {}, {}, "local"),
                )
              }
            >
              Export board
            </button>
            <button className="primary" onClick={() => M("")}>
              Back to studio
            </button>
          </div>
        </div>
        <Excalidraw
          viewModeEnabled
          initialData={{
            ...scene(elements),
            scrollToContent: true,
            appState: {
              zoom: {
                value: Math.max(0.1, Math.min(1.3, (innerWidth - 120) / width)),
              },
            },
          }}
        />
      </div>
    );
  }
  const all = [
      ...mine,
      ...library.filter(
        (base) =>
          !mine.some(
            (local) =>
              local.approved && nameKey(local.name) === nameKey(base.name),
          ),
      ),
    ],
    v = versions[sel],
    els = v.els;
  const toast = (t) => {
    N(t);
    setTimeout(() => N(""), 3000);
  };
  function select(i) {
    S(i);
    if (versions[i]?.layout != null) F(versions[i].layout);
    Z(1);
  }
  function open(next, step = 3) {
    fail("");
    searchTerm("");
    set(next);
    V(
      next.versions ||
        build(next).map((version, i) =>
          i === 2 ? { ...version, status: "approved" } : version,
        ),
    );
    select(next.chosen ?? 2);
    F(next.layout ?? form(next.role, next.name));
    T(step);
    P("studio");
    M("");
    Q("");
    R("");
    U([]);
  }
  function dialog(edit = false) {
    A(edit ? item.name : "");
    B(edit ? item.role : "");
    C(edit ? item.purpose : "");
    D(edit ? item.data : "");
    M(edit ? "brief" : "new");
  }
  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const found = library.find(
      (l) => l.name.toLowerCase() === name.trim().toLowerCase(),
    );
    const r =
      role ||
      found?.role ||
      (/\b(llms?|large language models?|embedding models?|vector (?:databases?|dbs?|stores?)|tokenizers?|retrievers?|rerankers?|ai agents?|tool calling|mcp servers?|mcp clients?|language models?)\b/i.test(name)
        ? "AI & LLM"
        : /store|storage|cache|database|index/i.test(name)
        ? "Storage"
        : /user|client|phone/i.test(name)
          ? "Endpoint"
          : /queue|message/i.test(name)
            ? "Messaging"
            : /server|worker|function/i.test(name)
              ? "Compute"
              : "Network");
    const mark =
      found?.mark ||
      matches(name + " " + purpose + " " + data)[0] ||
      {
        Storage: "database",
        "AI & LLM": "brain-circuit",
        Compute: "cpu",
        Messaging: "mail",
        Endpoint: "monitor",
        Network: "network",
      }[r];
    const draft = {
      id:
        modal === "brief" && custom(item.id)
          ? item.id
          : "local-" + crypto.randomUUID(),
      name: name.trim(),
      role: r,
      mark,
      purpose: purpose.trim() || found?.purpose || "",
      data: data.trim() || found?.data || "",
      refs: found?.refs || [],
      layout: form(r, name),
      shape:
        found?.shape ||
        (/rate limit/i.test(name)
          ? "Show incoming bursts becoming a controlled flow."
          : ""),
      detail: found?.detail || "",
      approved: false,
    };
    if (modal === "brief" && item.name === draft.name)
      Object.assign(draft, {
        web: item.web,
        pictures: item.pictures,
        measurements: item.measurements,
        mark: item.mark,
        shape: item.shape,
        detail: item.detail,
      });
    if (modal === "brief")
      Object.assign(draft, {
        revision: item.revision,
        projectId: item.projectId,
        origin: item.origin,
      });
    draft.versions =
      modal === "brief"
        ? versions
        : found && !found.versions
          ? build(found)
          : [
              {
                title: "First sketch",
                els: generate(draft, draft.layout),
                why:
                  "A " +
                  mark +
                  " mark inside the default " +
                  r.toLowerCase() +
                  " form.",
              },
            ];
    draft.chosen = modal === "brief" ? sel : draft.versions.length - 1;
    open(draft, 1);
  }
  function change(values) {
    set({ ...item, ...values, approved: false });
  }
  async function persist(approved, updated = versions) {
    if (approved && updated[sel].status === "rejected")
      return alert("Reopen the rejected version before approval.");
    const reviewed = approved
      ? decision(updated, sel, "approved", updated[sel].note || "")
      : updated;

    const previous = mine.find((i) => i.id === item.id);
    // Review changes keep an existing final unless that version is rejected.
    const finalIndex = approved
      ? sel
      : previous?.approved && reviewed[previous.chosen]?.status !== "rejected"
        ? previous.chosen
        : -1;
    const id = custom(item.id) ? item.id : "local-" + crypto.randomUUID();
    const entry = {
      ...snapshot(),
      id,
      approved: finalIndex >= 0,
      versions: reviewed,
      chosen: finalIndex >= 0 ? finalIndex : sel,
      layout,
      revision: crypto.randomUUID(),
    };
    try {
      const list = await updateList(libraryKey, (current) =>
        mergeEntry(current, entry, item.revision),
      );
      L(list);
      set(entry);
      V(reviewed);
      M("");
      toast(
        approved
          ? "Added to library and design history"
          : "Draft saved on this browser",
      );
    } catch (error) {
      alert(
        error.name === "QuotaExceededError"
          ? "Browser storage is full. Export your design to keep it."
          : error.message,
      );
    }
  }
  function add(els, title, why) {
    logRun([{ els: structuredClone(els), title, why }], {});
  }
  function download(type) {
    const file = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (type === "png")
      exportToBlob({
        ...scene(els),
        mimeType: "image/png",
        exportPadding: 12,
        getDimensions: (w, h) => ({ width: w * 3, height: h * 3, scale: 3 }),
      }).then((blob) => saveFile(file + ".png", blob));
    if (type === "svg")
      exportToSvg({ ...scene(els), exportPadding: 12 }).then((svg) =>
        saveFile(file + ".svg", svg.outerHTML, "image/svg+xml"),
      );
    if (type === "excalidraw")
      saveFile(
        file + "." + type,
        serializeAsJSON(
          els,
          { viewBackgroundColor: "transparent" },
          {},
          "local",
        ),
      );
    if (type === "excalidrawlib")
      saveFile(file + "." + type, JSON.stringify(libraryItem(item.name, els)));
    M("");
  }
  const markerList = [
    ...new Set([
      ...(refQuery ? [] : [item.mark]),
      ...matches(refQuery || item.name + " " + item.data + " " + item.purpose),
      ...(!refQuery
        ? [
            "box",
            "archive",
            "files",
            "globe",
            "server",
            "cloud",
            "network",
            "database",
            "zap",
          ]
        : []),
    ]),
  ].slice(0, 12);
  const active = item.approved && (item.chosen ?? 2) === sel;
  const currentWhy =
    item.id === "object-storage" && sel === 0
      ? "The three tiers communicate capacity, but resemble a server. The small bucket is hard to distinguish at diagram size."
      : v.why;
  const Exports = (
    <div className="menu">
      {[
        ["excalidraw", "Excalidraw scene"],
        ["excalidrawlib", "Library item"],
        ["svg", "SVG vector"],
        ["png", "PNG image"],
      ].map(([k, t]) => (
        <button key={k} onClick={() => download(k)}>
          {t}
          <small>.{k}</small>
        </button>
      ))}
    </div>
  );
  const [busy, busySet] = state(""),
    [issue, fail] = state(""),
    [term, searchTerm] = state("");
  const selectedSources = item.web?.filter((s) => !s.excluded) || [];
  async function run(kind) {
    const lookup = kind === "research";
    M("");
    busySet(
      lookup
        ? "Checking documentation and Wikipedia…"
        : "Drawing three variations…",
    );
    fail("");
    try {
      const payload = lookup
        ? { name: term || item.name }
        : {
            name: item.name,
            role: item.role,
            purpose: item.purpose,
            data: item.data,
            metaphor: item.shape,
            detail: item.detail,
            form: forms[layout],
            suggestedMark: item.mark,
            sources: selectedSources.map((s) => s.title + " — " + s.summary),
            visualObservations: item.measurements,
            previous: versions.slice(-6).map((v) => v.title),
          };
      const response = await fetch("/api/" + kind, {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Pipeline unavailable");
      if (lookup) {
        change({
          web: result.sources,
          pictures: result.pictures,
          measurements: [],
        });
        return;
      }
      const sketches = result.designs.map((d) => ({
        ...d,
        title: "AI · " + d.title,
        model: result.model,
        web: selectedSources,
        layout,
        measurements: item.measurements,
        els: generate({ ...item, mark: d.mark, quantity: d.quantity }, layout),
      }));
      await logRun(sketches, {
        purpose: item.purpose || result.purpose,
        data: item.data || result.data,
      });
    } catch (e) {
      fail(e.message);
    } finally {
      busySet("");
    }
  }
  const aiButton = (
    <button className="primary wide" onClick={() => run("design")}>
      <Layers />
      Generate 3 AI sketches
    </button>
  );
  const evidence = stage === 1 ? item.web : v.web || item.web;
  const citations = evidence?.length ? (
    <div className="evidence">
      <h4>Sources · Wikipedia excerpts CC BY-SA</h4>
      {evidence.map((s) => (
        <details key={s.url} open={stage === 1}>
          <summary>{s.title}</summary>
          {s.ref && refs[s.ref] && <img alt={s.title} src={refs[s.ref]} />}
          {s.provider && <small>{s.provider}</small>}
          {stage === 1 && (
            <button
              className="text"
              onClick={() =>
                change({
                  measurements: [],
                  web: item.web.map((source) =>
                    source === s
                      ? { ...source, excluded: !source.excluded }
                      : source,
                  ),
                })
              }
            >
              {s.excluded ? "Include in brief" : "✓ Included · Remove"}
            </button>
          )}
          {s.image && (
            <img src={s.image} alt={s.title} referrerPolicy="no-referrer" />
          )}
          <p>{s.summary}</p>
          <a href={s.url} target="_blank" rel="noreferrer">
            Read source ↗
          </a>
        </details>
      ))}
    </div>
  ) : null;
  const normalize = nameKey;
  const same = (a, b) => normalize(a) === normalize(b);
  const duplicate = [...all, ...runs, ...(example ? [example] : [])].find((i) =>
    same(i.name, name),
  );
  const last = runs[0] || example;
  const results = all.filter(
    (i) =>
      (category === "All" || i.role === category) &&
      normalize(i.name + " " + i.role + " " + i.purpose).includes(
        normalize(query),
      ),
  );
  const recent = [...runs, ...(example ? [example] : [])].filter((i) =>
    normalize(i.name).includes(normalize(query)),
  );
  const showEdit = () => M("editor");
  return (
    <>
      {busy && (
        <div className="overlay" role="status">
          <section className="dialog">
            <h3>{busy}</h3>
            <progress />
          </section>
        </div>
      )}
      <header>
        <div className="bar">
          <button
            className="brand"
            onClick={() => {
              P("home");
              Q("");
              filter("All");
            }}
          >
            <span>
              <Layers size={23} strokeWidth={2.4} />
            </span>
            Icon Foundry
          </button>
          <nav>
            <button
              className={page === "home" ? "active" : ""}
              onClick={() => {
                P("home");
                Q("");
                filter("All");
              }}
            >
              <Home />
              Home
            </button>
            <button
              className={page === "studio" ? "active" : ""}
              onClick={() => P("studio")}
            >
              <PencilRuler />
              Studio
            </button>
            <button
              className={page === "library" ? "active" : ""}
              onClick={() => {
                P("library");
                Q("");
              }}
            >
              <Library />
              Library
            </button>
            <a href="history.html" target="_blank">
              <History />
              Design history
              <ExternalLink size={13} />
            </a>
          </nav>
          <button className="primary" onClick={() => dialog()}>
            <Plus />
            New icon
          </button>
        </div>
      </header>
      <main>
        {page === "home" ? (
          <div className="home">
            <div className="hero">
              <div>
                <div className="eyebrow">SYSTEM DESIGN ICONS</div>
                <h1>Find an icon or create one</h1>
                <div className="lookup">
                  <Search />
                  <input
                    type="search"
                    aria-label="Find icons"
                    placeholder="Search by name or purpose, e.g. cache"
                    value={query}
                    onChange={(e) => {
                      Q(e.target.value);
                      filter("All");
                    }}
                  />
                </div>
                <div className="chips">
                  {["All", ...Object.keys(palettes)].map((c) => (
                    <button
                      key={c}
                      className={category === c ? "selected" : ""}
                      onClick={() => filter(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <section className="last">
                <div className="between">
                  <b>
                    {runs.length
                      ? "Last pipeline run"
                      : example
                        ? "Example pipeline run"
                        : "Pipeline runs"}
                  </b>
                  <History />
                </div>
                {last ? (
                  <>
                    <button className="resume" onClick={() => openRun(last)}>
                      <Preview els={last.versions[last.chosen].els} />
                      <div>
                        {last.name}
                        <small>
                          {last.versions.length}{" "}
                          {last.versions.length === 1 ? "sketch" : "sketches"} ·{" "}
                          {new Date(last.created).toLocaleString()}
                        </small>
                      </div>
                      <ArrowRight />
                    </button>
                    <div className="formats">
                      <button onClick={() => openRun(last, 4)}>
                        <Download />
                        Export
                      </button>
                      {!runs.length && example ? (
                        <a href="comparison.html?phase2" target="_blank">
                          Compare in Excalidraw ↗
                        </a>
                      ) : (
                        "Scene · Library · SVG · PNG"
                      )}
                    </div>
                  </>
                ) : (
                  <p>
                    Your latest sketches will appear here. Export an Excalidraw
                    scene, library item, SVG or PNG.
                  </p>
                )}
              </section>
            </div>
            <div className="between projects">
              <h3>Project history</h3>
              {hosted && (
                <button className="text" onClick={() => M("cloud")}>
                  Cloud workspace
                </button>
              )}
              <label className="upload">
                <Upload />
                Import backup
                <input
                  hidden
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    importProject(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            {recent.length > 0 && (
              <details className="runs" open={!!query}>
                <summary>Pipeline runs ({recent.length})</summary>
                {recent.map((r) => (
                  <button
                    className="option"
                    key={r.id}
                    onClick={() => openRun(r)}
                  >
                    {r.name}
                    <small>
                      {r.versions.length} versions ·{" "}
                      {new Date(r.created).toLocaleString()}
                    </small>
                    <ArrowRight />
                  </button>
                ))}
              </details>
            )}
            <div className="between">
              <h2>
                {query ? "Matching icons" : "Icon collection"}{" "}
                <small>{results.length}</small>
              </h2>
              <button
                className="text"
                onClick={() => {
                  P("library");
                  Q("");
                }}
              >
                Open library <ArrowRight />
              </button>
            </div>
            {!results.length && (
              <p>
                No matching library icons.{" "}
                <button
                  className="text"
                  onClick={() => {
                    dialog();
                    A(query.slice(0, 50));
                  }}
                >
                  Create {query || "an icon"} <Plus />
                </button>
              </p>
            )}
            <div className="grid">
              {groupedIcons(results, (i) => (
                <button key={i.id} onClick={() => open(i)}>
                  <Preview
                    els={i.versions ? i.versions[i.chosen].els : catalog[i.id]}
                  />
                  <b>{i.name}</b>
                  <small>
                    {i.role} · {i.approved ? "Approved" : "Draft"}
                  </small>
                </button>
              ))}
            </div>
          </div>
        ) : page === "library" ? (
          <>
            <div className="title">
              <h1>Icon library</h1>
              <button
                className="outline"
                onClick={() => {
                  const bundle = libraryItem("", []);
                  bundle.libraryItems = all
                    .filter((i) => i.approved)
                    .map(
                      (i) =>
                        libraryItem(
                          i.name,
                          i.versions ? i.versions[i.chosen].els : catalog[i.id],
                        ).libraryItems[0],
                    );
                  saveFile("foundry.excalidrawlib", JSON.stringify(bundle));
                }}
              >
                <Download />
                Export approved icons
              </button>
            </div>
            <input
              placeholder="Search components"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <div className="grid">
              {groupedIcons(all.filter((i) =>
                  i.name.toLowerCase().includes(query.toLowerCase()),
                ), (i) => (
                  <button key={i.id} onClick={() => open(i)}>
                    <Preview
                      els={
                        i.versions ? i.versions[i.chosen].els : catalog[i.id]
                      }
                    />
                    <b>{i.name}</b>
                    <small>
                      {custom(i.id)
                        ? i.approved
                          ? "Local · Approved"
                          : "Local · Draft"
                        : i.role}
                    </small>
                  </button>
                ))}
            </div>
            {!all.some((i) =>
              i.name.toLowerCase().includes(query.toLowerCase()),
            ) && <p>No matching icons. Try a new name.</p>}
          </>
        ) : (
          <>
            <div className="title">
              <div className="row">
                <button className="chooser" onClick={() => M("choose")}>
                  <h1>{item.name}</h1>
                  <ChevronDown />
                </button>
                <span className={"badge " + (active ? "green" : "")}>
                  <i />
                  {active
                    ? "Approved"
                    : v.status === "rejected"
                      ? "Rejected"
                      : "Draft"}
                </span>
              </div>
              <div className="row actions">
                <button className="outline" onClick={() => persist(false)}>
                  Save draft
                </button>
                <div className="relative">
                  <button
                    className="dark"
                    onClick={() => M(modal === "export" ? "" : "export")}
                  >
                    <Download />
                    Export
                    <ChevronDown />
                  </button>
                  {modal === "export" && Exports}
                </div>
              </div>
            </div>
            <div className="steps">
              {steps.map((s, i) => {
                const I = icons[i];
                return (
                  <React.Fragment key={s}>
                    {i > 0 && <span className="bridge" />}
                    <button
                      className={stage === i ? "now" : i < stage ? "done" : ""}
                      onClick={() => T(i)}
                    >
                      <span>{i < stage ? <Check /> : <I />}</span>
                      {s}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="work">
              <div className="left">
                <section className={"canvas " + (zoom > 1 ? "magnified" : "")}>
                  <div className="float top">
                    <span className="canvaslabel">
                      <i />
                      Live preview
                    </span>
                    <button className="outline editBtn" onClick={showEdit}>
                      <PenLine />
                      Edit in Excalidraw
                    </button>
                  </div>
                  <div className="art" onDoubleClick={showEdit}>
                    <Preview els={els} zoom={zoom} />
                  </div>
                  <div className="float bottom">
                    <div className="tools">
                      <button
                        aria-label="Zoom out"
                        onClick={() => Z(Math.max(0.25, zoom - 0.25))}
                      >
                        <Minus />
                      </button>
                      <button onClick={() => Z(1)}>
                        {Math.round(zoom * 100)}%
                      </button>
                      <button
                        aria-label="Zoom in"
                        onClick={() => Z(Math.min(3, zoom + 0.25))}
                      >
                        <Plus />
                      </button>
                    </div>
                    <button
                      className="outline square"
                      title="Expand preview"
                      onClick={() => M("large")}
                    >
                      <Maximize />
                    </button>
                  </div>
                </section>
                <div className="between versionTitle">
                  <h3>
                    Iterations <small>{versions.length}</small>
                  </h3>
                  <button className="text" onClick={() => M("compare")}>
                    Compare all
                  </button>
                  <button className="text" onClick={() => M("generate")}>
                    <Plus />
                    New iteration
                  </button>
                </div>
                <div
                  className="strip"
                  ref={(el) => {
                    if (
                      el &&
                      (sel === versions.length - 1 ||
                        (sel === versions.length - 3 && v.model))
                    )
                      el.scrollLeft = el.scrollWidth;
                  }}
                >
                  {versions.map((x, i) => (
                    <button
                      key={i}
                      className={i === sel ? "chosen" : ""}
                      onClick={() => {
                        select(i);
                        T(3);
                      }}
                    >
                      <Preview els={x.els} />
                      <span>
                        V{i + 1} <em>{x.title}</em>
                        {x.status && x.status !== "draft" && (
                          <small>{x.status}</small>
                        )}
                      </span>
                      {i === sel && <Check className="tick" />}
                    </button>
                  ))}
                </div>
              </div>
              <section className="panel" key={stage}>
                <div className="inside">
                  <div className="eyebrow">STEP 0{stage + 1} / 05</div>
                  <h2>
                    {
                      [
                        "Component brief",
                        "Visual references",
                        "Design philosophy",
                        "Design rationale",
                        "Final output",
                      ][stage]
                    }
                  </h2>
                  {issue && <p role="alert">{issue}</p>}
                  {hosted && [1, 2, 4].includes(stage) && (
                    <button className="text" onClick={() => M("cloud")}>
                      Cloud workspace
                    </button>
                  )}
                  {stage === 0 && (
                    <>
                      <h4>Component</h4>
                      <p>
                        {item.name} · {item.role}
                      </p>
                      <h4>Purpose</h4>
                      <p>
                        {item.purpose ||
                          "Describe the job this component performs."}
                      </p>
                      <h4>Handles</h4>
                      <p>{item.data || "No data specified"}</p>
                      <button className="outline" onClick={() => dialog(true)}>
                        <PenLine />
                        Edit brief
                      </button>
                    </>
                  )}
                  {stage === 1 && (
                    <>
                      <input
                        aria-label="Research topic"
                        placeholder={item.name}
                        value={term}
                        maxLength={100}
                        onChange={(e) => searchTerm(e.target.value)}
                      />
                      <button
                        className="primary wide"
                        onClick={() => run("research")}
                      >
                        <Search />
                        Research online
                      </button>
                      <p>
                        Wikipedia receives the topic. Matched official
                        documentation is fetched directly. Review sources before
                        generating.
                      </p>
                      {item.pictures?.length > 0 && (
                        <>
                          <h4>Article illustrations</h4>
                          <div className="refs illustrations">
                            {item.pictures.map((pic) => (
                              <a
                                key={pic.url}
                                target="_blank"
                                rel="noreferrer"
                                href={pic.url}
                                title={pic.title}
                              >
                                <img
                                  alt={pic.title}
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.target.replaceWith(
                                      document.createTextNode(pic.title),
                                    );
                                  }}
                                  src={pic.image}
                                />
                              </a>
                            ))}
                          </div>
                        </>
                      )}
                      {citations}
                      <Measurements
                        images={[
                          ...selectedSources
                            .filter((s) => s.ref && refs[s.ref])
                            .map((s) => ({ url: refs[s.ref], title: s.title })),
                          ...(item.pictures || []).map((pic) => ({
                            url: pic.image,
                            title: pic.title,
                          })),
                          ...uploaded.map((url, i) => ({
                            url,
                            title: "Upload " + (i + 1),
                          })),
                        ]}
                        onResult={(measurements) => change({ measurements })}
                      />
                      {observations(item.measurements)}
                      <p>
                        Choose a Lucide symbol to build the next sketch. Search
                        by object or action.
                      </p>
                      <input
                        value={refQuery}
                        placeholder="Search symbols"
                        onChange={(e) => R(e.target.value)}
                      />
                      <div className="refs">
                        {markerList.map((n) => (
                          <button
                            key={n}
                            className={item.mark === n ? "chosen" : ""}
                            onClick={() => change({ mark: n })}
                          >
                            <Mark name={n} />
                            <small>{n}</small>
                          </button>
                        ))}
                      </div>
                      {!markerList.length && (
                        <p>No match. Try “server” or “key”.</p>
                      )}
                      <h4>Reference images</h4>
                      <div className="refs">
                        {item.refs.map((key) => (
                          <a
                            key={key}
                            target="_blank"
                            href={
                              [
                                "ref-aws",
                                "dns-ref-route",
                                "storage-ref-s3ref",
                                "client-ref-clientaws",
                                "cache-ref-cacheaws",
                              ].includes(key)
                                ? "https://aws.amazon.com/architecture/icons/"
                                : "https://cloud.google.com/icons"
                            }
                          >
                            <img src={refs[key]} />
                            <small>{vendor[key]}</small>
                          </a>
                        ))}
                        {uploaded.map((url) => (
                          <a key={url} href={url} target="_blank">
                            <img src={url} />
                          </a>
                        ))}
                      </div>
                      <label className="outline upload">
                        <Upload />
                        Attach inspiration
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          multiple
                          hidden
                          onChange={(e) =>
                            U([
                              ...uploaded,
                              ...Array.from(e.target.files).map((f) =>
                                URL.createObjectURL(f),
                              ),
                            ])
                          }
                        />
                      </label>
                      <small>
                        Analysis runs in your browser. Only the measurements
                        enter the AI brief.
                      </small>
                    </>
                  )}
                  {stage === 2 && (
                    <>
                      <p>
                        Translate the component’s job into a recognizable shape.
                      </p>
                      {observations(item.measurements)}
                      {aiButton}
                      <p>
                        Uses the brief, selected form and{" "}
                        {selectedSources.length} web sources with{" "}
                        {hosted ? "Cloudflare Workers AI" : "local Ollama"}.
                      </p>
                      {Object.entries({
                        purpose: "Why it exists",
                        data: "What it handles",
                        shape: "Visual metaphor",
                        detail: "Distinguishing detail",
                      }).map(([k, t]) => (
                        <label key={k}>
                          {t}
                          <textarea
                            rows="2"
                            value={item[k]}
                            placeholder={
                              k === "shape"
                                ? "What does the " + item.mark + " suggest?"
                                : t
                            }
                            onChange={(e) => change({ [k]: e.target.value })}
                          />
                        </label>
                      ))}
                      <h4>Form</h4>
                      {forms.map((f, i) => (item.role !== "AI & LLM" || i === 2) && (
                        <button
                          key={i}
                          className={"option " + (layout === i ? "chosen" : "")}
                          onClick={() => F(i)}
                        >
                          {f}
                          {i === form(item.role, item.name) && (
                            <small>Suggested for {item.role}</small>
                          )}
                        </button>
                      ))}
                    </>
                  )}
                  {stage === 3 && (
                    <>
                      <div className="between">
                        <b>
                          Version {sel + 1}
                          {Number.isInteger(v.parent)
                            ? " · from V" + (v.parent + 1)
                            : ""}
                        </b>
                        <button
                          className="text"
                          onClick={() => {
                            writeNote(v.note || "");
                            rename(item.name + " branch");
                            M("versions");
                          }}
                        >
                          <GitBranch />
                          Version history
                        </button>
                      </div>
                      {item.origin && <p>Branched from {item.origin}</p>}
                      {v.note && <p className="annotation">{v.note}</p>}
                      {[
                        [
                          Lightbulb,
                          "Purpose",
                          item.purpose ||
                            "Define the component’s job in the brief.",
                        ],
                        [Shapes, "Visual metaphor", currentWhy],
                        [
                          Palette,
                          v.reviewNote ? "Studio review" : "Design choices",
                          v.tradeoff
                            ? v.tradeoff
                            : sel === (item.chosen ?? 2) && item.detail
                              ? item.detail
                              : "The " +
                                item.role.toLowerCase() +
                                " palette and hatched surfaces keep this version consistent with the library.",
                        ],
                      ].map(([I, t, desc]) => (
                        <div key={t} className="reason">
                          <span>
                            <I />
                          </span>
                          <div>
                            <b>{t}</b>
                            <p>{desc}</p>
                          </div>
                        </div>
                      ))}
                      <button
                        className="outline wide"
                        onClick={() => M("review")}
                      >
                        Check sizes and compare
                      </button>
                      {observations(v.measurements)}
                      {v.model && (
                        <p>
                          Generated by {v.model} · {forms[v.layout]} · {v.mark}
                        </p>
                      )}
                      {citations}
                      {!v.quantity && (
                        <div className="sources">
                          <h4>References</h4>
                          <div className="row">
                            {v.mark ? (
                              <button onClick={() => T(1)}>
                                <Mark name={v.mark} />
                                Lucide · {v.mark}
                              </button>
                            ) : item.refs.length ? (
                              item.refs.map((k) => (
                                <button key={k} onClick={() => T(1)}>
                                  <img src={refs[k]} />
                                  {vendor[k]}
                                </button>
                              ))
                            ) : (
                              <button onClick={() => T(1)}>
                                <Mark name={item.mark} />
                                Lucide · {item.mark}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {stage === 4 && (
                    <>
                      <p>
                        Version {sel + 1} · {v.title}
                      </p>
                      <p>{currentWhy}</p>
                      {Exports}
                      <button className="outline wide" onClick={exportProject}>
                        Export project backup
                      </button>
                      {hosted && (
                        <>
                          <button
                            className="outline wide"
                            onClick={uploadSnapshot}
                          >
                            Save cloud snapshot
                          </button>
                          <p>
                            Uploads the current version history and related
                            runs. Only the selected approved version is
                            available to the skill.
                          </p>
                        </>
                      )}
                      <button
                        disabled={v.status === "rejected"}
                        className="primary wide"
                        onClick={() => persist(true)}
                      >
                        <Check />
                        Approve & save to library
                      </button>
                      <p>
                        Saved in this browser. Export a file to reuse it
                        elsewhere.
                      </p>
                    </>
                  )}
                </div>
                {stage !== 4 && (
                  <div className="foot">
                    <button
                      aria-label="Previous step"
                      disabled={!stage}
                      onClick={() => T(stage - 1)}
                    >
                      <ArrowLeft />
                    </button>
                    <button
                      className="primary"
                      onClick={() =>
                        stage === 2 ? M("generate") : T(stage + 1)
                      }
                    >
                      {
                        [
                          "Find references",
                          "Define philosophy",
                          "Create iteration",
                          "Review output",
                        ][stage]
                      }
                      <ArrowRight />
                    </button>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
      {modal === "compare" && compare()}
      {modal === "editor" && (
        <Edit
          els={els}
          close={() => M("")}
          commit={(es) =>
            add(
              es,
              "Canvas edit",
              "Manual changes saved from Excalidraw. " + (item.detail || ""),
            )
          }
        />
      )}
      {modal === "export" && <div className="shield" onClick={() => M("")} />}
      {modal && !["editor", "export", "compare"].includes(modal) && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <section className={"dialog " + modal}>
            <button className="x" aria-label="Close" onClick={() => M("")}>
              <X />
            </button>
            {modal === "review" && (
              <Review
                els={els}
                item={item}
                layout={v.layout ?? layout}
                catalog={catalog}
                Preview={Preview}
              />
            )}
            {modal === "cloud" && (
              <Workspace load={importProject} close={() => M("")} />
            )}
            {modal === "versions" && (
              <>
                <h2>Version history</h2>
                <p>{item.name} · Select a version to review or restore.</p>
                <div className="timeline">
                  {versions.map((x, i) => (
                    <button
                      key={i}
                      className={"option " + (sel === i ? "chosen" : "")}
                      onClick={() => {
                        select(i);
                        writeNote(x.note || "");
                      }}
                    >
                      <Preview els={x.els} />
                      <span>
                        V{i + 1} · {x.title}
                        <small>
                          {x.status || "draft"}{" "}
                          {Number.isInteger(x.parent)
                            ? "· from V" + (x.parent + 1)
                            : ""}{" "}
                          {x.created
                            ? new Date(x.created).toLocaleString()
                            : ""}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
                <label>
                  Review note for V{sel + 1}
                  <textarea
                    value={note}
                    onChange={(e) => writeNote(e.target.value)}
                    placeholder="What works? What should change?"
                  />
                </label>
                <div className="reviewActions">
                  <button
                    className="outline"
                    onClick={() =>
                      persist(
                        false,
                        decision(versions, sel, v.status || "draft", note),
                      )
                    }
                  >
                    Save note
                  </button>
                  <button
                    className="outline"
                    onClick={() =>
                      persist(
                        false,
                        decision(
                          versions,
                          sel,
                          v.status === "rejected" ? "draft" : "rejected",
                          note,
                        ),
                      )
                    }
                  >
                    {v.status === "rejected" ? "Reopen" : "Reject"}
                  </button>
                  <button
                    className="primary"
                    disabled={v.status === "rejected"}
                    onClick={() =>
                      persist(true, decision(versions, sel, "approved", note))
                    }
                  >
                    Approve
                  </button>
                </div>
                <button
                  className="outline wide"
                  onClick={() => logRun([restored(v, sel)], {})}
                >
                  Restore V{sel + 1} as new version
                </button>
                <label>
                  Branch name
                  <input
                    value={branchName}
                    onChange={(e) => rename(e.target.value)}
                  />
                </label>
                <button
                  className="primary wide"
                  disabled={!branchName.trim()}
                  onClick={() =>
                    saveCopy(
                      {
                        ...snapshot(),
                        origin: item.name + " · V" + (sel + 1),
                        versions: [
                          { ...v, parent: null, status: "draft", note },
                        ],
                        chosen: 0,
                      },
                      branchName,
                    )
                  }
                >
                  Create branch
                </button>
                <button className="text wide" onClick={exportProject}>
                  Export project backup
                </button>
              </>
            )}
            {modal === "large" && <Preview els={els} />}
            {modal === "choose" && (
              <>
                <h2>Open component</h2>
                <input
                  autoFocus
                  value={query}
                  placeholder="Search components"
                  onChange={(e) => Q(e.target.value)}
                />
                {all
                  .filter((i) =>
                    i.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((i) => (
                    <button
                      key={i.id}
                      className="option"
                      onClick={() => open(i)}
                    >
                      {i.name}
                      <small>{i.role}</small>
                    </button>
                  ))}
              </>
            )}
            {["brief", "new"].includes(modal) && (
              <form onSubmit={submit}>
                <h2>{modal === "new" ? "New icon" : "Edit brief"}</h2>
                {modal === "new" && name.trim() && duplicate && (
                  <button
                    type="button"
                    className="option chosen"
                    onClick={() => open(duplicate)}
                  >
                    Open existing {duplicate.name}
                    <ArrowRight />
                  </button>
                )}
                <label>
                  Component name
                  <input
                    autoFocus
                    required
                    maxLength={50}
                    placeholder="e.g. Rate Limiter"
                    value={name}
                    onChange={(e) => A(e.target.value)}
                  />
                </label>
                <label>
                  Role
                  <select value={role} onChange={(e) => B(e.target.value)}>
                    <option value="">Suggest from name</option>
                    {Object.keys(palettes).map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <label>
                  What does it do?
                  <textarea
                    value={purpose}
                    placeholder="Limit the number of requests per minute"
                    onChange={(e) => C(e.target.value)}
                  />
                </label>
                <label>
                  What does it handle?
                  <input
                    value={data}
                    placeholder="Requests, counters, time windows"
                    onChange={(e) => D(e.target.value)}
                  />
                </label>
                <button className="primary wide" disabled={!name.trim()}>
                  Find references <ArrowRight />
                </button>
              </form>
            )}
            {modal === "generate" && (
              <>
                <h2>New iteration</h2>
                {issue && <p role="alert">{issue}</p>}
                {aiButton}
                <h4>Manual sketch</h4>
                <button
                  className="option"
                  onClick={() => {
                    M("");
                    T(1);
                  }}
                >
                  <Mark name={item.mark} />
                  {item.mark}
                  <small>Change symbol</small>
                </button>
                {forms.map((f, i) => (item.role !== "AI & LLM" || i === 2) && (
                  <button
                    key={i}
                    className={"option " + (layout === i ? "chosen" : "")}
                    onClick={() => F(i)}
                  >
                    {f}
                    {i === layout && <Check />}
                  </button>
                ))}
                <label>
                  Reason for this version
                  <textarea
                    value={item.shape}
                    placeholder="Explain your metaphor"
                    onChange={(e) => change({ shape: e.target.value })}
                  />
                </label>
                <button
                  className="primary wide"
                  onClick={() =>
                    add(
                      generate(item, layout),
                      forms[layout],
                      (item.shape ||
                        "The " + item.mark + " identifies " + item.name + ".") +
                        " " +
                        [
                          "Offset panels show depth and leave room for connectors. They do not imply a replica count.",
                          "Layers suggest stored entries or copies.",
                          "A single outline avoids implying multiple instances.",
                        ][layout],
                    )
                  }
                >
                  Create sketch
                  <ArrowRight />
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {msg && <div className="toast">{msg}</div>}
    </>
  );
}
async function start() {
  if (location.pathname.endsWith("/comparison.html")) {
    document.getElementById("root").style.height = "100vh";
    const comparison = await fetch("comparison.json").then((r) => r.json());
    if (new URLSearchParams(location.search).has("phase2")) {
      const sample = await fetch("example.json").then((r) => r.json());
      comparison.elements = sample.versions.flatMap((v, i) => {
        const x = i * 280;
        const labels = convertToExcalidrawElements([
          {
            type: "text",
            x,
            y: 145,
            text: v.title.replace(/^AI · /, ""),
            fontSize: 20,
            strokeColor: "#28639e",
          },
        ]);
        labels[0].x += (220 - labels[0].width) / 2;
        return [
          ...v.els.map((e) => ({ ...e, x: e.x + x, index: null })),
          ...labels,
        ];
      });
    }
    root.render(
      <Excalidraw
        initialData={{
          ...comparison,
          scrollToContent: true,
          appState: {
            zoom: { value: Math.min(1.45, (innerWidth - 110) / 780) },
          },
        }}
      />,
    );
    return;
  }
  if (location.pathname.endsWith("/history.html")) {
    document.getElementById("root").style.height = "100vh";
    board = await fetch("history.json").then((r) => r.json());
    root.render(<HistoryBoard />);
    return;
  }
  [catalog, refs, example] = await Promise.all(
    ["catalog", "refs", "example"].map((n) => fetch(n + ".json").then((r) => r.json())),
  );
  const limiter = library.find((icon) => icon.id === "rate-limiter");
  limiter.versions = example.versions;
  limiter.chosen = example.chosen;
  const llm = library.find((icon) => icon.id === "llm");
  llm.versions = [
    { title: "Neural layers", els: catalog.llm, why: llm.shape },
    { title: "Next token", els: catalog["llm-next-token"], why: "A highlighted continuation shows the next token in a passage." },
    { title: "Attention", els: catalog["llm-attention"], why: "Arcs connect earlier tokens to the highlighted token." },
  ];
  llm.chosen = 0;
  const embedding = library.find((icon) => icon.id === "embedding-model");
  embedding.versions = [
    { title: "Text to vector", els: catalog[embedding.id], why: embedding.shape },
    {
      title: "Compression",
      els: catalog["embedding-model-compression"],
      why: "Text converges into a compact sequence of vector values.",
    },
    {
      title: "Semantic clusters",
      els: catalog["embedding-model-clusters"],
      why: "Nearby points represent texts with similar meanings.",
    },
  ];
  embedding.chosen = 0;
  const vectorDB = library.find((icon) => icon.id === "vector-database");
  vectorDB.versions = [
    { title: "Stored vectors", els: catalog[vectorDB.id], why: vectorDB.shape },
    {
      title: "Neighbor graph",
      els: catalog["vector-database-neighbors"],
      why: "Connected points illustrate similarity search.",
    },
    {
      title: "Vector records",
      els: catalog["vector-database-records"],
      why: "A highlighted row marks the closest matching record.",
    },
  ];
  vectorDB.chosen = 0;
  const retriever = library.find((icon) => icon.id === "retriever");
  retriever.versions = [
    {
      title: "Passage retrieval",
      els: catalog["retriever-passage"],
      why: "A highlighted passage leads to a document.",
    },
    { title: "Nearby matches", els: catalog.retriever, why: retriever.shape },
    {
      title: "Selected document",
      els: catalog["retriever-document"],
      why: "One document rises above the other candidates.",
    },
  ];
  retriever.chosen = 1;
  const reranker = library.find((icon) => icon.id === "reranker");
  reranker.versions = [
    { title: "Rank shift", els: catalog.reranker, why: reranker.shape },
    {
      title: "Relevance scores",
      els: catalog["reranker-scores"],
      why: "Descending bars show the new order by relevance.",
    },
    {
      title: "Document priority",
      els: catalog["reranker-priority"],
      why: "Dots below each document represent its relevance score.",
    },
  ];
  reranker.chosen = 0;
  const tokenizer = library.find((icon) => icon.id === "tokenizer");
  tokenizer.versions = [
    {
      title: "Text to tokens",
      els: catalog["tokenizer-text"],
      why: "Text becomes a sequence of discrete tokens.",
    },
    { title: "Token boundaries", els: catalog.tokenizer, why: tokenizer.shape },
    {
      title: "Subword split",
      els: catalog["tokenizer-subword"],
      why: "The word playing illustrates a possible split into play and ing.",
    },
  ];
  tokenizer.chosen = 1;
  const agent = library.find((icon) => icon.id === "ai-agent");
  agent.versions = [
    { title: "Tool loop", els: catalog[agent.id], why: agent.shape },
    {
      title: "Action choice",
      els: catalog["ai-agent-choice"],
      why: "A highlighted branch shows the action the model selects.",
    },
    {
      title: "Plan to goal",
      els: catalog["ai-agent-plan"],
      why: "A path links a task list to a goal.",
    },
  ];
  agent.chosen = 0;
  const toolCalling = library.find((icon) => icon.id === "tool-calling");
  toolCalling.versions = [
    { title: "Arguments to tool", els: catalog[toolCalling.id], why: toolCalling.shape },
    {
      title: "Model invocation",
      els: catalog["tool-calling-invocation"],
      why: "The model requests a tool call.",
    },
    {
      title: "Call and result",
      els: catalog["tool-calling-result"],
      why: "The tool receives input and returns a result.",
    },
  ];
  toolCalling.chosen = 0;
  const mcpServer = library.find((icon) => icon.id === "mcp-server");
  mcpServer.versions = [
    {
      title: "Capability hub",
      els: catalog["mcp-server-hub"],
      why: "Branches show several capabilities available from one server.",
    },
    {
      title: "Shared connector",
      els: catalog["mcp-server-connector"],
      why: "A plug represents the shared protocol.",
    },
    { title: "Tools and data", els: catalog[mcpServer.id], why: mcpServer.shape },
  ];
  mcpServer.chosen = 2;
  const mcpClient = library.find((icon) => icon.id === "mcp-client");
  mcpClient.versions = [
    { title: "Client connector", els: catalog[mcpClient.id], why: mcpClient.shape },
    {
      title: "Request and reply",
      els: catalog["mcp-client-exchange"],
      why: "Two arrows show the client and server exchanging messages.",
    },
    {
      title: "Inside the host",
      els: catalog["mcp-client-host"],
      why: "A plug at the edge of the host shows the client connection.",
    },
  ];
  mcpClient.chosen = 0;
  for (const { id, variants, chosen } of distributed) {
    const icon = library.find((entry) => entry.id === id);
    icon.versions = variants.map(({ key, title, why }) => ({
      title, why, els: catalog[key],
    }));
    icon.chosen = chosen;
  }
  root.render(<App />);
}
start().catch((e) => root.render(<p>{String(e)}</p>));
