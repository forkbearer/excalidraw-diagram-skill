import { exportToSvg } from "@excalidraw/excalidraw";
const $ = (selector) => document.querySelector(selector);
const dialog = $("dialog");
const input = $("input");
let category = "All";
function preview({ id, name, purpose }, svg) {
  $("dialog h2").textContent = name;
  $("dialog p").textContent = purpose;
  $("dialog figure").replaceChildren(svg.cloneNode(true));
  $("dialog a").href = "/" + id + ".excalidraw";
  history.replaceState(null, "", "?icon=" + id);
  dialog.showModal();
}
$("dialog button").onclick = () => dialog.close();
dialog.onclose = () => history.replaceState(null, "", "/");
async function start() {
  const icons = await (await fetch("/icons.json")).json();
  const selected = new URLSearchParams(location.search).get("icon");
  const headings = new Map();
  for (const role of ["AI & LLM", "Distributed Systems"]) {
    const heading = document.createElement("h2");
    heading.textContent = role;
    heading.style.gridColumn = "1 / -1";
    headings.set(role, heading);
  }
  function filter() {
    let count = 0;
    for (const [index, card] of document.querySelectorAll("main article").entries()) {
      const { name, role, purpose } = icons[index];
      card.hidden =
        (category !== "All" && role !== category) ||
        ![name, role, purpose]
          .join(" ")
          .toLowerCase()
          .includes(input.value.trim().toLowerCase());
      if (!card.hidden) count++;
    }
    const cards = [...document.querySelectorAll("main article")];
    for (const [role, heading] of headings) {
      heading.hidden = !cards.some((card) => card.dataset.role === role && !card.hidden);
    }
    $("small").textContent = count
      ? count + " of " + icons.length + " icons"
      : "No matches. Try another name or category.";
    for (const button of document.querySelectorAll("nav button"))
      button.setAttribute(
        "aria-pressed",
        String(button.textContent === category),
      );
  }
  for (const role of new Set(["All", ...icons.map((i) => i.role)])) {
    const button = document.createElement("button");
    button.textContent = role;
    button.onclick = () => {
      category = role;
      filter();
    };
    $("nav").append(button);
  }
  const initialCategory = new URLSearchParams(location.search).get("category");
  if (icons.some((icon) => icon.role === initialCategory)) category = initialCategory;
  input.oninput = filter;
  for (const icon of icons) {
    const { id, name, role, elements } = icon;
    const svg = await exportToSvg({
      elements,
      files: {},
      appState: { exportBackground: false },
      skipInliningFonts: true,
    });
    const card = document.createElement("article");
    card.innerHTML =
      "<button><figure></figure><b></b></button><footer><small></small><a download>↓</a></footer>";
    card.querySelector("figure").append(svg);
    card.querySelector("b").textContent = name;
    card.querySelector("small").textContent = role;
    card.querySelector("button").onclick = () => preview(icon, svg);
    const link = card.querySelector("a");
    link.href = "/" + id + ".excalidraw";
    link.setAttribute("aria-label", "Download " + name);
    card.dataset.role = role;
    const heading = headings.get(role);
    if (heading) {
      if (!heading.isConnected) $("main").append(heading);
    }
    $("main").append(card);
    if (selected === id) preview(icon, svg);
  }
  filter();
}
start().catch(() => {
  $("small").textContent = "Could not load the library. Reload to retry.";
});
