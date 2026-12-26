import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { historyScene } from "./history.mjs";

test("long histories expand every Final column and preserve chronology", () => {
  const board = JSON.parse(
    readFileSync(
      new URL("../examples/icons/icon-history.excalidraw", import.meta.url),
    ),
  );
  const versions = Array.from({ length: 12 }, (_, i) => ({
    els: [{ id: "element" + i, x: 0, y: 0 }],
  }));
  const { sceneEls, shift } = historyScene(
    board,
    [
      { name: "Test", id: "long", versions, chosen: 4 },
      { name: "Other", id: "short", versions: versions.slice(0, 2), chosen: 0 },
    ],
    (x) => x,
  );
  assert.equal(shift, 6 * 340);
  const row = sceneEls.filter((e) => e.id?.startsWith("long-"));
  assert.deepEqual(
    row.map((e) => e.id.split("element")[1]),
    ["0", "1", "2", "3", "5", "6", "7", "8", "9", "10", "11", "4"],
  );
  assert.ok(row.every((e, i) => !i || e.x > row[i - 1].x));
  assert.equal(
    row.at(-1).x,
    sceneEls.find((e) => e.id === "short-1-element0").x,
  );
  assert.equal(sceneEls.find((e) => e.text === "Final").x, 2580 + shift);
  assert.ok(sceneEls.some((e) => e.text === "Revision 10"));
});
