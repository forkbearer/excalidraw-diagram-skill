import React, { useState } from "react";
export const hosted = !["localhost", "127.0.0.1"].includes(location.hostname);
const keyName = "foundry-access";
export function apiHeaders() {
  const key = sessionStorage.getItem(keyName);
  return {
    "Content-Type": "application/json",
    ...(hosted && key ? { Authorization: "Bearer " + key } : {}),
  };
}
export async function cloud(path = "", payload) {
  const r = await fetch("/api/projects" + path, {
    headers: apiHeaders(),
    method: payload ? "POST" : "GET",
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Workspace unavailable");
  return value;
}
export function Workspace({ load, close }) {
  const [key, setKey] = useState(""),
    [list, setList] = useState(null),
    [error, setError] = useState("");
  async function connect(e) {
    e.preventDefault();
    if (key.trim()) sessionStorage.setItem(keyName, key.trim());
    try {
      setList(await cloud());
      setError("");
      setKey("");
    } catch (err) {
      sessionStorage.removeItem(keyName);
      setList(null);
      setError(err.message);
    }
  }
  return (
    <>
      <h2>Cloud workspace</h2>
      <p>
        Connect for Workers AI, live research and private project snapshots. The
        key stays in this tab until you disconnect or close it.
      </p>
      <form onSubmit={connect}>
        <label>
          Workspace access key
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={
              sessionStorage.getItem(keyName)
                ? "Connected · refresh snapshots"
                : "Paste key"
            }
          />
        </label>
        <button className="primary wide">
          {sessionStorage.getItem(keyName) ? "Refresh snapshots" : "Connect"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {list && (
        <>
          <h3>Saved snapshots ({list.length})</h3>
          <p>Open a copy as a local draft. Existing projects stay unchanged.</p>
          {list.map((r) => (
            <button
              key={r.id}
              className="option"
              onClick={async () => {
                try {
                  await load(JSON.stringify(await cloud("/" + r.id)));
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
      {sessionStorage.getItem(keyName) && (
        <button
          className="text wide"
          onClick={() => {
            sessionStorage.removeItem(keyName);
            close();
          }}
        >
          Disconnect
        </button>
      )}
    </>
  );
}
