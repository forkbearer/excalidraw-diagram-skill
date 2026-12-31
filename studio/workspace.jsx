import React, { useState, useEffect } from "react";
export const hosted = !["localhost", "127.0.0.1"].includes(location.hostname);
export function apiHeaders() {
  return { "Content-Type": "application/json" };
}
export async function cloud(path = "", payload, method) {
  const r = await fetch("/api/projects" + path, {
    headers: apiHeaders(),
    method: method || (payload ? "POST" : "GET"),
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Workspace unavailable");
  return value;
}
export function Workspace({ load }) {
  const [list, setList] = useState(null),
    [loadError, setLoadError] = useState(""),
    [openError, setOpenError] = useState(""),
    [opening, setOpening] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    sessionStorage.removeItem("foundry-access");
    let current = true;
    setLoadError("");
    setList(null);
    cloud()
      .then((value) => { if (current) setList(value); })
      .catch((err) => { if (current) setLoadError(err.message); });
    return () => { current = false; };
  }, [attempt]);
  return (
    <>
      <h2>Cloud workspace</h2>
      <form method="post" action="/logout">
        <button className="outline workspace-signout">Sign out</button>
      </form>
      {!list && !loadError && <p className="workspace-status" role="status">Loading saved projects…</p>}
      {loadError && (
        <div className="workspace-error" role="alert">
          <p>Could not load the cloud workspace. {loadError}</p>
          <button className="outline" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
        </div>
      )}
      {openError && <p role="alert">Could not open the project. {openError}</p>}
      {list && (
        <>
          <h3>Saved snapshots ({list.length})</h3>
          {list.length > 0 && <p>Open a saved project to continue editing.</p>}
          {list.length === 0 && (
            <section className="workspace-empty">
              <h3>No cloud projects yet</h3>
              <p>Create a project in Studio. Your drafts will appear here after saving.</p>
            </section>
          )}
          {list.map((r) => (
            <button
              key={r.id}
              className="option"
              disabled={!!opening}
              onClick={async () => {
                setOpening(r.id);
                setOpenError("");
                try {
                  await load(await cloud("/" + r.id), r.id);
                } catch (e) {
                  setOpenError(e.message);
                } finally {
                  setOpening("");
                }
              }}
            >
              {r.name}
              <small>
                {opening === r.id ? "Opening… · " : r.approved ? "Approved · " : "Draft · "}
                {new Date(r.saved).toLocaleString()}
              </small>
            </button>
          ))}
        </>
      )}
    </>
  );
}
