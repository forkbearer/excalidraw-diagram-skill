import { compactRuns, expandRuns } from "./projects.mjs";
// Serialize read-modify-write across tabs sharing this origin.
export const libraryKey = "foundry-v1";
export const runsKey = "foundry-runs";
export function readList(key) {
  const items = JSON.parse(localStorage.getItem(key) || "[]");
  return key === runsKey ? expandRuns(items) : items;
}
export const nameKey = (name) =>
  name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
export function updateList(key, update) {
  return navigator.locks.request(key, () => {
    const next = update(readList(key));
    localStorage.setItem(
      key,
      JSON.stringify(key === runsKey ? compactRuns(next) : next),
    );
    return next;
  });
}

export function mergeEntry(current, entry, baseRevision) {
  const previous = current.find((i) => i.id === entry.id);
  if (previous && previous.revision !== baseRevision)
    throw new Error(
      "This icon changed in another tab. Export your changes or reload the latest version before saving.",
    );
  const duplicate = current.find(
    (i) =>
      i.id !== entry.id &&
      i.approved === entry.approved &&
      nameKey(i.name) === nameKey(entry.name),
  );
  if (duplicate)
    throw new Error(
      "A " +
        (entry.approved ? "library icon" : "draft") +
        " with this name already exists. Open it or rename this design.",
    );
  return [entry, ...current.filter((i) => i.id !== entry.id)];
}
