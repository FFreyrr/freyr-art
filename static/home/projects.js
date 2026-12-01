const projects = document.querySelector("#featured-projects");
const navigation = projects.querySelector(".project-nav");
const categoryLinks = Array.from(navigation.querySelectorAll("[data-category]"));
const categories = new Set(categoryLinks.map(link => link.dataset.category));
const projectList = projects.querySelector(".project-list");
const work = Array.from(projectList.querySelectorAll("[data-categories]"), card => ({
  card,
  categories: card.dataset.categories.split(" ")
}));
const groups = Array.from(projectList.children).filter(element => !element.matches(".project"));

function showCategory(category) {
  for (const item of work) {
    item.card.hidden = Boolean(category) && !item.categories.includes(category);
  }
  for (const group of groups) {
    group.hidden = !group.querySelector(".project:not([hidden])");
  }
  for (const link of categoryLinks) {
    if (link.dataset.category === category) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

function restoreCategory() {
  const requested = new URLSearchParams(location.search).get("category");
  showCategory(categories.has(requested) ? requested : "");
}

navigation.addEventListener("click", event => {
  const link = event.target.closest("[data-category]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  const category = link.dataset.category;
  const url = new URL(location.href);
  if (category) url.searchParams.set("category", category);
  else url.searchParams.delete("category");
  url.hash = projects.id;
  if (url.href !== location.href) history.pushState(null, "", url);

  showCategory(category);
  projects.scrollIntoView({ block: "start" });
});

window.addEventListener("popstate", restoreCategory);
restoreCategory();
