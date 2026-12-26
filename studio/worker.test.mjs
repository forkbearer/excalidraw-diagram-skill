import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import { readFileSync } from "node:fs";
import { backup } from "./projects.mjs";
const endpoint = "https://example.org/api/";
const env = { ACCESS_KEY: "test-only" };
const headers = {
  Authorization: "Bearer test-only",
  "Content-Type": "application/json",
};
test("hosted data and model routes require a workspace key", async () => {
  for (const path of ["projects", "design", "research"]) {
    assert.equal(
      (await worker.fetch(new Request(endpoint + path), env)).status,
      401,
    );
    assert.equal(
      (await worker.fetch(new Request(endpoint + path, { headers }), {}))
        .status,
      401,
    );
    assert.equal(
      (
        await worker.fetch(
          new Request(endpoint + path, {
            headers: { ...headers, Origin: "https://example.com" },
          }),
          env,
        )
      ).status,
      403,
    );
  }
});
test("only explicitly approved versions are published to the skill", async () => {
  const project = JSON.parse(
    readFileSync(new URL("./example.json", import.meta.url)),
  );
  project.approved = false;
  project.versions[project.chosen].status = "draft";
  const flags = [];
  const DB = {
    prepare: () => ({
      bind: (id, name, date, flag) => ({ run: () => flags.push(flag) }),
    }),
  };
  async function send() {
    const req = new Request(endpoint + "projects", {
      method: "POST",
      headers,
      body: JSON.stringify(backup(project, [])),
    });
    assert.equal((await worker.fetch(req, { ...env, DB })).status, 201);
  }
  await send();
  project.approved = true;
  await send();
  project.versions[project.chosen].status = "approved";
  await send();
  assert.deepEqual(flags, [0, 0, 1]);
});
test("studio assets require a valid session even on direct links", async () => {
  const origin = "https://example.org";
  const bindings = { ...env, ASSETS: { fetch: () => new Response("private") } };
  const get = (path, cookie = "") =>
    worker.fetch(
      new Request(origin + path, { headers: { Cookie: cookie } }),
      bindings,
    );
  const post = (path, key, source = origin) =>
    worker.fetch(
      new Request(origin + path, {
        method: "POST",
        headers: { Origin: source },
        body: new URLSearchParams({ key }),
      }),
      bindings,
    );
  assert.match(await (await get("/")).text(), /Sign in/);
  assert.equal((await post("/session", "wrong")).status, 401);
  assert.equal(
    (await post("/session", env.ACCESS_KEY, "https://other.example")).status,
    403,
  );
  const result = await post("/session", env.ACCESS_KEY);
  assert.equal(result.status, 303);
  const header = result.headers.get("set-cookie");
  assert.match(header, /Secure; HttpOnly; SameSite=Strict/);
  assert.ok(!header.includes(env.ACCESS_KEY));
  const cookie = header.split(";")[0];
  for (const path of [
    "/history.html",
    "/history.json",
    "/app.js",
    "/example.json",
    "/api/config",
    "/refs.json",
  ]) {
    assert.equal((await get(path)).status, 401);
    assert.equal((await get(path, cookie + "x")).status, 401);
    const response = await get(path, cookie);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
  assert.match(
    (await post("/logout", "")).headers.get("set-cookie"),
    /Max-Age=0/,
  );
});
