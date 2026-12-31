import React, { useEffect, useMemo, useState } from "react";
import { exportToSvg } from "@excalidraw/excalidraw";

const sampleSizes = [32, 48, 64, 96];
const sampleThemes = ["White", "Dark", "Grayscale"];

function sceneSvg(elements) {
  return exportToSvg({
    elements,
    files: {},
    appState: { exportBackground: false, exportWithDarkMode: false },
    exportPadding: 5,
  }).then((svg) => {
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    return (
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(svg.outerHTML)
    );
  });
}

function SizeSamples({ src, title, open }) {
  return (
    <details className="comparison-size-samples" open={open}>
      <summary>Check 32–96px output sizes</summary>
      {src &&
        sampleThemes.map((theme) => (
          <div className="comparison-sample-row" key={theme}>
            <span>{theme}</span>
            {sampleSizes.map((size) => (
              <figure
                className={`theme-${theme.toLowerCase()}`}
                key={size}
              >
                <img
                  src={src}
                  alt={`${title} on ${theme.toLowerCase()} at ${size}px`}
                  width={size}
                  height={size}
                />
                <figcaption>{size}px</figcaption>
              </figure>
            ))}
          </div>
        ))}
    </details>
  );
}

function VersionCard({ version, index, role, size, background, emphasizeSize }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let live = true;
    setSrc("");
    sceneSvg(version.els)
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [version.els]);

  const status = version.status || "draft";
  const rationale =
    version.why?.trim() || version.note?.trim() || "No rationale recorded yet.";

  return (
    <article
      className="comparison-card"
      data-testid="version-card"
      aria-label={`${role}: V${index + 1}, ${version.title}`}
    >
      <header className="comparison-card-head">
        <div>
          <span className="comparison-role">{role}</span>
          <h3>
            V{index + 1} · {version.title}
          </h3>
        </div>
        <span className={`comparison-status status-${status}`}>{status}</span>
      </header>

      <div
        className={`comparison-art theme-${background.toLowerCase()}`}
        style={{ height: Math.max(150, size + 48) }}
      >
        {src ? (
          <img
            src={src}
            alt={`${version.title} diagram at shared ${size}px size`}
            style={{ width: size, height: size }}
          />
        ) : (
          <span>Diagram unavailable</span>
        )}
      </div>

      <SizeSamples src={src} title={version.title} open={emphasizeSize} />

      <p className="comparison-rationale">
        <b>Why this version</b>
        <br />
        {rationale}
      </p>
      <p className="comparison-meta">
        {version.els.length} elements
        {version.created
          ? ` · ${new Date(version.created).toLocaleDateString()}`
          : ""}
      </p>
    </article>
  );
}

function candidateIndex(versions, chosen, baseline) {
  if (
    chosen !== baseline &&
    versions[chosen]?.status !== "rejected" &&
    versions[chosen]
  ) {
    return chosen;
  }
  const next = versions.findIndex(
    (version, index) => index !== baseline && version.status !== "rejected",
  );
  return next >= 0 ? next : null;
}

export function VersionComparison({
  name,
  versions,
  chosen,
  approvedIndex,
  onApprove,
  onExport,
  onClose,
  emphasizeSize = false,
}) {
  const baseline =
    Number.isInteger(approvedIndex) &&
    versions[approvedIndex]?.status === "approved"
      ? approvedIndex
      : null;
  const [candidate, setCandidate] = useState(() =>
    candidateIndex(versions, chosen, baseline),
  );
  const [alternative, setAlternative] = useState(null);
  const [size, setSize] = useState(64);
  const [background, setBackground] = useState("White");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (
      candidate === baseline ||
      (candidate != null && versions[candidate]?.status === "rejected")
    ) {
      setCandidate(candidateIndex(versions, chosen, baseline));
    }
  }, [versions, chosen, baseline, candidate]);

  useEffect(() => {
    if (alternative === baseline || alternative === candidate) {
      setAlternative(null);
    }
  }, [alternative, baseline, candidate]);

  const shown = useMemo(() => {
    const rows = [];
    if (candidate != null && versions[candidate]) {
      rows.push({ role: "Candidate", index: candidate });
    }
    if (baseline != null) {
      rows.push({ role: "Approved baseline", index: baseline });
    }
    if (
      alternative != null &&
      alternative !== baseline &&
      alternative !== candidate &&
      versions[alternative]
    ) {
      rows.push({ role: "Alternative", index: alternative });
    }
    return rows;
  }, [baseline, candidate, alternative, versions]);

  const candidateValid =
    Number.isInteger(candidate) &&
    versions[candidate] &&
    versions[candidate].status !== "rejected";
  const hasAlternative = versions.some(
    (version, index) =>
      index !== baseline &&
      index !== candidate &&
      version.status !== "rejected",
  );

  function changeCandidate(value) {
    const next = value === "" ? null : Number(value);
    setCandidate(next);
    if (alternative === next) setAlternative(null);
  }

  function addAlternative() {
    const next = versions.findIndex(
      (version, index) =>
        index !== baseline &&
        index !== candidate &&
        version.status !== "rejected",
    );
    if (next >= 0) setAlternative(next);
  }

  async function approveCandidate() {
    if (!candidateValid || busy) return;
    setBusy(true);
    try {
      await onApprove(candidate);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="version-comparison"
      aria-label={`${name} version comparison`}
    >
      <div className="comparison-topbar">
        <div>
          <h2>Compare and decide</h2>
          <p>
            {name} · compare the approved baseline with a candidate at one
            shared size and background.
          </p>
        </div>
        <div className="comparison-actions">
          <button className="outline" onClick={onExport}>
            Export full history board
          </button>
          <button className="primary" onClick={onClose}>
            Back to studio
          </button>
        </div>
      </div>

      <div
        className="comparison-controls"
        aria-label="Shared comparison controls"
      >
        <label>
          Diagram size
          <select
            aria-label="Diagram size"
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
          >
            {sampleSizes.map((sampleSize) => (
              <option key={sampleSize} value={sampleSize}>
                {sampleSize}px
              </option>
            ))}
          </select>
        </label>
        <label>
          Background
          <select
            aria-label="Background"
            value={background}
            onChange={(event) => setBackground(event.target.value)}
          >
            {sampleThemes.map((theme) => (
              <option key={theme}>{theme}</option>
            ))}
          </select>
        </label>
        <label className="candidate-control">
          Candidate version
          <select
            aria-label="Candidate version"
            value={candidate ?? ""}
            onChange={(event) => changeCandidate(event.target.value)}
          >
            <option value="">Choose candidate</option>
            {versions.map((version, index) => (
              <option
                key={index}
                value={index}
                disabled={
                  index === baseline ||
                  index === alternative ||
                  version.status === "rejected"
                }
              >
                V{index + 1} · {version.title}
              </option>
            ))}
          </select>
        </label>
        {alternative != null && (
          <label className="alternative-control">
            Alternative version
            <select
              aria-label="Alternative version"
              value={alternative}
              onChange={(event) =>
                setAlternative(
                  event.target.value === ""
                    ? null
                    : Number(event.target.value),
                )
              }
            >
              <option value="">None</option>
              {versions.map((version, index) => (
                <option
                  key={index}
                  value={index}
                  disabled={
                    index === baseline ||
                    index === candidate ||
                    version.status === "rejected"
                  }
                >
                  V{index + 1} · {version.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {baseline == null && (
          <p className="comparison-empty-baseline">
            No approved baseline yet. Approving a candidate will establish the
            first baseline.
          </p>
        )}
      </div>

      <div
        className={`comparison-grid${emphasizeSize ? " size-emphasis" : ""}`}
      >
        {shown.map(({ role, index }) => (
          <VersionCard
            key={`${role}-${index}`}
            role={role}
            index={index}
            version={versions[index]}
            size={size}
            background={background}
            emphasizeSize={emphasizeSize}
          />
        ))}
        {alternative == null && hasAlternative && (
          <button className="comparison-add-alt" onClick={addAlternative}>
            + Add an alternative
          </button>
        )}
        {candidate == null && (
          <p className="comparison-empty-baseline">
            Choose a candidate version to compare against the approved baseline.
          </p>
        )}
      </div>

      <div className="comparison-decision">
        <p>
          {candidateValid
            ? `Selected candidate: V${candidate + 1} · ${versions[candidate].title}.`
            : "Choose a valid candidate version to continue."}{" "}
          Approval sets this version as the final library drawing.
        </p>
        <button
          className="primary"
          disabled={!candidateValid || busy}
          onClick={approveCandidate}
        >
          {busy
            ? "Saving approval…"
            : candidateValid
              ? `Set V${candidate + 1} as library version`
              : "Choose a candidate"}
        </button>
      </div>
    </section>
  );
}
