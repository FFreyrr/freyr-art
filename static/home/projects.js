const nav = document.querySelector(".project-nav");
const projectList = document.querySelector(".project-list");
const anchors = Array.from(nav.querySelectorAll("a"), link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
const indicator = document.createElement("span");
indicator.className = "project-nav-indicator";
indicator.setAttribute("aria-hidden", "true");
let selected = null;
let requested = null;
let frame = 0;

function positionIndicator(link) {
  indicator.style.transform = `translate3d(${link.offsetLeft}px, ${link.offsetTop}px, 0)`;
  indicator.style.width = link.offsetWidth + "px";
  indicator.style.height = link.offsetHeight + "px";
}

function selectCategory(item) {
  if (selected === item) return;
  selected?.link.removeAttribute("aria-current");
  selected = item;
  if (!item) {
    indicator.remove();
    return;
  }
  item.link.setAttribute("aria-current", "location");
  positionIndicator(item.link);
  if (!indicator.isConnected) nav.prepend(indicator);
}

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
  if (!visible || current === requested) requested = null;
  selectCategory(requested || current);
}

function scheduleNavigation() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}

// Keep a clicked destination highlighted while the browser scrolls past other categories.
nav.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const item = anchors.find(({ link }) => link === event.target.closest("a"));
  if (!item) return;
  event.preventDefault();
  if (location.hash !== item.link.hash) history.pushState(null, "", item.link.hash);
  requested = item;
  selectCategory(item);
  item.section.scrollIntoView({ block: "start" });
  scheduleNavigation();
});
function resumeScrollTracking() {
  if (!requested) return;
  requested = null;
  scheduleNavigation();
}
window.addEventListener("wheel", resumeScrollTracking, { passive: true });
window.addEventListener("pointerdown", resumeScrollTracking, { passive: true });
window.addEventListener("keydown", resumeScrollTracking);
window.addEventListener("popstate", () => {
  if (requested && location.hash !== requested.link.hash) resumeScrollTracking();
});
const navSize = new ResizeObserver(() => {
  if (selected) positionIndicator(selected.link);
});
navSize.observe(nav);
for (const { link } of anchors) navSize.observe(link);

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
