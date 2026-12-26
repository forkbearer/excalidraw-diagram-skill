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
