const nav = document.querySelector(".project-nav");
const projectList = document.querySelector(".project-list");
const anchors = Array.from(nav.querySelectorAll("a"), link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
let frame = 0;

function updateNavigation() {
  frame = 0;
  const readingLine = window.innerHeight * .24;
  const bounds = projectList.getBoundingClientRect();
  const navLine = window.innerHeight * .38;
  const visible = bounds.top <= navLine && bounds.bottom > navLine;
  nav.classList.toggle("is-visible", visible);
  nav.inert = !visible;
  let current = visible ? anchors[0] : null;
  for (const item of anchors) {
    if (visible && item.section.getBoundingClientRect().top <= readingLine) current = item;
  }
  for (const item of anchors) {
    if (item === current) item.link.setAttribute("aria-current", "location");
    else item.link.removeAttribute("aria-current");
  }
}

function scheduleNavigation() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}

const legacyAnchors = new Map([
  ["animation", "animation"],
  ["aigc", "workflow-pair"],
  ["ui-brand", "ui-brand"],
  ["other-works", "other-works"]
]);
const url = new URL(location.href);
const legacyAnchor = legacyAnchors.get(url.searchParams.get("category"));
if (legacyAnchor && (!url.hash || url.hash === "#featured-projects")) {
  url.searchParams.delete("category");
  url.hash = legacyAnchor;
  history.replaceState(null, "", url);
  document.fonts.ready.then(() => document.getElementById(legacyAnchor).scrollIntoView({ behavior: "instant" }));
}

window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
window.addEventListener("hashchange", scheduleNavigation);
window.addEventListener("pageshow", scheduleNavigation);
document.fonts.ready.then(scheduleNavigation);
scheduleNavigation();
