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
import { Measurements, observations } from "./review";
import { VersionComparison } from "./version-comparison.jsx";
import { historyScene } from "./history.mjs";
import { readStudioRoute, writeStudioRoute, restoreRouteScroll } from "./navigation.js";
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
import "./workbench.css";
import "./version-comparison.css";
import {
  Home,
  Layers,
  Plus,
  Minus,
  Download,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Check,
  PenLine,
  Maximize,
  Lightbulb,
  GitBranch,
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
const custom = (id) => id.startsWith("local-") || /^[a-f0-9-]{36}$/i.test(id);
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
function FocusSurface({ className, label, close, children, returnFocusRef }) {
  const surface = useRef(null);
  const closeHandler = useRef(close);
  closeHandler.current = close;
  useEffect(() => {
    const node = surface.current;
    if (!node?.open) node?.showModal();
    const frame = requestAnimationFrame(() => {
      const target = surface.current?.querySelector("[data-dialog-initial-focus], [autofocus], [data-dialog-close]") || surface.current;
      target?.focus();
    });
    function onCancel(event) {
      event.preventDefault();
      closeHandler.current();
    }
    function onClick(event) {
      if (event.target === node) {
        const rect = node.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
          closeHandler.current();
        }
      }
    }
    node?.addEventListener("cancel", onCancel);
    node?.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      node?.removeEventListener("cancel", onCancel);
      node?.removeEventListener("click", onClick);
      if (node?.open) node.close();
      const returnTarget = returnFocusRef?.current;
      requestAnimationFrame(() => {
        if (returnTarget?.isConnected) returnTarget.focus();
      });
    };
  }, []);
  return (
    <dialog
      ref={surface}
      className={className}
      aria-label={label}
      tabIndex={-1}
    >
      {children}
    </dialog>
  );
}
function Edit({ els, close, commit, returnFocusRef, projectName, versionTitle, isLibraryVersion }) {
  const api = useRef();
  const [dirty, setDirty] = state(false);
  const signature = (elements) => JSON.stringify(elements.map(({ id, type, x, y, width, height, angle, points, text, strokeColor, backgroundColor, fillStyle, strokeWidth, roughness, opacity, roundness, startBinding, endBinding, boundElements, fontSize, fontFamily, textAlign, verticalAlign, lineHeight }) => ({ id, type, x, y, width, height, angle, points, text, strokeColor, backgroundColor, fillStyle, strokeWidth, roughness, opacity, roundness, startBinding, endBinding, boundElements, fontSize, fontFamily, textAlign, verticalAlign, lineHeight })));
  const initialSignature = useRef(signature(els));
  const requestClose = () => {
    if (dirty && !window.confirm("Discard unsaved canvas changes?")) return;
    close();
  };
  return (
    <FocusSurface className="edit" label="Excalidraw iteration editor" close={requestClose} returnFocusRef={returnFocusRef}>
      <div className="between">
        <b>{projectName} · {versionTitle}{isLibraryVersion ? " · Library version" : " · Working version"}</b>
        <div>
          <button data-dialog-initial-focus onClick={requestClose}>Cancel</button>{" "}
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
            Save {versionTitle}
          </button>
        </div>
      </div>
      <Excalidraw
        excalidrawAPI={(a) => (api.current = a)}
        onChange={(elements) => {
          setDirty(signature(elements) !== initialSignature.current);
        }}
        initialData={{ ...scene(els), scrollToContent: true }}
      />
    </FocusSurface>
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
  const initialRoute = useRef(readStudioRoute()).current;
  const catalogViews = useRef({
    home: { query: "", category: "All", scrollY: 0 },
    library: { query: "", category: "All", scrollY: 0 },
  });
  const headingRef = useRef(null);
  const routeData = useRef({ all: [], runs: [] });
  const routeSequence = useRef(0);
  const [item, set] = state(defaults),
    [versions, V] = state(() => build(defaults)),
    [sel, S] = state(2),
    [stage, T] = state(3),
    [modal, setModal] = state(""),
    [query, Q] = state(initialRoute.query),
    [zoom, Z] = state(1),
    [page, P] = state(initialRoute.page),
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
  const [category, filter] = state(initialRoute.category);
  const [cloudEnabled, setCloudEnabled] = state(hosted);
  const [saveState, setSaveState] = state("idle");
  const [saveAttempt, retrySave] = state(0);
  const [dirtyVersion, setDirtyVersion] = state(0);
  const [workspaceTab, setWorkspaceTab] = state("versions");
  const [pan, setPan] = state({ x: 0, y: 0 });
  const panStart = useRef(null);
  const saveSequence = useRef(0);
  const saveQueue = useRef(Promise.resolve());
  const latestRevision = useRef(new Map());
  const activeProjectId = useRef(item.id);
  const operationRef = useRef(null);
  const cancelOperation = () => {
    const operation = operationRef.current;
    if (!operation) return;
    operationRef.current = null;
    operation.controller.abort();
    busySet("");
  };
  useEffect(() => {
    if (hosted) return;
    let live = true;
    fetch("/api/config", { headers: apiHeaders() })
      .then((response) => (response.ok ? response.json() : null))
      .then((config) => {
        if (live && config?.provider === "Workers AI") setCloudEnabled(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const backupPicker = useRef(null);
  const inspirationPicker = useRef(null);
  const modalReturn = useRef(null);
  const M = (next) => {
    if (next && !modal) modalReturn.current = document.activeElement;
    setModal(next);
  };
  useEffect(() => {
    let live = true;
    const openRoute = async (route, routeState = history.state) => {
      const sequence = ++routeSequence.current;
      cancelOperation();
      if (catalogViews.current[route.page]) {
        catalogViews.current[route.page] = {
          query: route.query,
          category: route.category,
          scrollY: routeState?.scrollY || 0,
        };
      }
      P(route.page);
      Q(route.query);
      filter(route.category);
      if (!route.projectId) {
        if (live) restoreRouteScroll(routeState);
        return;
      }
      const current = routeData.current;
      const match = [...current.all, ...library].find((entry) =>
        entry.id === route.projectId || entry.projectId === route.projectId,
      );
      const run = current.runs.find((entry) => entry.id === route.projectId || entry.projectId === route.projectId);
      if (match) open(match, 3, { route: false });
      else if (run) openRun(run, 3, { route: false });
      else {
        try {
          const remote = await cloud("/" + encodeURIComponent(route.projectId));
          if (!live || sequence !== routeSequence.current) return;
          const loaded = typeof remote === "string" ? JSON.parse(remote) : remote;
          const project = loaded.project || loaded;
          open({
            ...project,
            id: project.id || route.projectId,
            projectId: project.projectId || route.projectId,
            cloudId: route.projectId,
          }, 3, { route: false });
        } catch {
          if (!live || sequence !== routeSequence.current) return;
          P(route.page === "studio" ? "home" : route.page);
          Q(route.query);
          filter(route.category);
          restoreRouteScroll(routeState);
          toast("That saved project could not be opened.");
        }
      }
    };
    openRoute(initialRoute);
    const onPopState = (event) => openRoute(readStudioRoute(), event.state);
    window.addEventListener("popstate", onPopState);
    return () => {
      live = false;
      window.removeEventListener("popstate", onPopState);
    };
  }, []);
  useEffect(() => {
    if (page !== "studio") return;
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      headingRef.current?.focus({ preventScroll: true });
    });
  }, [page, item.id]);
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
      chosen: item.approved ? item.chosen : chosen,
      selected: sel,
      layout,
      projectId: item.projectId || item.id,
    };
  }
  useEffect(() => {
    if (!custom(item.id) || !versions.length || !dirtyVersion) return;
    const sequence = ++saveSequence.current;
    const targetId = item.cloudId || item.id;
    const current = {
      ...snapshot(),
      ...(item.cloudId ? { id: targetId, projectId: targetId } : {}),
      updated: Date.now(),
      revision: crypto.randomUUID(),
    };
    setSaveState("saving");
    // Keep each edit in order so a slow earlier request cannot replace a newer one.
    const save = async () => {
      try {
        const list = await updateList(libraryKey, (entries) =>
          mergeEntry(entries, current, latestRevision.current.get(current.id)),
        );
        L(list);
        latestRevision.current.set(current.id, current.revision);
      } catch {
        if (sequence === saveSequence.current) setSaveState("error");
        return;
      }
      if (cloudEnabled) {
        try {
          await cloud("/" + targetId, backup(current, runs), "PUT");
        } catch {
          if (sequence === saveSequence.current) setSaveState("cloud-error");
          return;
        }
      }
      if (sequence === saveSequence.current) setSaveState("saved");
    };
    saveQueue.current = saveQueue.current.then(save, save);
  }, [dirtyVersion, saveAttempt, cloudEnabled]);
  async function logRun(sketches, values) {
    const id = "local-" + crypto.randomUUID();
    const projectId = custom(item.id) ? item.id : "local-" + crypto.randomUUID();
    if (projectId !== item.id)
      set({ ...item, id: projectId, projectId });
    const timeline = appendVersions(versions, sel, sketches, layout, id);
    const entry = {
      ...snapshot(),
      ...values,
      projectId,
      versions: timeline.slice(versions.length),
      chosen: 0,
      id,
      approved: false,
      created: Date.now(),
      start: versions.length,
    };
    delete entry.attachments;
    delete entry.revision;
    const record = { ...entry, prior: versions };
    V(timeline);
    select(versions.length);
    change(values, projectId);
    M("");
    T(3);
    setWorkspaceTab("versions");
    try {
      saveRuns(await updateList(runsKey, (current) => [record, ...current]));
    } catch {
      saveRuns((current) => [record, ...current]);
      toast("Run available until reload. Export to keep it.");
    }
  }
  function openRun(run, step = 3, options = {}) {
    const { prior = [], ...entry } = run;
    const existing = mine.find((project) => project.id === run.projectId);
    if (existing) {
      open(existing, step, options);
      return;
    }
    // Historical runs are snapshots. Save an independent copy when the project already exists.
    if (mine.some((p) => nameKey(p.name) === nameKey(run.name))) {
      let n = 1;
      do {
        entry.name = run.name + " (run " + n++ + ")";
      } while (mine.some((p) => nameKey(p.name) === nameKey(entry.name)));
      entry.id = "local-" + crypto.randomUUID();
      entry.projectId = entry.id;
    }
    open(
      {
        ...entry,
        chosen: prior.length + entry.chosen,
        versions: [...prior, ...entry.versions],
      },
      step,
      options,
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
      updated: Date.now(),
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
  function openCloudProject(value, cloudId) {
    try {
      const data = readBackup(
        typeof value === "string" ? value : JSON.stringify(value),
      );
      open({ ...data.project, cloudId }, 3);
      M("");
    } catch {
      alert("Unable to open this cloud project. No local project was changed.");
    }
  }
  async function attachImages(files) {
    const selected = Array.from(files);
    const projectId = item.id;
    const current = item.attachments || [];
    if (selected.some((file) => !["image/png", "image/jpeg", "image/webp"].includes(file.type))) {
      alert("Choose PNG, JPEG, or WebP inspiration images.");
      return;
    }
    if (current.length + selected.length > 3) {
      alert("A project can keep up to 3 inspiration images.");
      return;
    }
    if (selected.some((file) => file.size > 350000)) {
      alert("Each inspiration image must be 350 KB or smaller.");
      return;
    }
    try {
      const encoded = await Promise.all(
        selected.map((file) => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        })),
      );
      if (activeProjectId.current !== projectId) return;
      const attachments = [...current, ...encoded];
      U(attachments);
      change({ attachments, measurements: [] });
    } catch {
      alert("Could not read the selected inspiration image.");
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
    return (
      <FocusSurface className="edit comparison-surface" label={`Compare versions for ${item.name}`} close={() => M("")} returnFocusRef={modalReturn}>
        <VersionComparison
          name={item.name}
          versions={versions}
          chosen={sel}
          approvedIndex={item.approved ? item.chosen : null}
          emphasizeSize={modal === "review"}
          onApprove={approveVersion}
          onClose={() => M("")}
          onExport={() => saveFile("comparison.excalidraw", serializeAsJSON(elements, {}, {}, "local"))}
        />
      </FocusSurface>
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
    approvedIcons = all.filter((i) => i.approved),
    v = versions[sel],
    els = v.els;
  routeData.current = { all, runs };
  const toast = (t) => {
    N(t);
    setTimeout(() => N(""), 3000);
  };
  function markDirty() {
    setSaveState("saving");
    setDirtyVersion((value) => value + 1);
  }
  function ensureDraft() {
    if (custom(item.id)) return item.id;
    const id = "local-" + crypto.randomUUID();
    // Keep the library version pointer while the user explores a private copy.
    set({ ...item, id, projectId: id });
    activeProjectId.current = id;
    writeStudioRoute({ page: "studio", projectId: id }, { replace: true });
    return id;
  }
  function select(i, shouldSave = true) {
    S(i);
    if (versions[i]?.layout != null) F(versions[i].layout);
    Z(1);
    setPan({ x: 0, y: 0 });
    if (shouldSave && custom(item.id)) markDirty();
  }
  function showWorkspaceTab(tab) {
    if (tab === "brief" && stage > 2) T(0);
    setWorkspaceTab(tab);
  }
  function open(opened, step = 3, options = {}) {
    if (options.route !== false && catalogViews.current[page]) {
      catalogViews.current[page].scrollY = window.scrollY;
    }
    cancelOperation();
    fail("");
    searchTerm("");
    activeProjectId.current = opened.id;
    if (opened.revision) latestRevision.current.set(opened.id, opened.revision);
    set(opened);
    const nextVersions = opened.versions || build(opened);
    const libraryIndex = opened.approved ? (opened.chosen ?? 2) : -1;
    V(nextVersions.map((version, i) => ({
      ...version,
      status: version.status || (i === libraryIndex ? "approved" : "draft"),
    })));
    select(opened.selected ?? opened.chosen ?? 2, false);
    F(opened.layout ?? form(opened.role, opened.name));
    T(step);
    setWorkspaceTab(options.tab || "versions");
    P("studio");
    M("");
    Q("");
    R("");
    U(opened.attachments || []);
    if (
      options.autosave ||
      (opened.id?.startsWith("local-") && !opened.cloudId && !mine.some((entry) => entry.id === opened.id))
    )
      markDirty();
    if (options.route !== false) {
      writeStudioRoute({
        page: "studio",
        projectId: opened.cloudId || opened.id || opened.projectId,
      });
    }
  }
  function navigate(nextPage) {
    if (page === nextPage) return;
    if (nextPage !== "studio") cancelOperation();
    if (catalogViews.current[page]) catalogViews.current[page].scrollY = window.scrollY;
    const view = catalogViews.current[nextPage];
    P(nextPage);
    Q(view?.query || "");
    filter(view?.category || "All");
    writeStudioRoute({
      page: nextPage,
      query: view?.query,
      category: view?.category,
      projectId: nextPage === "studio" ? (item.cloudId || item.id || item.projectId) : "",
    }, { scrollY: view?.scrollY });
    if (view) restoreRouteScroll(view);
  }
  function updateCatalogRoute(nextQuery = query, nextCategory = category) {
    const scrollY = window.scrollY;
    if (catalogViews.current[page]) {
      catalogViews.current[page] = { query: nextQuery, category: nextCategory, scrollY };
    }
    writeStudioRoute({ page, query: nextQuery, category: nextCategory }, { replace: true, scrollY });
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
        cloudId: item.cloudId,
        origin: item.origin,
        attachments: item.attachments || [],
        approved: item.approved,
        chosen: item.approved ? item.chosen : sel,
        selected: sel,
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
    if (modal !== "brief") draft.chosen = draft.versions.length - 1;
    open(draft, 1, { autosave: true, tab: "brief" });
  }
  function change(values, projectId) {
    cancelOperation();
    const id = projectId || (custom(item.id) ? item.id : "local-" + crypto.randomUUID());
    if (id !== item.id) {
      activeProjectId.current = id;
      writeStudioRoute({ page: "studio", projectId: id }, { replace: true });
    }
    set({
      ...item,
      id,
      projectId: projectId || (custom(item.id) ? item.projectId || id : id),
      ...values,
    });
    markDirty();
  }
  function chooseLayout(value) {
    cancelOperation();
    ensureDraft();
    F(value);
    markDirty();
  }
  async function persist(approved, updated = versions, approvalIndex = sel, approvalNote) {
    cancelOperation();
    const savingId = item.id;
    await saveQueue.current;
    if (activeProjectId.current !== savingId) return;
    if (approved && updated[approvalIndex]?.status === "rejected") {
      alert("Reopen the rejected version before approval.");
      return false;
    }
    const reviewed = approved
      ? decision(updated, approvalIndex, "approved", approvalNote ?? updated[approvalIndex]?.note ?? "")
      : updated;

    const previous = custom(item.id)
      ? item
      : mine.find((i) => i.id === item.id) || (item.approved ? item : null);
    const previousLibrary = previous?.approved ? (previous.chosen ?? 2) : -1;
    const finalIndex = approved
      ? approvalIndex
      : previousLibrary >= 0 && reviewed[previousLibrary] && reviewed[previousLibrary].status !== "rejected"
        ? previousLibrary
        : -1;
    const id = custom(item.id) ? item.id : "local-" + crypto.randomUUID();
    const entry = {
      ...snapshot(),
      id,
      projectId: id,
      updated: Date.now(),
      approved: finalIndex >= 0,
      versions: reviewed,
      chosen: finalIndex >= 0 ? finalIndex : sel,
      selected: sel,
      layout,
      revision: crypto.randomUUID(),
    };
    try {
      const list = await updateList(libraryKey, (current) =>
        mergeEntry(current, entry, latestRevision.current.get(savingId)),
      );
      L(list);
      latestRevision.current.set(id, entry.revision);
      if (activeProjectId.current === savingId) {
        if (id !== savingId) {
          activeProjectId.current = id;
          writeStudioRoute({ page: "studio", projectId: id }, { replace: true });
        }
        set(entry);
        V(reviewed);
      }
      if (cloudEnabled) {
        try {
          const targetId = item.cloudId || entry.id;
          const remote = item.cloudId
            ? { ...entry, id: targetId, projectId: targetId }
            : entry;
          await cloud("/" + targetId, backup(remote, runs), "PUT");
          setSaveState("saved");
        } catch {
          setSaveState("cloud-error");
        }
      }
      if (activeProjectId.current === id) M("");
      toast(
        approved
          ? "Added to library and design history"
          : "Draft saved on this browser",
      );
      return true;
    } catch (error) {
      alert(
        error.name === "QuotaExceededError"
          ? "Browser storage is full. Export your design to keep it."
          : error.message,
      );
      return false;
    }
  }
  function approveVersion(index, note = versions[index]?.note || "") {
    if (!Number.isInteger(index) || !versions[index]) return;
    if (versions[index].status === "rejected") {
      alert("Reopen the rejected version before approval.");
      return false;
    }
    return persist(true, versions, index, note);
  }
  function add(els, title, why) {
    cancelOperation();
    logRun([{ els: structuredClone(els), title, why }], {});
  }
  function download(type) {
    const file = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-v" + (sel + 1);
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
    <div className="export-options">
      {[
        ["excalidraw", "Excalidraw scene", "Editable drawing with the selected version’s elements."],
        ["excalidrawlib", "Excalidraw library item", "Add this reusable component to an Excalidraw library."],
        ["svg", "SVG vector", "Scalable image for documents and web pages."],
        ["png", "PNG image", "Raster preview rendered at 3× resolution."],
      ].map(([k, t, description]) => (
        <button key={k} onClick={() => download(k)}>
          <span><b>{t}</b><small>{description}</small></span>
          <small>.{k}</small>
        </button>
      ))}
    </div>
  );
  const [busy, busySet] = state(""),
    [issue, fail] = state(""),
    [term, searchTerm] = state(""),
    [failedKind, setFailedKind] = state("");
  const selectedSources = item.web?.filter((s) => !s.excluded) || [];
  async function run(kind) {
    cancelOperation();
    if (modal === "generate") M("");
    const lookup = kind === "research";
    const operation = { controller: new AbortController(), projectId: item.id };
    operationRef.current = operation;
    fail("");
    setFailedKind("");
    busySet(
      lookup
        ? "Checking documentation and Wikipedia…"
        : "Drawing three variations…",
    );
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
        signal: operation.controller.signal,
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Pipeline unavailable");
      if (operationRef.current !== operation || activeProjectId.current !== operation.projectId) return;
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
      if (e.name !== "AbortError" && operationRef.current === operation && activeProjectId.current === operation.projectId) {
        fail(e.message || "The request could not finish.");
        setFailedKind(kind);
      }
    } finally {
      if (operationRef.current === operation) {
        operationRef.current = null;
        busySet("");
      }
    }
  }
  const aiButton = (
    <button className="primary wide" disabled={!!busy} onClick={() => run("design")}>
      <Layers />
      Generate 3 AI sketches
    </button>
  );
  const operationNotice = busy ? (
    <div className="operation-notice" role="status" aria-live="polite">
      <span>{busy}</span>
      <button className="text" onClick={cancelOperation}>Cancel</button>
    </div>
  ) : issue && failedKind ? (
    <div className="operation-notice operation-error" role="alert">
      <span>{issue}</span>
      <button className="text" onClick={() => run(failedKind)}>Try again</button>
    </div>
  ) : null;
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
              aria-pressed={!s.excluded}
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
              {s.excluded ? "Include in AI brief" : "Included in AI brief · Exclude"}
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
  // The Projects home represents saved work. Keep the bundled sample and
  // pipeline history as explicit tools so they cannot masquerade as projects.
  const projects = [...mine].sort(
    (a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0),
  );
  const resumeProject = projects[0];
  const projectPreview = (project) =>
    project.versions?.[project.chosen ?? 0]?.els ||
    project.versions?.[0]?.els ||
    catalog[project.id] ||
    [];
  const matchingProjects = projects.filter((project) =>
    normalize(project.name + " " + project.role + " " + project.purpose).includes(
      normalize(query),
    ) && (query || !resumeProject || project.id !== resumeProject.id),
  );
  const matchingRuns = runs.filter((run) =>
    normalize(run.name + " " + run.role + " " + run.purpose).includes(
      normalize(query),
    ),
  );
  const matchingIcons = approvedIcons.filter((icon) =>
    (category === "All" || icon.role === category) &&
    normalize(icon.name + " " + icon.purpose + " " + icon.role).includes(normalize(query)),
  );
  const showEdit = () => M("editor");
  return (
    <>
      <a className="skip-link" href="#studio-main">Skip to main content</a>
      <header>
        <div className="bar">
          <button
            className="brand"
            onClick={() => navigate("home")}
          >
            <span>
              <Layers size={23} strokeWidth={2.4} />
            </span>
            Icon Foundry
          </button>
          <nav>
            <button
              className={page === "home" ? "active" : ""}
              onClick={() => navigate("home")}
            >
              <Home />
              Projects
            </button>
            <button
              className={page === "studio" ? "active" : ""}
              onClick={() => navigate("studio")}
            >
              <PencilRuler />
              Studio
            </button>
            <button
              className={page === "library" ? "active" : ""}
              onClick={() => navigate("library")}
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
      <main id="studio-main" tabIndex={-1}>
        {page === "home" ? (
          <div className="home projects-home">
            <div className="projects-heading">
              <div>
                <div className="eyebrow">ICON FOUNDRY</div>
                <h1>Projects</h1>
                <p>Pick up a saved design or start a new component.</p>
              </div>
            </div>
            <div className="projects-toolbar">
              <div className="lookup">
                <Search />
                <input
                  type="search"
                  aria-label="Search projects"
                  placeholder="Search your projects"
                  value={query}
                  onChange={(e) => {
                    Q(e.target.value);
                    updateCatalogRoute(e.target.value, "All");
                  }}
                />
              </div>
              <button className="text" onClick={() => navigate("library")}>
                Browse icon library <ArrowRight />
              </button>
            </div>
            {resumeProject && !query && (
              <section className="resume-project" aria-label="Resume project">
                <div className="resume-project-copy">
                  <div className="eyebrow">RECENTLY UPDATED</div>
                  <h2>{resumeProject.name}</h2>
                  <p>{resumeProject.purpose || "Continue refining this component design."}</p>
                  <small>Updated {new Date(resumeProject.updated || resumeProject.created || Date.now()).toLocaleString()}</small>
                  <button className="primary resume-action" aria-label={`Resume project: ${resumeProject.name}`} onClick={() => open(resumeProject)}>
                    Resume <ArrowRight />
                  </button>
                </div>
                <div className="resume-project-preview">
                  <Preview els={projectPreview(resumeProject)} />
                </div>
              </section>
            )}
            {(query || matchingProjects.length > 0) && (
              <div className="projects-section-heading">
                <h2>{query ? "Matching projects" : "More projects"}</h2>
                <small>{matchingProjects.length}</small>
              </div>
            )}
            {matchingProjects.length ? (
              <div className="project-list">
                {matchingProjects.map((project) => (
                  <article className="project-row" key={project.id}>
                    <div className="project-thumb">
                      <Preview els={projectPreview(project)} />
                    </div>
                    <div className="project-row-info">
                      <h3>{project.name}</h3>
                      <p>{project.purpose || project.role || "Component design"}</p>
                      <small>{project.approved ? "Approved design" : "Private draft"} · Updated {new Date(project.updated || project.created || 0).toLocaleDateString()}</small>
                    </div>
                    <button className="outline project-open" aria-label={`Open ${project.name}`} onClick={() => open(project)}>
                      Open <ArrowRight />
                    </button>
                  </article>
                ))}
              </div>
            ) : query ? (
              <section className="projects-empty">
                <FolderPlus />
                <h3>No matching projects</h3>
                <p>Try another search, or start a new project with the New icon button above.</p>
              </section>
            ) : !projects.length ? (
              <section className="projects-empty">
                <FolderPlus />
                <h3>Your saved designs will appear here</h3>
                <p>Choose New icon above to begin a project.</p>
              </section>
            ) : null}
            <details className="project-tools">
              <summary>Project tools</summary>
              <div className="project-tool-actions">
                <button className="outline" type="button" onClick={() => backupPicker.current?.click()}><Upload /> Import project backup</button>
                {cloudEnabled && <button className="outline" onClick={() => M("cloud")}><Database /> Cloud workspace</button>}
                <input ref={backupPicker} className="visually-hidden" type="file" accept=".json,application/json" aria-label="Choose a studio backup JSON file to import" onChange={(e) => { importProject(e.target.files[0]); e.target.value = ""; }} />
              </div>
              <details className="runs" open={!!query}>
                <summary>Pipeline run history ({matchingRuns.length})</summary>
                {matchingRuns.length ? matchingRuns.map((run) => (
                  <button className="option" key={run.id} onClick={() => openRun(run)}>
                    {run.name}
                    <small>{run.versions.length} versions · {new Date(run.created).toLocaleString()}</small>
                    <ArrowRight />
                  </button>
                )) : <p>No pipeline runs match this search.</p>}
              </details>
            </details>
            {example && (
              <section className="sample-project">
                <div>
                  <div className="eyebrow">OPTIONAL SAMPLE</div>
                  <h3>Explore the Rate Limiter example</h3>
                  <p>See a complete pipeline run and its design iterations.</p>
                </div>
                <button className="outline" aria-label="Try sample project: Rate Limiter" onClick={() => openRun(example)}>Try sample <ArrowRight /></button>
              </section>
            )}
          </div>
        ) : page === "library" ? (
          <>
            <div className="title">
              <h1>Icon library</h1>
              <div className="row library-actions">
                <a
                  className="outline"
                  href="https://forkbearer-icon-library.samareddyofficial.workers.dev/"
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink />
                  Public library
                </a>
                <button
                  className="outline"
                  onClick={() => {
                    const bundle = libraryItem("", []);
                    bundle.libraryItems = approvedIcons.map((i) =>
                      libraryItem(
                        i.name,
                        i.versions ? i.versions[i.chosen].els : catalog[i.id],
                      ).libraryItems[0],
                    );
                    saveFile("foundry-approved-icons.excalidrawlib", JSON.stringify(bundle));
                  }}
                  disabled={!approvedIcons.length}
                >
                  <Download />
                  Export approved icons
                </button>
                <span className="library-count" role="status">
                  {approvedIcons.length} approved
                </span>
              </div>
            </div>
            <div className="lookup">
              <Search aria-hidden="true" />
              <input
                type="search"
                aria-label="Find icons"
                placeholder="Search by name, purpose or category"
                value={query}
                onChange={(e) => {
                  Q(e.target.value);
                  updateCatalogRoute(e.target.value, category);
                }}
              />
            </div>
            <div className="chips" aria-label="Filter approved icons by category">
              {["All", ...Object.keys(palettes)].map((c) => (
                <button
                  key={c}
                  className={category === c ? "selected" : ""}
                  aria-pressed={category === c}
                  onClick={() => {
                    filter(c);
                    updateCatalogRoute(query, c);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid">
              {matchingIcons.map((i) => (
                  <button key={i.id} onClick={() => open(i)}>
                    <Preview
                      els={
                        i.versions ? i.versions[i.chosen].els : catalog[i.id]
                      }
                    />
                    <b>{i.name}</b>
                    <small>{i.role} · Approved</small>
                    {i.purpose && <span className="library-purpose">{i.purpose}</span>}
                  </button>
                ))}
            </div>
            {!approvedIcons.length ? (
              <section className="library-empty">
                <h2>No approved icons yet</h2>
                <p>Approve a design in the Studio and it will appear in this collection.</p>
                <button className="text" onClick={() => navigate("studio")}>Open Studio <ArrowRight /></button>
              </section>
            ) : !matchingIcons.length && (
              <section className="library-empty">
                <h2>No icons match those filters</h2>
                <p>Try another search or clear the category filter.</p>
                <button className="text" onClick={() => {
                  Q("");
                  filter("All");
                  updateCatalogRoute("", "All");
                }}>Clear search and category</button>
              </section>
            )}
          </>
        ) : (
          <>
            <div className="title">
              <div className="row">
                <button className="chooser" onClick={() => M("choose")}>
                  <h1 ref={headingRef} tabIndex={-1}>{item.name}</h1>
                  <ChevronDown />
                </button>
                <span className={"badge " + (active ? "green" : "")}>
                  <i />
                  {active
                    ? "Library version"
                    : v.status === "rejected"
                      ? item.approved
                        ? `Rejected · Library V${(item.chosen ?? 2) + 1}`
                        : "Rejected"
                      : item.approved
                        ? `Selected · Library V${(item.chosen ?? 2) + 1}`
                        : "Draft"}
                </span>
              </div>
              <div className="row actions">
                {custom(item.id) && (
                  <span
                    className={"autosave " + saveState}
                    role="status"
                    aria-live="polite"
                    data-testid="autosave-status"
                  >
                    {saveState === "saving"
                      ? "Saving…"
                      : saveState === "saved"
                        ? cloudEnabled
                          ? "Saved to this browser and cloud"
                          : "Saved to this browser"
                        : saveState === "cloud-error"
                          ? "Saved locally · cloud sync failed"
                          : saveState === "error"
                            ? "Save failed"
                            : ""}
                    {["error", "cloud-error"].includes(saveState) && (
                      <button
                        className="text"
                        data-testid="autosave-retry"
                        onClick={() => retrySave((attempt) => attempt + 1)}
                      >
                        Retry
                      </button>
                    )}
                  </span>
                )}
                <button className="outline" onClick={() => persist(false)}>
                  Save draft
                </button>
              </div>
            </div>
            <nav className="workbench-tabs" role="tablist" aria-label="Studio inspector">
              {[
                ["brief", "Brief & references"],
                ["versions", "Versions"],
                ["export", "Export"],
              ].map(([tab, label]) => (
                <button
                  key={tab}
                  id={`inspector-tab-${tab}`}
                  role="tab"
                  aria-selected={workspaceTab === tab}
                  tabIndex={workspaceTab === tab ? 0 : -1}
                  aria-controls="studio-inspector"
                  className={workspaceTab === tab ? "active" : ""}
                  onKeyDown={(event) => {
                    const tabs = ["brief", "versions", "export"];
                    const current = tabs.indexOf(tab);
                    const next = event.key === "ArrowRight" ? (current + 1) % tabs.length
                      : event.key === "ArrowLeft" ? (current + tabs.length - 1) % tabs.length
                        : event.key === "Home" ? 0
                          : event.key === "End" ? tabs.length - 1 : -1;
                    if (next >= 0) {
                      event.preventDefault();
                      showWorkspaceTab(tabs[next]);
                      document.getElementById(`inspector-tab-${tabs[next]}`)?.focus();
                    }
                  }}
                  onClick={() => showWorkspaceTab(tab)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="work workbench">
              <div className="left">
                <section className={"canvas " + (zoom > 1 ? "magnified" : "")}>
                  <div className="float top">
                    <span className="canvaslabel">
                      <i />
                      Preview
                    </span>
                    <button className="outline editBtn" onClick={showEdit}>
                      <PenLine />
                      Edit in Excalidraw
                    </button>
                  </div>
                  <div
                    className="art"
                    onDoubleClick={showEdit}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      panStart.current = { x: event.clientX, y: event.clientY, pan };
                      event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                      if (!panStart.current) return;
                      setPan({
                        x: panStart.current.pan.x + event.clientX - panStart.current.x,
                        y: panStart.current.pan.y + event.clientY - panStart.current.y,
                      });
                    }}
                    onPointerUp={(event) => {
                      panStart.current = null;
                      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                    }}
                    onPointerCancel={() => { panStart.current = null; }}
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
                  >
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
                      <button aria-label="Fit preview" title="Fit preview" onClick={() => { Z(1); setPan({ x: 0, y: 0 }); }}>
                        Fit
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
                    Versions <small>{versions.length}</small>
                  </h3>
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
                      aria-pressed={i === sel}
                      onClick={() => {
                        select(i);
                        T(3);
                        setWorkspaceTab("versions");
                      }}
                    >
                      <Preview els={x.els} />
                      <span>
                        V{i + 1} <em>{x.title}</em>
                        {i === (item.approved ? item.chosen : -1) && <small>Library version</small>}
                        {i === sel && <small>Selected</small>}
                        {x.status === "approved" && i !== (item.approved ? item.chosen : -1) && <small>Previously approved</small>}
                        {x.status === "rejected" && <small>Rejected</small>}
                      </span>
                      {i === sel && <Check className="tick" />}
                    </button>
                  ))}
                </div>
              </div>
              <section className="panel workbench-inspector" id="studio-inspector" role="tabpanel" tabIndex={0} aria-labelledby={`inspector-tab-${workspaceTab}`}>
                <div className="inside">
                  {workspaceTab === "brief" && (
                    <>
                      <div className="eyebrow">COMPONENT SETUP</div>
                      <h2>Brief & references</h2>
                      <div className="workbench-subtabs" role="group" aria-label="Brief sections">
                        {[[0, "Brief"], [1, "References"], [2, "Design choices"]].map(([index, label]) => (
                          <button key={index} className={stage === index ? "active" : ""} aria-pressed={stage === index} onClick={() => T(index)}>{label}</button>
                        ))}
                      </div>
                    </>
                  )}
                  {workspaceTab === "versions" && <><div className="eyebrow">VERSION REVIEW</div><h2>Version {sel + 1} · {v.title}</h2></>}
                  {workspaceTab === "export" && <><div className="eyebrow">TAKE IT WITH YOU</div><h2>Export</h2></>}
                  {issue && !failedKind && <p role="alert">{issue}</p>}
                  {operationNotice}
                  {cloudEnabled && workspaceTab === "export" && (
                    <button className="text" onClick={() => M("cloud")}>
                      Cloud workspace
                    </button>
                  )}
                  {workspaceTab === "brief" && stage === 0 && (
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
                  {workspaceTab === "brief" && stage === 1 && (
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
                        disabled={!!busy}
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
                            <img src={refs[key]} alt="" />
                            <small>{vendor[key]}</small>
                          </a>
                        ))}
                        {uploaded.map((url, index) => (
                          <div className="attachment-card" key={index}>
                            <img src={url} alt={`Inspiration image ${index + 1}`} />
                            <small>Saved upload {index + 1}</small>
                            <button className="text" type="button" aria-label={`Remove inspiration image ${index + 1}`} onClick={() => {
                              const attachments = uploaded.filter((_, i) => i !== index);
                              U(attachments);
                              change({ attachments, measurements: [] });
                            }}>Remove</button>
                          </div>
                        ))}
                      </div>
                      <button className="outline upload" type="button" onClick={() => inspirationPicker.current?.click()}>
                        <Upload />
                        Attach inspiration ({uploaded.length}/3)
                      </button>
                      <p className="reference-privacy">The AI brief uses {selectedSources.length} included web sources. This project also has {item.refs.length} visual references and {uploaded.length} private uploads.</p>
                      <input ref={inspirationPicker} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" multiple aria-label="Choose inspiration images (PNG, JPEG, or WebP)" onChange={(e) => {
                        attachImages(e.target.files);
                        e.target.value = "";
                      }} />
                      <small>
                        Analysis runs in your browser. Attached images are saved
                        with this project (up to 3 images, 350 KB each). Only
                        measurements enter the AI brief.
                      </small>
                    </>
                  )}
                  {workspaceTab === "brief" && stage === 2 && (
                    <>
                      <p>
                        Translate the component’s job into a recognizable shape.
                      </p>
                      {observations(item.measurements)}
                      {aiButton}
                      <p>
                        Uses the brief, selected form and{" "}
                        {selectedSources.length} web sources with{" "}
                        {cloudEnabled ? "Cloudflare Workers AI" : "local Ollama"}.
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
                          onClick={() => chooseLayout(i)}
                        >
                          {f}
                          {i === form(item.role, item.name) && (
                            <small>Suggested for {item.role}</small>
                          )}
                        </button>
                      ))}
                    </>
                  )}
                  {workspaceTab === "versions" && (
                    <>
                      <div className="between">
                        {Number.isInteger(v.parent) && <b>Branched from V{v.parent + 1}</b>}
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
                      <div className="workbench-version-actions">
                        <button className="primary" onClick={() => M("generate")}><Plus /> New iteration</button>
                        <button className="outline" onClick={() => M("compare")}>Compare versions</button>
                      </div>
                      {item.approved && (
                        <p className="library-pointer" role="status">
                          Library currently uses V{(item.chosen ?? 2) + 1}: {versions[item.chosen ?? 2]?.title}
                        </p>
                      )}
                      {!active && v.status !== "rejected" && (
                        <button className="primary wide" onClick={() => approveVersion(sel)}>
                          <Check /> Approve V{sel + 1} for library
                        </button>
                      )}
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
                      <div className="workbench-review-actions">
                        <button className="outline wide" onClick={() => M("review")}>
                          Check sizes
                        </button>
                      </div>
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
                              <button onClick={() => { T(1); setWorkspaceTab("brief"); }}>
                                <Mark name={v.mark} />
                                Lucide · {v.mark}
                              </button>
                            ) : item.refs.length ? (
                              item.refs.map((k) => (
                                <button key={k} onClick={() => { T(1); setWorkspaceTab("brief"); }}>
                                  <img src={refs[k]} />
                                  {vendor[k]}
                                </button>
                              ))
                            ) : (
                              <button onClick={() => { T(1); setWorkspaceTab("brief"); }}>
                                <Mark name={item.mark} />
                                Lucide · {item.mark}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {workspaceTab === "export" && (
                    <>
                      <p className="export-target" role="status">
                        Component export · V{sel + 1} · {v.title} · {active ? "Approved library version" : "Working version"}
                      </p>
                      {item.approved && (item.chosen ?? 2) !== sel && (
                        <button className="outline wide" onClick={() => select(item.chosen ?? 2, false)}>
                          Select library version (V{(item.chosen ?? 2) + 1})
                        </button>
                      )}
                      <p>{currentWhy}</p>
                      {Exports}
                      <div className="export-project-tools">
                        <h3>Project tools</h3>
                        <p>Keep a private backup of this project, including its versions, references, and run history.</p>
                        <button className="outline wide" onClick={exportProject}>
                          <FileDown /> Export project backup
                        </button>
                        {cloudEnabled && (
                          <>
                            <button
                              className="outline wide"
                              onClick={uploadSnapshot}
                            >
                              Save cloud snapshot
                            </button>
                            <p>
                              Saves the project’s versions and related runs to
                              your private cloud workspace.
                            </p>
                          </>
                        )}
                      </div>
                      <p>
                        Component files above contain only the selected version.
                        Project backups contain the complete private working history.
                      </p>
                    </>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>
      {["compare", "review"].includes(modal) && compare()}
      {modal === "editor" && (
        <Edit
          els={els}
          projectName={item.name}
          versionTitle={`V${sel + 1}: ${v.title}`}
          isLibraryVersion={active}
          close={() => M("")}
          returnFocusRef={modalReturn}
          commit={(es) =>
            add(
              es,
              `Edit of V${sel + 1}`,
              `Manual changes to ${item.name} V${sel + 1} saved from Excalidraw. ` + (item.detail || ""),
            )
          }
        />
      )}
      {modal && !["editor", "compare", "review"].includes(modal) && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <FocusSurface
            className={"dialog " + modal}
            label={{ review: "Review icon", cloud: "Cloud workspace", versions: "Version history", large: "Icon preview", choose: "Choose icon", new: "Create icon", brief: "Edit icon brief", generate: "Generate design" }[modal] || "Studio dialog"}
            close={() => M("")}
            returnFocusRef={modalReturn}
          >
          <button className="x" data-dialog-close aria-label="Close" onClick={() => M("")}>
              <X />
            </button>
            {modal === "cloud" && (
              <Workspace load={openCloudProject} close={() => M("")} />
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
                      aria-pressed={sel === i}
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
                          {i === (item.approved ? item.chosen : -1) ? "· Library version · " : ""}
                          {i === sel ? "· Selected · " : ""}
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
                    onClick={async () => {
                      if (await persist(false, decision(versions, sel, v.status || "draft", note)))
                        M("compare");
                    }}
                  >
                    Compare this version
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
                  data-dialog-initial-focus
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
                    data-dialog-initial-focus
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
                  {modal === "brief" ? "Save brief" : "Create project"} <ArrowRight />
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
                          aria-pressed={layout === i}
                    onClick={() => chooseLayout(i)}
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
          </FocusSurface>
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
