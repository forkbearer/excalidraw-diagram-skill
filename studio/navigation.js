const DEFAULT_PAGE = "home";

export function readStudioRoute(location = window.location) {
  const params = new URLSearchParams(location.search);
  const page = ["home", "library", "studio"].includes(params.get("page"))
    ? params.get("page")
    : DEFAULT_PAGE;
  return {
    page: params.has("icon") || params.has("project") ? "studio" : page,
    projectId: params.get("project") || params.get("icon") || "",
    query: params.get("q") || "",
    category: params.get("category") || "All",
  };
}

export function writeStudioRoute(route, { replace = false, scrollY } = {}) {
  const params = new URLSearchParams();
  if (route.page && route.page !== DEFAULT_PAGE) params.set("page", route.page);
  if (route.projectId) params.set("project", route.projectId);
  if (route.query) params.set("q", route.query);
  if (route.category && route.category !== "All") {
    params.set("category", route.category);
  }
  const url = new URL(window.location.href);
  url.search = params.toString();
  const method = replace ? "replaceState" : "pushState";
  if (!replace) {
    window.history.replaceState({
      ...(window.history.state || {}),
      studioRoute: true,
      scrollY: window.scrollY,
    }, "", window.location.href);
  }
  window.history[method]({
    ...(window.history.state || {}),
    studioRoute: true,
    scrollY: scrollY ?? 0,
  }, "", url);
}

export function restoreRouteScroll(routeState) {
  requestAnimationFrame(() => {
    window.scrollTo({ top: Math.max(0, routeState?.scrollY || 0), behavior: "instant" });
  });
}
