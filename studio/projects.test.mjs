import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  compactRuns,
  expandRuns,
  backup,
  readBackup,
  restored,
  decision,
} from "./projects.mjs";
const project = JSON.parse(
  readFileSync(new URL("./example.json", import.meta.url)),
);
test("compacted history round trips without losing annotations or legacy records", () => {
  const runs = [
    {
      ...project,
      prior: decision(project.versions, 0, "rejected", "simplify"),
    },
    { ...project, prior: [] },
  ];
  const packed = compactRuns(runs);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(runs).length);
  assert.deepEqual(expandRuns(packed), runs);
  assert.deepEqual(expandRuns([project])[0].versions, project.versions);
});
test("restoring a rejected drawing creates independent geometry", () => {
  const before = decision(project.versions, 0, "rejected", "different spacing");
  const copy = restored(before[0], 0);
  copy.els[0].x += 17;
  assert.notEqual(copy.els[0].x, before[0].els[0].x);
  assert.equal(copy.status, "draft");
  assert.equal(before[0].status, "rejected");
});
test("backups isolate projects and reject malformed prior drawings", () => {
  const source = backup(project, [{ ...project, id: "unrelated" }, project]);
  assert.deepEqual(readBackup(JSON.stringify(source)).runs, [project]);
  const bad = structuredClone(source);
  bad.runs[0].prior = [{ els: [] }];
  assert.throws(() => readBackup(JSON.stringify(bad)));
  assert.throws(() => readBackup(JSON.stringify({ ...source, schema: 2 })));
});
