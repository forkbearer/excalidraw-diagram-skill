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
    [error, setError] = useState("");
  useEffect(() => {
    sessionStorage.removeItem("foundry-access");
    cloud()
      .then(setList)
      .catch((err) => setError(err.message));
  }, []);
  return (
    <>
      <h2>Cloud workspace</h2>
      <form method="post" action="/logout">
        <button className="text wide">Sign out</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {list && (
        <>
          <h3>Saved snapshots ({list.length})</h3>
          <p>Open a project and keep saving to the same workspace record.</p>
          {list.map((r) => (
            <button
              key={r.id}
              className="option"
              onClick={async () => {
                try {
                  await load(await cloud("/" + r.id), r.id);
                } catch (e) {
                  setError(e.message);
                }
              }}
            >
              {r.name}
              <small>
                {r.approved ? "Approved" : "Draft"} ·{" "}
                {new Date(r.saved).toLocaleString()}
              </small>
            </button>
          ))}
        </>
      )}
    </>
  );
}
