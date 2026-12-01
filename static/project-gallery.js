const viewer = document.querySelector(".viewer");
const stage = viewer.querySelector(".viewer-stage");
const viewerImage = viewer.querySelector(".viewer-image");
const viewerFilm = viewer.querySelector(".viewer-film");
const zoomButton = viewer.querySelector(".viewer-zoom");
const mainFilm = document.querySelector(".film video");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let slides = [];
let current = 0;
let touchStart;
let lastSwipe = -Infinity;

const mobileGallery = matchMedia("(max-width: 760px), (max-aspect-ratio: 4/5), (max-height: 500px) and (pointer: coarse)");
function centerMobileZoom() {
  if (!mobileGallery.matches || !viewer.classList.contains("is-zoomed")) return;
  stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
}
viewerImage.addEventListener("load", centerMobileZoom);

function setZoom(enabled) {
  if (!zoomButton) return;
  viewer.classList.toggle("is-zoomed", enabled);
  zoomButton.setAttribute("aria-pressed", String(enabled));
  zoomButton.textContent = enabled ? "还原" : "放大";
  if (enabled && mobileGallery.matches) centerMobileZoom();
  else stage.scrollTo(0, 0);
}

function showSlide(direction) {
  setZoom(false);
  const slide = slides[current];
  const isFilm = slide === mainFilm;
  const media = isFilm ? viewerFilm : viewerImage;
  viewerFilm?.pause();
  if (viewerFilm) viewerFilm.hidden = !isFilm;
  viewerImage.hidden = isFilm;
  if (isFilm) {
    if (!viewerFilm.hasAttribute("src")) viewerFilm.src = mainFilm.currentSrc || mainFilm.src;
    viewerFilm.currentTime = mainFilm.currentTime;
    stage.style.setProperty("--ratio", mainFilm.width / mainFilm.height);
  } else {
    const thumbnail = slide.querySelector("img");
    stage.style.setProperty("--ratio", thumbnail.width / thumbnail.height);
    viewerImage.alt = thumbnail.alt;
    viewerImage.src = slide.dataset.preview || slide.href;
  }
  if (direction && !reducedMotion.matches) {
    media.animate([
      { transform: `translateX(${direction * 12}%)`, opacity: .3 },
      { transform: "translateX(0)", opacity: 1 }
    ], { duration: 220, easing: "ease-out" });
  }
}

function navigate(direction) {
  current = (current + direction + slides.length) % slides.length;
  showSlide(direction);
}

for (const gallery of document.querySelectorAll("[data-gallery]")) {
  gallery.addEventListener("click", event => {
    const link = event.target.closest(".artwork");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    slides = Array.from(gallery.querySelectorAll(".artwork")).filter(item => item.getClientRects().length);
    if (gallery.hasAttribute("data-gallery-film") && mainFilm && viewerFilm) slides.unshift(mainFilm);
    current = slides.indexOf(link);
    mainFilm?.pause();
    viewer.showModal();
    showSlide(0);
    if (!reducedMotion.matches) {
      viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    }
  });
}

viewer.querySelector(".previous").addEventListener("click", () => navigate(-1));
viewer.querySelector(".next").addEventListener("click", () => navigate(1));
viewer.querySelector(".close").addEventListener("click", () => viewer.close());
zoomButton?.addEventListener("click", () => setZoom(!viewer.classList.contains("is-zoomed")));
viewer.addEventListener("click", event => {
  if (performance.now() - lastSwipe < 400) return;
  if (viewer.classList.contains("is-zoomed") && stage.contains(event.target)) return;
  if ([viewer, stage, viewerImage].includes(event.target)) viewer.close();
});
viewer.addEventListener("close", () => {
  setZoom(false);
  viewerFilm?.pause();
  viewerImage.removeAttribute("src");
  touchStart = undefined;
});
viewer.addEventListener("keydown", event => {
  if (event.target === viewerFilm || viewer.classList.contains("is-zoomed")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    navigate(event.key === "ArrowRight" ? 1 : -1);
  }
});
stage.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 && !viewer.classList.contains("is-zoomed") ? event.touches[0] : undefined;
}, { passive: true });
stage.addEventListener("touchend", event => {
  if (!touchStart || event.target === viewerFilm) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = undefined;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
    lastSwipe = performance.now();
    navigate(dx < 0 ? 1 : -1);
  }
}, { passive: true });
stage.addEventListener("touchcancel", () => { touchStart = undefined; });

const sceneImages = document.querySelectorAll("img[data-motion-src]");
function loadScene(image) {
  image.src = image.dataset.motionSrc;
}
if ("IntersectionObserver" in window) {
  const sceneObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      loadScene(entry.target);
      sceneObserver.unobserve(entry.target);
    }
  }, { rootMargin: "100px 0px" });
  for (const image of sceneImages) sceneObserver.observe(image);
} else {
  sceneImages.forEach(loadScene);
}
